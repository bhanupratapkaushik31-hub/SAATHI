import datetime
import uuid
from typing import Dict, Any, List, Optional, Tuple
from app.core.config import settings
from app.schemas.schemas import (
    SVIAssessRequest, SVIAssessResponse, SVIDimensionDetail,
    SVIEvidenceItem, SVIRecommendationItem, SVIContradiction,
    SpeechFeatures
)
from app.services.adaptive_questionnaire import adaptive_questionnaire

class SVIEngine:
    """
    Stress Vulnerability Index (SVI) Engine.
    Deterministic, explainable, multimodal risk assessment and evidence synthesis engine.
    Statutory Notice: Generates decision-support indicators for human caseworkers;
    never produces psychiatric or clinical diagnoses.
    """

    def __init__(self):
        # Configurable weights from settings
        self.weights = {
            "IMMEDIATE_SAFETY": settings.SVI_WEIGHT_IMMEDIATE_SAFETY,
            "CRISIS_INDICATORS": settings.SVI_WEIGHT_CRISIS_INDICATORS,
            "EMOTIONAL_DISTRESS": settings.SVI_WEIGHT_EMOTIONAL_DISTRESS,
            "THREAT_INTIMIDATION": settings.SVI_WEIGHT_THREAT_INTIMIDATION,
            "SOCIAL_VULNERABILITY": settings.SVI_WEIGHT_SOCIAL_VULNERABILITY,
            "FUNCTIONAL_IMPACT": settings.SVI_WEIGHT_FUNCTIONAL_IMPACT,
            "SUPPORT_AVAILABILITY": settings.SVI_WEIGHT_SUPPORT_AVAILABILITY,
            "ENGAGEMENT_CHANGE": settings.SVI_WEIGHT_ENGAGEMENT_CHANGE,
            "SPEECH_SIGNALS": settings.SVI_WEIGHT_SPEECH_SIGNALS,
            "LONGITUDINAL_CHANGE": settings.SVI_WEIGHT_LONGITUDINAL_CHANGE,
        }

    def assess(
        self,
        request: SVIAssessRequest,
        baseline_profile: Optional[Dict[str, Any]] = None,
        previous_scores: Optional[List[float]] = None
    ) -> SVIAssessResponse:
        """
        Main multimodal SVI calculation routine.
        """
        assessment_id = f"SVI-{uuid.uuid4().hex[:8].upper()}"
        evidences: List[SVIEvidenceItem] = []
        contradictions: List[SVIContradiction] = []

        # 1. Process Questionnaire if supplied
        q_results = {"domain_scores": {}, "indicators": []}
        if request.questionnaire_answers:
            q_results = adaptive_questionnaire.score_answers(request.questionnaire_answers)

        # 2. Process Text Narrative / NLP Indicators
        text = (request.text_narrative or "").strip().lower()
        extracted_indicators = list(request.indicators or []) + q_results.get("indicators", [])

        # 3. Detect Contradictions
        contradictions = self._detect_contradictions(text, request.questionnaire_answers)

        # 4. Calculate 10 Dimension Scores
        dimensions_dict = self._calculate_dimensions(
            text=text,
            extracted_indicators=extracted_indicators,
            q_scores=q_results.get("domain_scores", {}),
            speech_features=request.speech_features,
            baseline_profile=baseline_profile,
            previous_scores=previous_scores,
            evidences=evidences
        )

        # 5. Weighted Aggregate Score Calculation
        weighted_sum = 0.0
        total_weight = sum(self.weights.values())
        dimension_details: List[SVIDimensionDetail] = []

        for dim_name, weight in self.weights.items():
            dim_info = dimensions_dict.get(dim_name, {"score": 20.0, "confidence": 0.85, "source": "MULTIMODAL"})
            score = dim_info["score"]
            weighted_sum += score * weight

            dimension_details.append(
                SVIDimensionDetail(
                    dimension_name=dim_name,
                    score=round(score, 1),
                    weight=weight,
                    confidence=dim_info["confidence"],
                    evidence_count=dim_info.get("evidence_count", 1),
                    source=dim_info.get("source", "MULTIMODAL"),
                    notes=dim_info.get("notes")
                )
            )

        raw_svi = weighted_sum / (total_weight if total_weight > 0 else 1.0)
        svi_score = round(min(max(raw_svi, 0.0), 100.0), 1)

        # 6. Hard Safety Overrides Check
        hard_override = False
        override_reason = None

        if settings.ENABLE_HARD_SAFETY_OVERRIDES:
            is_critical_danger, danger_reason = self._check_hard_safety_override(
                text=text,
                dimensions_dict=dimensions_dict,
                indicators=extracted_indicators
            )
            if is_critical_danger:
                hard_override = True
                override_reason = danger_reason
                # Hard override ensures score is at least CRITICAL threshold
                if svi_score < settings.SVI_THRESHOLD_CRITICAL:
                    svi_score = max(svi_score, 78.5)

        # 7. Determine Risk Category via configurable thresholds
        risk_category = self.categorize_score(svi_score, hard_override)

        # 8. Longitudinal Trend & Direction
        direction, trend_evidence = self._calculate_trend(svi_score, previous_scores)
        if trend_evidence:
            evidences.append(trend_evidence)

        # 9. Confidence Calculation
        confidence = self._calculate_confidence(
            request=request,
            contradictions=contradictions,
            has_voice=bool(request.speech_features)
        )

        # 10. Generate Support Recommendations
        recommendations = self._generate_recommendations(
            svi_score=svi_score,
            risk_category=risk_category,
            dimensions=dimensions_dict,
            hard_override=hard_override
        )

        # 11. Human Review Requirement Flag
        human_review_required = (
            risk_category in ["HIGH", "CRITICAL"]
            or hard_override
            or bool(contradictions)
            or confidence < 0.75
        )

        # 12. Human-Readable Explanation
        explanation = self._build_explanation(
            svi_score=svi_score,
            risk_category=risk_category,
            direction=direction,
            dimensions_dict=dimensions_dict,
            hard_override_reason=override_reason,
            contradictions=contradictions
        )

        return SVIAssessResponse(
            assessment_id=assessment_id,
            case_id=request.case_id,
            svi_score=svi_score,
            risk_category=risk_category,
            confidence=round(confidence, 2),
            direction=direction,
            hard_override_triggered=hard_override,
            hard_override_reason=override_reason,
            contradictions_detected=bool(contradictions),
            contradictions=contradictions,
            dimensions=dimension_details,
            evidences=evidences,
            recommendations=recommendations,
            human_review_required=human_review_required,
            human_review_status="PENDING",
            explanation=explanation,
            model_version=settings.SVI_MODEL_VERSION,
            calculated_at=datetime.datetime.utcnow()
        )

    def categorize_score(self, score: float, hard_override: bool = False) -> str:
        """
        Maps numeric score (0-100) to risk category using configurable thresholds.
        """
        if hard_override or score >= settings.SVI_THRESHOLD_CRITICAL:
            return "CRITICAL"
        elif score >= settings.SVI_THRESHOLD_HIGH:
            return "HIGH"
        elif score >= settings.SVI_THRESHOLD_MODERATE:
            return "MODERATE"
        else:
            return "LOW"

    def _calculate_dimensions(
        self,
        text: str,
        extracted_indicators: List[str],
        q_scores: Dict[str, float],
        speech_features: Optional[SpeechFeatures],
        baseline_profile: Optional[Dict[str, Any]],
        previous_scores: Optional[List[float]],
        evidences: List[SVIEvidenceItem]
    ) -> Dict[str, Dict[str, Any]]:
        """
        Computes 10 normalized (0-100) dimension scores.
        """
        dims: Dict[str, Dict[str, Any]] = {}

        # 1. IMMEDIATE_SAFETY
        safe_score = q_scores.get("IMMEDIATE_SAFETY", 20.0)
        if any(k in text for k in ["kill", "attack", "weapon", "marna", "hathiyar", "darwaza", "ghar ke bahar"]):
            safe_score = max(safe_score, 85.0)
            evidences.append(SVIEvidenceItem(
                factor_name="Imminent Danger Disclosure",
                dimension_name="IMMEDIATE_SAFETY",
                score_contribution=45.0,
                confidence=0.95,
                evidence_text="Verbatim text reported acute danger or weapon presence near residence.",
                source="TEXT_NARRATIVE",
                quote=text[:80]
            ))
        elif any(k in text for k in ["stalk", "follow", "peecha", "unsafe", "darr"]):
            safe_score = max(safe_score, 65.0)
        dims["IMMEDIATE_SAFETY"] = {"score": min(safe_score, 100.0), "confidence": 0.92, "source": "MULTIMODAL"}

        # 2. CRISIS_INDICATORS
        crisis_score = q_scores.get("CRISIS_INDICATORS", 15.0)
        # Contextual analysis: Distinguish explicit self-harm statement from casual mentions
        is_direct_self_harm = any(p in text for p in [
            "i want to die", "marna chahta", "marna chahti", "end my life",
            "khudkushi", "suicide karna", "jaan de dunga", "jeene ka mann nahi"
        ])
        is_casual_mention = "movie" in text or "heard someone say" in text or "news" in text

        if is_direct_self_harm and not is_casual_mention:
            crisis_score = 95.0
            evidences.append(SVIEvidenceItem(
                factor_name="Acute Crisis Signal",
                dimension_name="CRISIS_INDICATORS",
                score_contribution=60.0,
                confidence=0.98,
                evidence_text="Contextual analysis identified explicit self-harm or suicidal intent statement.",
                source="TEXT_NARRATIVE",
                quote=text[:80]
            ))
        elif "hopeless" in text or "unbearable" in text or "bardasht nahi" in text:
            crisis_score = max(crisis_score, 60.0)
        dims["CRISIS_INDICATORS"] = {"score": min(crisis_score, 100.0), "confidence": 0.95, "source": "NLP_RULES"}

        # 3. EMOTIONAL_DISTRESS
        distress_score = q_scores.get("EMOTIONAL_DISTRESS", 25.0)
        if any(k in text for k in ["panic", "crying", "anxiety", "ghabrahat", "overwhelmed", "bahut darr"]):
            distress_score = max(distress_score, 70.0)
            evidences.append(SVIEvidenceItem(
                factor_name="Elevated Emotional Distress Signal",
                dimension_name="EMOTIONAL_DISTRESS",
                score_contribution=30.0,
                confidence=0.88,
                evidence_text="Reported severe situational anxiety, panic, or persistent crying.",
                source="TEXT_NARRATIVE"
            ))
        dims["EMOTIONAL_DISTRESS"] = {"score": min(distress_score, 100.0), "confidence": 0.88, "source": "CONVERSATION"}

        # 4. THREAT_INTIMIDATION
        threat_score = q_scores.get("THREAT_INTIMIDATION", 20.0)
        if any(k in text for k in ["threat", "dhamki", "retaliat", "case wapas", "withdraw", "boycott", "panchayat"]):
            threat_score = max(threat_score, 80.0)
            evidences.append(SVIEvidenceItem(
                factor_name="Witness Intimidation & Threat",
                dimension_name="THREAT_INTIMIDATION",
                score_contribution=40.0,
                confidence=0.92,
                evidence_text="Disclosed coercion to alter statement or withdraw atrocity grievance.",
                source="TEXT_NARRATIVE",
                quote=text[:80]
            ))
        dims["THREAT_INTIMIDATION"] = {"score": min(threat_score, 100.0), "confidence": 0.90, "source": "MULTIMODAL"}

        # 5. SOCIAL_VULNERABILITY
        soc_score = 25.0
        if any(k in text for k in ["alone", "isolate", "no one", "koi nahi", "boycott", "samaj se bahar"]):
            soc_score = 75.0
            evidences.append(SVIEvidenceItem(
                factor_name="Social Isolation / Community Pressure",
                dimension_name="SOCIAL_VULNERABILITY",
                score_contribution=35.0,
                confidence=0.85,
                evidence_text="Disclosed absence of trusted informal support or ostracization.",
                source="CONVERSATION"
            ))
        dims["SOCIAL_VULNERABILITY"] = {"score": soc_score, "confidence": 0.84, "source": "CONVERSATION"}

        # 6. FUNCTIONAL_IMPACT
        func_score = q_scores.get("FUNCTIONAL_IMPACT", 25.0)
        if any(k in text for k in ["sleep", "neend", "eating", "cannot eat", "kamzor", "unable to work", "kaam nahi"]):
            func_score = max(func_score, 70.0)
            evidences.append(SVIEvidenceItem(
                factor_name="Functional & Somatic Disruption",
                dimension_name="FUNCTIONAL_IMPACT",
                score_contribution=25.0,
                confidence=0.86,
                evidence_text="Severe sleep loss, appetite disruption, or inability to attend daily activities.",
                source="QUESTIONNAIRE_OR_TEXT"
            ))
        dims["FUNCTIONAL_IMPACT"] = {"score": min(func_score, 100.0), "confidence": 0.86, "source": "MULTIMODAL"}

        # 7. SUPPORT_AVAILABILITY (Score represents deficit / lack of support)
        sup_score = q_scores.get("SUPPORT_AVAILABILITY", 25.0)
        if any(k in text for k in ["lawyer", "vakil", "counsellor", "police help", "support"]):
            sup_score = max(sup_score - 10.0, 15.0)
        dims["SUPPORT_AVAILABILITY"] = {"score": min(sup_score, 100.0), "confidence": 0.85, "source": "MULTIMODAL"}

        # 8. ENGAGEMENT_CHANGE
        # Measured by participation completeness and response pacing
        eng_score = 20.0
        if len(text.split()) > 20 or len(extracted_indicators) >= 3:
            eng_score = 35.0
        dims["ENGAGEMENT_CHANGE"] = {"score": eng_score, "confidence": 0.80, "source": "INTERACTION"}

        # 9. SPEECH_SIGNALS
        # Normalizes acoustic measurements against personal baseline if available
        speech_score = 25.0
        if speech_features:
            curr_wpm = speech_features.speech_rate_wpm or 110.0
            curr_pause = speech_features.pause_ratio or 0.28
            base_wpm = baseline_profile.get("baseline_speech_rate_wpm", 110.0) if baseline_profile else 110.0
            base_pause = baseline_profile.get("baseline_pause_ratio", 0.28) if baseline_profile else 0.28

            # Calculate personal delta
            rate_delta = abs(curr_wpm - base_wpm)
            pause_delta = abs(curr_pause - base_pause)

            if rate_delta > 30.0 or pause_delta > 0.15:
                speech_score = 65.0
                evidences.append(SVIEvidenceItem(
                    factor_name="Prosodic Deviation from Baseline",
                    dimension_name="SPEECH_SIGNALS",
                    score_contribution=15.0,
                    confidence=0.82,
                    evidence_text=f"Acoustic prosody shifted ({rate_delta:.0f} WPM delta, pause ratio {curr_pause:.2f}) relative to personal baseline. Non-diagnostic change signal.",
                    source="VOICE_PROSODY"
                ))
            elif curr_pause > 0.35:
                speech_score = 50.0
        dims["SPEECH_SIGNALS"] = {"score": speech_score, "confidence": 0.82 if speech_features else 0.70, "source": "VOICE_PROSODY"}

        # 10. LONGITUDINAL_CHANGE
        long_score = 25.0
        if previous_scores and len(previous_scores) > 0:
            last_val = previous_scores[-1]
            # Will be adjusted in trend calculation
            long_score = min(max(last_val, 10.0), 90.0)
        dims["LONGITUDINAL_CHANGE"] = {"score": long_score, "confidence": 0.88 if previous_scores else 0.70, "source": "HISTORY"}

        return dims

    def _check_hard_safety_override(
        self,
        text: str,
        dimensions_dict: Dict[str, Dict[str, Any]],
        indicators: List[str]
    ) -> Tuple[bool, Optional[str]]:
        """
        Evaluates hard safety triggers:
        Confirmed immediate peril, acute self-harm statement, or emergency flags.
        """
        # Trigger 1: Acute Self-Harm / Suicide Signal
        if dimensions_dict.get("CRISIS_INDICATORS", {}).get("score", 0) >= 90.0:
            return True, "Hard Safety Override: Explicit self-harm or acute crisis statement disclosed."

        # Trigger 2: Imminent Physical Peril / Attack In Progress
        if any(k in text for k in ["attacking now", "breaking in", "weapon right now", "turant police", "hathiyar le kar"]):
            return True, "Hard Safety Override: Active physical danger or armed confrontation reported."

        # Trigger 3: Severe Child Safety Concern or Forced Confinement
        if any(k in text for k in ["kidnapped", "locked inside", "bandh kar rakha", "child in danger"]):
            return True, "Hard Safety Override: Confinement or immediate child protection alert."

        return False, None

    def _detect_contradictions(
        self,
        text: str,
        questionnaire_answers: Optional[List[Dict[str, Any]]]
    ) -> List[SVIContradiction]:
        """
        Identifies mutually incompatible statements to alert human reviewers without making assumptions.
        """
        contradictions: List[SVIContradiction] = []
        if not questionnaire_answers:
            return contradictions

        safe_in_q = any(
            a.get("question_id") == "Q_SAFETY_BASE" and "completely" in str(a.get("response", "")).lower()
            for a in questionnaire_answers
        )
        unsafe_in_text = any(w in text for w in ["unsafe", "very scared", "darr lagta hai", "threaten", "danger"])

        if safe_in_q and unsafe_in_text:
            contradictions.append(SVIContradiction(
                factor="Perceived Personal Safety",
                earlier_statement="Structured questionnaire marked: 'Yes, completely safe'",
                later_statement=f"Narrative statement expressed: '{text[:60]}...'",
                impact="ELEVATED_HUMAN_REVIEW"
            ))

        no_threat_in_q = any(
            a.get("question_id") == "Q_THREAT_BASE" and "no" == str(a.get("response", "")).lower().strip()
            for a in questionnaire_answers
        )
        threat_in_text = any(w in text for w in ["threat", "dhamki", "pressure", "coerce"])

        if no_threat_in_q and threat_in_text:
            contradictions.append(SVIContradiction(
                factor="Threat Disclosures",
                earlier_statement="Questionnaire answered: 'No threats'",
                later_statement="Narrative disclosed: 'threat or pressure reported'",
                impact="ELEVATED_HUMAN_REVIEW"
            ))

        return contradictions

    def _calculate_confidence(
        self,
        request: SVIAssessRequest,
        contradictions: List[SVIContradiction],
        has_voice: bool
    ) -> float:
        """
        Multi-factor confidence calculation.
        """
        base_confidence = 0.85
        if request.questionnaire_answers and len(request.questionnaire_answers) >= 3:
            base_confidence += 0.05
        if has_voice:
            base_confidence += 0.04
        if request.text_narrative and len(request.text_narrative) > 30:
            base_confidence += 0.03
        if contradictions:
            base_confidence -= 0.15  # Contradiction explicitly reduces certainty

        return min(max(base_confidence, 0.50), 0.98)

    def _calculate_trend(
        self,
        current_svi: float,
        previous_scores: Optional[List[float]]
    ) -> Tuple[str, Optional[SVIEvidenceItem]]:
        """
        Evaluates longitudinal trajectory and escalation alerts.
        """
        if not previous_scores or len(previous_scores) == 0:
            return "STABLE", None

        last_score = previous_scores[-1]
        delta = current_svi - last_score

        if delta > 12.0:
            direction = "ESCALATING"
            evidence = SVIEvidenceItem(
                factor_name="Acute Trajectory Escalation",
                dimension_name="LONGITUDINAL_CHANGE",
                score_contribution=35.0,
                confidence=0.92,
                evidence_text=f"Rapid score escalation detected ({last_score:.1f} → {current_svi:.1f}, +{delta:.1f} pts). Immediate caseworker review triggered.",
                source="LONGITUDINAL"
            )
        elif delta > 4.0:
            direction = "WORSENING"
            evidence = SVIEvidenceItem(
                factor_name="Upward Vulnerability Trend",
                dimension_name="LONGITUDINAL_CHANGE",
                score_contribution=15.0,
                confidence=0.88,
                evidence_text=f"Score increased from {last_score:.1f} to {current_svi:.1f} (+{delta:.1f} pts).",
                source="LONGITUDINAL"
            )
        elif delta < -5.0:
            direction = "IMPROVING"
            evidence = SVIEvidenceItem(
                factor_name="Stabilizing Trajectory",
                dimension_name="LONGITUDINAL_CHANGE",
                score_contribution=-15.0,
                confidence=0.88,
                evidence_text=f"Score improved from {last_score:.1f} to {current_svi:.1f} ({delta:.1f} pts) following intervention.",
                source="LONGITUDINAL"
            )
        else:
            direction = "STABLE"
            evidence = None

        return direction, evidence

    def _generate_recommendations(
        self,
        svi_score: float,
        risk_category: str,
        dimensions: Dict[str, Dict[str, Any]],
        hard_override: bool
    ) -> List[SVIRecommendationItem]:
        """
        Synthesizes structured action pathways for caseworkers.
        """
        recs: List[SVIRecommendationItem] = []

        if hard_override or risk_category == "CRITICAL":
            recs.append(SVIRecommendationItem(
                recommendation_type="EMERGENCY_SUPPORT",
                priority="CRITICAL",
                rationale="Immediate safety escalation or crisis protocol active. Duty protection officer review required within 2 hours.",
                confidence=0.98
            ))
            recs.append(SVIRecommendationItem(
                recommendation_type="HUMAN_REVIEW",
                priority="CRITICAL",
                rationale="Mandatory human caseworker evaluation under Atrocity Relief Rules.",
                confidence=0.95
            ))

        if dimensions.get("THREAT_INTIMIDATION", {}).get("score", 0) >= 50.0:
            recs.append(SVIRecommendationItem(
                recommendation_type="PROTECTION_ASSESSMENT",
                priority="HIGH",
                rationale="Elevated witness threat or coercion disclosed. Review police escort or round-the-clock check at residence.",
                confidence=0.92
            ))
            recs.append(SVIRecommendationItem(
                recommendation_type="LEGAL_AID",
                priority="HIGH",
                rationale="Connect with District Legal Services Authority (DLSA) for free panel advocate representation.",
                confidence=0.94
            ))

        if dimensions.get("EMOTIONAL_DISTRESS", {}).get("score", 0) >= 45.0 or dimensions.get("CRISIS_INDICATORS", {}).get("score", 0) >= 40.0:
            recs.append(SVIRecommendationItem(
                recommendation_type="COUNSELLING",
                priority="HIGH" if risk_category in ["HIGH", "CRITICAL"] else "MODERATE",
                rationale="Empathetic, trauma-informed psychological first aid with Tele-MANAS (14416) or district counsellor.",
                confidence=0.90
            ))

        if dimensions.get("IMMEDIATE_SAFETY", {}).get("score", 0) >= 65.0:
            recs.append(SVIRecommendationItem(
                recommendation_type="RELOCATION_SUPPORT",
                priority="HIGH",
                rationale="Complainant disclosed unsafe residence or home displacement risk. Evaluate temporary shelter facility.",
                confidence=0.88
            ))

        # Default routine recommendation if low risk
        if not recs:
            recs.append(SVIRecommendationItem(
                recommendation_type="COUNSELLING",
                priority="LOW",
                rationale="Optional supportive check-in and statutory rights information sharing.",
                confidence=0.85
            ))

        return recs

    def _build_explanation(
        self,
        svi_score: float,
        risk_category: str,
        direction: str,
        dimensions_dict: Dict[str, Dict[str, Any]],
        hard_override_reason: Optional[str],
        contradictions: List[SVIContradiction]
    ) -> str:
        """
        Produces concise human-readable narrative rationale.
        """
        if hard_override_reason:
            return f"Vulnerability level classified as {risk_category} (SVI: {svi_score}) via {hard_override_reason}"

        # Find top 2 highest dimension contributors
        sorted_dims = sorted(
            dimensions_dict.items(),
            key=lambda x: x[1].get("score", 0) * self.weights.get(x[0], 0.05),
            reverse=True
        )
        top_factors = [d[0].replace("_", " ").title() for d in sorted_dims[:2]]

        notes = f"Current distress vulnerability score is {svi_score:.0f}/100 ({risk_category}, {direction}), driven primarily by elevated signals in {', '.join(top_factors)}."
        if contradictions:
            notes += f" Note: {len(contradictions)} conflicting disclosures were detected between questionnaire and narrative statements, elevating human review priority."

        return notes

svi_engine = SVIEngine()
