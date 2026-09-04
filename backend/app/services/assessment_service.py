import datetime
import uuid
from typing import List, Dict, Any
from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from app.models.models import AssessmentSession, AssessmentResponse, Indicator, ProtectiveFactor, Case
from app.schemas.schemas import AssessmentInput, AssessmentOutput
from app.services.risk_engine import risk_engine
from app.services.safety_engine import safety_engine

class AssessmentService:
    def create_assessment(self, db: Session, intake: AssessmentInput) -> AssessmentOutput:
        case = db.query(Case).filter(Case.id == intake.case_id).first()
        if not case:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Case not found.")

        aid = f"ASM-{uuid.uuid4().hex[:8].upper()}"

        session = AssessmentSession(
            assessment_id=aid,
            case_id=case.id,
            session_number=len(case.assessments) + 1,
            channel=intake.source,
            language=intake.language,
            status="COMPLETED",
            started_at=datetime.datetime.utcnow(),
            completed_at=datetime.datetime.utcnow()
        )
        db.add(session)
        db.commit()
        db.refresh(session)

        # Store individual responses and derive domain indicators
        indicators_extracted = []
        requires_human_review = False

        for ans in intake.answers:
            resp = AssessmentResponse(
                session_id=session.id,
                question_id=ans.get("question_id", "Q_CUSTOM"),
                domain=ans.get("domain", "PSYCHOLOGICAL"),
                question_text=ans.get("question_text", "Intake question"),
                response_text=ans.get("response_text", ""),
                skipped=ans.get("skipped", False),
                preferred_not_to_answer=ans.get("preferred_not_to_answer", False)
            )
            db.add(resp)

            # Evaluate safety holds on each text answer
            if ans.get("response_text"):
                eval_res = safety_engine.evaluate_safety(ans["response_text"], [])
                if eval_res.get("stop_assessment"):
                    requires_human_review = True

            # Derive domain indicator
            val = float(ans.get("score_value", 1.0))
            ind = Indicator(
                session_id=session.id,
                domain=ans.get("domain", "PSYCHOLOGICAL"),
                indicator_name=ans.get("indicator_name", "distress_signal"),
                value=val,
                confidence="HIGH" if val > 2 else "MODERATE",
                source_type="STRUCTURED_INTAKE",
                quote=ans.get("response_text")
            )
            db.add(ind)
            indicators_extracted.append({
                "domain": ind.domain,
                "indicator": ind.indicator_name,
                "value": ind.value,
                "confidence": ind.confidence
            })

        # Add standard protective buffer
        prot = ProtectiveFactor(
            session_id=session.id,
            factor_name="Engaged in self-reported supportive intake check-in",
            confidence="HIGH"
        )
        db.add(prot)

        # Compute prototype SVI
        subscores = {
            "safety": 65.0,
            "psychological": 60.0,
            "social": 45.0,
            "functional": 40.0,
            "contextual": 30.0,
            "protective": 50.0
        }
        risk_result = risk_engine.calculate_risk(subscores, completeness_pct=85.0)

        session.indicators_json = indicators_extracted
        session.scores_json = subscores
        session.requires_human_review = requires_human_review
        db.commit()

        return AssessmentOutput(
            assessment_id=session.assessment_id or aid,
            case_id=case.id,
            indicators=indicators_extracted,
            scores=subscores,
            svi_score=risk_result["overall_score"],
            risk_category=risk_result["risk_category"],
            requires_human_review=requires_human_review,
            created_at=session.created_at
        )

assessment_service = AssessmentService()
