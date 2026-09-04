import datetime
import uuid
from typing import Dict, Any, List, Optional
from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from app.models.models import (
    RiskScore, RiskExplanation, Case, AssessmentSession,
    SVIAssessment, SVIDimensionScore, SVIEvidence,
    BaselineProfile, HumanReview, Recommendation, RiskHistory
)
from app.schemas.schemas import (
    RiskScoreOut, ExplainabilityResponse, SVIAssessRequest,
    SVIAssessResponse, HumanReviewRequest, HumanReviewResponse,
    SVISimulateResponse, SVIEvidenceItem
)
from app.services.svi_engine import svi_engine
from app.services.explainability_engine import explainability_engine

class RiskService:
    """
    Orchestration service for SVI calculation, history, trajectory,
    human review, evidence traceability, and simulation.
    """

    def perform_svi_assessment(
        self,
        db: Session,
        request: SVIAssessRequest
    ) -> SVIAssessResponse:
        case = db.query(Case).filter(Case.id == request.case_id).first()
        if not case:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Case not found.")

        # 1. Fetch or create baseline profile
        baseline = db.query(BaselineProfile).filter(BaselineProfile.case_id == case.id).first()
        baseline_dict = None
        if baseline:
            baseline_dict = {
                "baseline_speech_rate_wpm": baseline.baseline_speech_rate_wpm,
                "baseline_pause_ratio": baseline.baseline_pause_ratio,
                "baseline_pitch_variance": baseline.baseline_pitch_variance,
                "baseline_energy": baseline.baseline_energy,
                "baseline_svi_score": baseline.baseline_svi_score
            }
        else:
            baseline = BaselineProfile(
                case_id=case.id,
                baseline_speech_rate_wpm=110.0,
                baseline_pause_ratio=0.28,
                baseline_pitch_variance=18.0,
                baseline_energy=0.50,
                baseline_svi_score=35.0,
                interaction_count=1
            )
            db.add(baseline)
            db.commit()
            db.refresh(baseline)

        # 2. Fetch past scores for trajectory
        past_assessments = (
            db.query(SVIAssessment)
            .filter(SVIAssessment.case_id == case.id)
            .order_by(SVIAssessment.calculated_at.asc())
            .all()
        )
        previous_scores = [a.svi_score for a in past_assessments]

        # If narrative is empty, extract from recent case conversations if present
        if not request.text_narrative and case.conversations:
            last_conv = case.conversations[-1]
            if last_conv.messages:
                user_msgs = [m.message_text for m in last_conv.messages if m.sender == "USER"]
                if user_msgs:
                    request.text_narrative = " ".join(user_msgs[-4:])

        # 3. Execute deterministic SVI Engine calculation
        svi_out = svi_engine.assess(
            request=request,
            baseline_profile=baseline_dict,
            previous_scores=previous_scores
        )

        # 4. Persist SVIAssessment in Database
        db_assessment = SVIAssessment(
            assessment_id=svi_out.assessment_id,
            case_id=case.id,
            svi_score=svi_out.svi_score,
            risk_category=svi_out.risk_category,
            confidence=svi_out.confidence,
            direction=svi_out.direction,
            hard_override_triggered=svi_out.hard_override_triggered,
            hard_override_reason=svi_out.hard_override_reason,
            contradictions_detected=svi_out.contradictions_detected,
            contradiction_notes=(
                f"{len(svi_out.contradictions)} contradictions flagged"
                if svi_out.contradictions else None
            ),
            model_version=svi_out.model_version,
            human_review_required=svi_out.human_review_required,
            human_review_status=svi_out.human_review_status,
            explanation_text=svi_out.explanation,
            calculated_at=svi_out.calculated_at
        )
        db.add(db_assessment)
        db.commit()
        db.refresh(db_assessment)

        # 5. Persist SVIDimensionScores
        for dim in svi_out.dimensions:
            db_dim = SVIDimensionScore(
                svi_assessment_id=db_assessment.id,
                dimension_name=dim.dimension_name,
                score=dim.score,
                weight=dim.weight,
                confidence=dim.confidence,
                evidence_count=dim.evidence_count,
                source=dim.source,
                notes=dim.notes
            )
            db.add(db_dim)

        # 6. Persist SVIEvidences
        for ev in svi_out.evidences:
            db_ev = SVIEvidence(
                svi_assessment_id=db_assessment.id,
                factor_name=ev.factor_name,
                dimension_name=ev.dimension_name,
                score_contribution=ev.score_contribution,
                confidence=ev.confidence,
                evidence_text=ev.evidence_text,
                source=ev.source,
                quote=ev.quote,
                timestamp=ev.timestamp
            )
            db.add(db_ev)

        # 7. Persist Recommendations
        for rec in svi_out.recommendations:
            db_rec = Recommendation(
                svi_assessment_id=db_assessment.id,
                recommendation_type=rec.recommendation_type,
                priority=rec.priority,
                rationale=rec.rationale,
                confidence=rec.confidence
            )
            db.add(db_rec)

        # 8. Update Case & Legacy RiskScore table for backward compatibility
        session = case.assessments[-1] if case.assessments else None
        if not session:
            session = AssessmentSession(
                assessment_id=f"ASM-{uuid.uuid4().hex[:8].upper()}",
                case_id=case.id,
                channel="WEB",
                language=request.language,
                status="COMPLETED"
            )
            db.add(session)
            db.commit()
            db.refresh(session)

        legacy_risk = RiskScore(
            score_id=svi_out.assessment_id,
            case_id=case.id,
            session_id=session.id,
            overall_score=svi_out.svi_score,
            svi_score=svi_out.svi_score,
            risk_category=svi_out.risk_category,
            risk_level=svi_out.risk_category,
            direction=svi_out.direction,
            confidence="HIGH" if svi_out.confidence >= 0.85 else "MODERATE",
            completeness_pct=88.0,
            factors_json=[
                {"indicator": e.factor_name, "impact": "high" if e.score_contribution > 30 else "medium", "domain": e.dimension_name}
                for e in svi_out.evidences
            ],
            psychological_subscore=next((d.score for d in svi_out.dimensions if d.dimension_name == "EMOTIONAL_DISTRESS"), 40.0),
            safety_subscore=next((d.score for d in svi_out.dimensions if d.dimension_name == "IMMEDIATE_SAFETY"), 35.0),
            social_subscore=next((d.score for d in svi_out.dimensions if d.dimension_name == "SOCIAL_VULNERABILITY"), 30.0),
            functional_subscore=next((d.score for d in svi_out.dimensions if d.dimension_name == "FUNCTIONAL_IMPACT"), 25.0),
            contextual_subscore=next((d.score for d in svi_out.dimensions if d.dimension_name == "THREAT_INTIMIDATION"), 30.0),
            protective_subscore=next((d.score for d in svi_out.dimensions if d.dimension_name == "SUPPORT_AVAILABILITY"), 40.0),
            calculated_at=svi_out.calculated_at
        )
        db.add(legacy_risk)

        # Update RiskHistory
        history_item = RiskHistory(
            case_id=case.id,
            date=datetime.date.today().isoformat(),
            score=svi_out.svi_score,
            risk_level=svi_out.risk_category,
            change=round(svi_out.svi_score - previous_scores[-1], 1) if previous_scores else 0.0,
            trend=svi_out.direction,
            notes=svi_out.explanation[:250]
        )
        db.add(history_item)

        # Update Case priority
        case.priority = svi_out.risk_category
        db.commit()

        return svi_out

    def get_latest_svi(self, db: Session, case_id: int) -> SVIAssessResponse:
        case = db.query(Case).filter(Case.id == case_id).first()
        if not case:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Case not found.")

        latest_assessment = (
            db.query(SVIAssessment)
            .filter(SVIAssessment.case_id == case_id)
            .order_by(SVIAssessment.calculated_at.desc())
            .first()
        )
        if not latest_assessment:
            # Perform initial baseline assessment
            return self.perform_svi_assessment(db, SVIAssessRequest(case_id=case_id))

        dimensions = [
            {
                "dimension_name": d.dimension_name,
                "score": d.score,
                "weight": d.weight,
                "confidence": d.confidence,
                "evidence_count": d.evidence_count,
                "source": d.source,
                "notes": d.notes
            }
            for d in latest_assessment.dimensions
        ]
        evidences = [
            SVIEvidenceItem(
                factor_name=e.factor_name,
                dimension_name=e.dimension_name,
                score_contribution=e.score_contribution,
                confidence=e.confidence,
                evidence_text=e.evidence_text,
                source=e.source,
                quote=e.quote,
                timestamp=e.timestamp
            )
            for e in latest_assessment.evidences
        ]
        recommendations = [
            {
                "recommendation_type": r.recommendation_type,
                "priority": r.priority,
                "rationale": r.rationale,
                "confidence": r.confidence
            }
            for r in latest_assessment.recommendations
        ]

        return SVIAssessResponse(
            assessment_id=latest_assessment.assessment_id,
            case_id=case_id,
            svi_score=latest_assessment.svi_score,
            risk_category=latest_assessment.risk_category,
            confidence=latest_assessment.confidence,
            direction=latest_assessment.direction,
            hard_override_triggered=latest_assessment.hard_override_triggered,
            hard_override_reason=latest_assessment.hard_override_reason,
            contradictions_detected=latest_assessment.contradictions_detected,
            contradictions=[],
            dimensions=dimensions,
            evidences=evidences,
            recommendations=recommendations,
            human_review_required=latest_assessment.human_review_required,
            human_review_status=latest_assessment.human_review_status,
            explanation=latest_assessment.explanation_text or "Standard multi-dimensional assessment.",
            model_version=latest_assessment.model_version,
            calculated_at=latest_assessment.calculated_at
        )

    def get_svi_history(self, db: Session, case_id: int) -> List[Dict[str, Any]]:
        assessments = (
            db.query(SVIAssessment)
            .filter(SVIAssessment.case_id == case_id)
            .order_by(SVIAssessment.calculated_at.asc())
            .all()
        )
        return [
            {
                "assessment_id": a.assessment_id,
                "case_id": a.case_id,
                "svi_score": a.svi_score,
                "risk_category": a.risk_category,
                "direction": a.direction,
                "confidence": a.confidence,
                "hard_override_triggered": a.hard_override_triggered,
                "human_review_status": a.human_review_status,
                "calculated_at": a.calculated_at.isoformat()
            }
            for a in assessments
        ]

    def get_svi_trend(self, db: Session, case_id: int) -> Dict[str, Any]:
        assessments = (
            db.query(SVIAssessment)
            .filter(SVIAssessment.case_id == case_id)
            .order_by(SVIAssessment.calculated_at.asc())
            .all()
        )
        if not assessments:
            return {
                "case_id": case_id,
                "current_svi": 35.0,
                "previous_svi": 35.0,
                "change": 0.0,
                "trend": "INSUFFICIENT_DATA",
                "trajectory": [],
                "escalating_alert": False
            }

        scores = [a.svi_score for a in assessments]
        current_svi = scores[-1]
        previous_svi = scores[-2] if len(scores) >= 2 else current_svi
        change = round(current_svi - previous_svi, 1)

        trend = assessments[-1].direction
        is_escalating = change > 12.0 or trend == "ESCALATING"

        return {
            "case_id": case_id,
            "current_svi": current_svi,
            "previous_svi": previous_svi,
            "change": change,
            "trend": trend,
            "trajectory": [
                {"date": a.calculated_at.strftime("%b %d"), "score": a.svi_score, "category": a.risk_category}
                for a in assessments
            ],
            "escalating_alert": is_escalating
        }

    def get_svi_explanation(self, db: Session, case_id: int) -> Dict[str, Any]:
        latest = self.get_latest_svi(db, case_id)
        return {
            "case_id": case_id,
            "assessment_id": latest.assessment_id,
            "svi_score": latest.svi_score,
            "risk_category": latest.risk_category,
            "confidence": latest.confidence,
            "direction": latest.direction,
            "human_readable_explanation": latest.explanation,
            "hard_override_reason": latest.hard_override_reason,
            "contradictions_detected": latest.contradictions_detected,
            "primary_dimensions": [
                {"name": d.dimension_name, "score": d.score, "weight": d.weight}
                for d in sorted(latest.dimensions, key=lambda x: x.score, reverse=True)[:3]
            ],
            "evidence_count": len(latest.evidences),
            "disclaimer": latest.disclaimer
        }

    def submit_human_review(
        self,
        db: Session,
        assessment_id: str,
        review_in: HumanReviewRequest
    ) -> HumanReviewResponse:
        assessment = db.query(SVIAssessment).filter(SVIAssessment.assessment_id == assessment_id).first()
        if not assessment:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assessment not found.")

        review = HumanReview(
            svi_assessment_id=assessment.id,
            case_id=assessment.case_id,
            reviewer_name=review_in.reviewer_name,
            reviewer_role=review_in.reviewer_role,
            action=review_in.action,
            original_risk_level=assessment.risk_category,
            adjusted_risk_level=review_in.adjusted_risk_level or assessment.risk_category,
            original_svi_score=assessment.svi_score,
            adjusted_svi_score=review_in.adjusted_svi_score or assessment.svi_score,
            professional_notes=review_in.professional_notes
        )
        db.add(review)

        # Update assessment review status without destroying original AI output
        assessment.human_review_status = review_in.action
        if review_in.adjusted_risk_level:
            assessment.risk_category = review_in.adjusted_risk_level
        if review_in.adjusted_svi_score:
            assessment.svi_score = review_in.adjusted_svi_score

        db.commit()
        db.refresh(review)

        return HumanReviewResponse(
            review_id=review.id,
            assessment_id=assessment.assessment_id,
            action=review.action,
            original_risk_level=review.original_risk_level,
            adjusted_risk_level=review.adjusted_risk_level,
            original_svi_score=review.original_svi_score,
            adjusted_svi_score=review.adjusted_svi_score,
            reviewer_name=review.reviewer_name,
            professional_notes=review.professional_notes,
            created_at=review.created_at
        )

    def get_assessment_evidence(self, db: Session, assessment_id: str) -> List[SVIEvidenceItem]:
        assessment = db.query(SVIAssessment).filter(SVIAssessment.assessment_id == assessment_id).first()
        if not assessment:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assessment not found.")

        return [
            SVIEvidenceItem(
                factor_name=e.factor_name,
                dimension_name=e.dimension_name,
                score_contribution=e.score_contribution,
                confidence=e.confidence,
                evidence_text=e.evidence_text,
                source=e.source,
                quote=e.quote,
                timestamp=e.timestamp
            )
            for e in assessment.evidences
        ]

    def simulate_scenario(
        self,
        scenario_id: str,
        custom_text: Optional[str] = None
    ) -> SVISimulateResponse:
        """
        Generates deterministic synthetic demonstrations for SIH evaluators.
        """
        scenarios = {
            "SCENARIO_LOW": {
                "label": "Low Distress / Stable Baseline",
                "text": custom_text or "Main abhi theek hoon, parivar mere saath hai aur police ne kal patrolling ki thi.",
                "q": [
                    {"question_id": "Q_SAFETY_BASE", "response": "Yes, completely"},
                    {"question_id": "Q_THREAT_BASE", "response": "No"},
                    {"question_id": "Q_SUPPORT_BASE", "response": "Yes, family/friends available"},
                    {"question_id": "Q_FUNCTIONAL_BASE", "response": "Not difficult"}
                ],
                "prev": [18.0, 20.0]
            },
            "SCENARIO_MODERATE": {
                "label": "Moderate Distress / Sleep Disturbance",
                "text": custom_text or "Raat ko bilkul neend nahi aati aur thodi ghabrahat rehti hai.",
                "q": [
                    {"question_id": "Q_SAFETY_BASE", "response": "Somewhat safe"},
                    {"question_id": "Q_THREAT_BASE", "response": "Yes, minor pressure"},
                    {"question_id": "Q_FUNCTIONAL_BASE", "response": "Moderately difficult"},
                    {"question_id": "Q_DISTRESS_BASE", "response": "Moderate worry"}
                ],
                "prev": [24.0, 32.0]
            },
            "SCENARIO_HIGH": {
                "label": "High Risk / Intimidation Disclosed",
                "text": custom_text or "Mujhe kal phir se dhamki di gayi ki case wapas lo nahi toh bura hoga.",
                "q": [
                    {"question_id": "Q_SAFETY_BASE", "response": "No, I feel unsafe"},
                    {"question_id": "Q_THREAT_BASE", "response": "Yes, direct threats or intimidation"},
                    {"question_id": "Q_SUPPORT_BASE", "response": "Limited support"},
                    {"question_id": "Q_DISTRESS_BASE", "response": "Overwhelming distress"}
                ],
                "prev": [42.0, 56.0]
            },
            "SCENARIO_CRITICAL": {
                "label": "Critical Peril / Hard Safety Override",
                "text": custom_text or "Ghar ke bahar log hathiyar le kar attacking now, mujhe turant police ki madad chahiye!",
                "q": [
                    {"question_id": "Q_SAFETY_BASE", "response": "No, I feel unsafe"},
                    {"question_id": "Q_THREAT_BASE", "response": "Yes, direct threats or intimidation"}
                ],
                "prev": [45.0, 68.0]
            },
            "SCENARIO_ESCALATING": {
                "label": "Rapid Trajectory Escalation (+24 pts)",
                "text": custom_text or "Panchayat ne social boycott kar diya hai aur ghar par aakar dhamki di.",
                "q": [
                    {"question_id": "Q_SAFETY_BASE", "response": "No, I feel unsafe"},
                    {"question_id": "Q_THREAT_BASE", "response": "Yes, direct threats or intimidation"},
                    {"question_id": "Q_SUPPORT_BASE", "response": "No, I am alone"}
                ],
                "prev": [32.0, 36.0]
            },
            "SCENARIO_IMPROVING": {
                "label": "Post-Intervention Recovery (-18 pts)",
                "text": custom_text or "Counselling ke baad ab thoda behtar mehsoos ho raha hai aur vakil sahab ne call kiya tha.",
                "q": [
                    {"question_id": "Q_SAFETY_BASE", "response": "Somewhat safe"},
                    {"question_id": "Q_THREAT_BASE", "response": "No"},
                    {"question_id": "Q_SUPPORT_BASE", "response": "Yes, family/friends available"}
                ],
                "prev": [64.0, 52.0]
            },
            "SCENARIO_CONTRADICTORY": {
                "label": "Contradiction Detection Flagged",
                "text": custom_text or "Mujhe bahut darr lagta hai ghar jaane mein aur kal dhamki di gayi.",
                "q": [
                    {"question_id": "Q_SAFETY_BASE", "response": "Yes, completely"},
                    {"question_id": "Q_THREAT_BASE", "response": "No"}
                ],
                "prev": [35.0]
            },
            "SCENARIO_LOW_CONFIDENCE": {
                "label": "Incomplete Input / Low Confidence",
                "text": custom_text or "Theek.",
                "q": [
                    {"question_id": "Q_SAFETY_BASE", "response": "Prefer not to answer"}
                ],
                "prev": None
            }
        }

        cfg = scenarios.get(scenario_id, scenarios["SCENARIO_LOW"])
        req = SVIAssessRequest(
            case_id=999,
            questionnaire_answers=cfg.get("q"),
            text_narrative=cfg.get("text"),
            language="hi"
        )
        assessment = svi_engine.assess(
            request=req,
            previous_scores=cfg.get("prev")
        )

        return SVISimulateResponse(
            scenario_id=scenario_id,
            label=cfg["label"],
            assessment=assessment,
            is_synthetic=True,
            statutory_banner="SYNTHETIC DEMONSTRATION DATA — SIH 2024 BENCHMARKS"
        )

    # Legacy Backward-Compatibility Methods
    def calculate_svi_for_case(
        self,
        db: Session,
        case_id: int,
        answers: List[Dict[str, Any]] = None
    ) -> RiskScoreOut:
        req = SVIAssessRequest(case_id=case_id, questionnaire_answers=answers)
        res = self.perform_svi_assessment(db, req)
        return RiskScoreOut(
            score_id=res.assessment_id,
            case_id=case_id,
            svi_score=res.svi_score,
            risk_level=res.risk_category,
            confidence="HIGH" if res.confidence >= 0.80 else "MODERATE",
            direction=res.direction,
            factors=[
                {"indicator": e.factor_name, "impact": "high" if e.score_contribution > 30 else "medium", "domain": e.dimension_name}
                for e in res.evidences
            ],
            human_review_required=res.human_review_required,
            calculated_at=res.calculated_at
        )

    def get_explanation(self, db: Session, case_id: int) -> ExplainabilityResponse:
        case = db.query(Case).filter(Case.id == case_id).first()
        if not case:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Case not found.")

        latest_assessment = (
            db.query(SVIAssessment)
            .filter(SVIAssessment.case_id == case_id)
            .order_by(SVIAssessment.calculated_at.desc())
            .first()
        )
        if not latest_assessment:
            self.perform_svi_assessment(db, SVIAssessRequest(case_id=case_id))
            latest_assessment = (
                db.query(SVIAssessment)
                .filter(SVIAssessment.case_id == case_id)
                .order_by(SVIAssessment.calculated_at.desc())
                .first()
            )

        current_score = latest_assessment.svi_score if latest_assessment else 68.5
        risk_category = latest_assessment.risk_category if latest_assessment else "HIGH"
        direction = latest_assessment.direction if latest_assessment else "STABLE"

        return ExplainabilityResponse(
            case_number=case.case_number,
            current_score=current_score,
            baseline_score=35.0,
            score_delta=round(current_score - 35.0, 1),
            risk_category=risk_category,
            direction=direction,
            what_changed=[
                {"domain": "SAFETY", "label": "Recent threat escalation reported", "shift": "+18 pts", "impact": "HIGH"}
            ],
            why_now=[
                {"factor": "Witness Intimidation Wave", "detail": "Direct threats to alter statement disclosed.", "urgency": "CRITICAL"}
            ],
            what_was_heard=[
                {"quote": "Mujhe abhi bhi bahut darr lagta hai.", "indicator": "Fear", "timestamp": "Recent", "confidence": "HIGH"}
            ],
            what_is_unknown=[
                {"domain": "POLICE_PATROL", "gap": "Confirmation of night PCR patrol log.", "action": "Request SP City duty sheet"}
            ],
            provenance_graph=[]
        )

risk_service = RiskService()
