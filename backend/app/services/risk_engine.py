from typing import Dict, Any, List, Optional
import datetime

class RiskEngine:
    """
    Dynamic Distress and Vulnerability Scoring Engine (SVI - Saathi Vulnerability Index).
    Combines multi-dimensional indicators (Psychological, Safety, Social, Functional, Context)
    and protective offsets to yield a transparent 0-100 score and trajectory.
    """
    def __init__(self):
        # Configurable weights for dimensions
        self.weights = {
            "safety": 0.35,          # Heaviest weight given physical safety / intimidation priority
            "psychological": 0.25,   # Distress, anxiety, sleep disturbances
            "social": 0.15,          # Isolation, community boycott, family status
            "functional": 0.15,      # Daily living disruption, work ability
            "case_stage": 0.10       # Pre-trial, compensation pendency stress
        }
        self.protective_discount = 0.20  # Dampens vulnerability if strong support exists

    def calculate_subscores(
        self,
        indicators: List[Dict[str, Any]],
        protective_factors: List[Dict[str, Any]],
        case_stage: str = "INVESTIGATION",
        responses: Optional[List[Dict[str, Any]]] = None
    ) -> Dict[str, float]:
        """
        Calculates normalized (0-100) subscores across domains.
        """
        # 1. Safety Subscore
        safety_indicators = [i for i in indicators if i.get("domain") == "SAFETY"]
        has_threat = any(i.get("indicator_name") == "recent_threat_escalation" for i in safety_indicators)
        has_intimidation = any(i.get("indicator_name") == "intimidation_disclosure" for i in safety_indicators)
        has_fear = any(i.get("indicator_name") == "fear_reported" for i in safety_indicators)

        safety_score = 20.0
        if has_fear: safety_score += 25.0
        if has_intimidation: safety_score += 35.0
        if has_threat: safety_score += 20.0
        safety_score = min(max(safety_score, 0.0), 100.0)

        # 2. Psychological Subscore
        psy_indicators = [i for i in indicators if i.get("domain") == "PSYCHOLOGICAL"]
        has_sleep = any(i.get("indicator_name") == "sleep_disturbance" for i in psy_indicators)
        has_hopelessness = any(i.get("indicator_name") == "hopelessness_indicator" for i in psy_indicators)

        psy_score = 25.0
        if has_sleep: psy_score += 25.0
        if has_hopelessness: psy_score += 35.0
        if any(i.get("indicator_name") == "severe_anxiety" for i in psy_indicators): psy_score += 20.0
        psy_score = min(max(psy_score, 0.0), 100.0)

        # 3. Social Subscore
        soc_indicators = [i for i in indicators if i.get("domain") == "SOCIAL"]
        has_isolation = any(i.get("indicator_name") == "social_isolation" for i in soc_indicators)
        soc_score = 55.0 if has_isolation else 25.0

        # 4. Functional Subscore
        # Deduced from sleep disruption or explicit answers
        func_score = 60.0 if has_sleep else 30.0

        # 5. Case Stage Context Subscore
        stage_weights = {
            "COMPLAINT_REGISTERED": 65.0,
            "INVESTIGATION": 70.0,
            "COURT_TRIAL": 80.0,
            "COMPENSATION": 50.0,
            "REHABILITATION": 35.0,
            "CLOSED": 15.0
        }
        case_score = stage_weights.get(case_stage, 50.0)

        # 6. Protective Factor Subscore (Higher protective factor means higher protective capability)
        prot_score = 0.0
        if protective_factors:
            prot_score = min(len(protective_factors) * 30.0 + 20.0, 90.0)
        else:
            prot_score = 20.0

        return {
            "safety": round(safety_score, 1),
            "psychological": round(psy_score, 1),
            "social": round(soc_score, 1),
            "functional": round(func_score, 1),
            "contextual": round(case_score, 1),
            "protective": round(prot_score, 1)
        }

    def calculate_risk(
        self,
        subscores: Dict[str, float],
        voice_features: Optional[Dict[str, Any]] = None,
        previous_scores: Optional[List[float]] = None,
        completeness_pct: float = 85.0
    ) -> Dict[str, Any]:
        """
        Computes overall SVI score (0-100), risk category, trajectory velocity, and confidence.
        """
        # Raw weighted vulnerability
        raw_vulnerability = (
            subscores["safety"] * self.weights["safety"] +
            subscores["psychological"] * self.weights["psychological"] +
            subscores["social"] * self.weights["social"] +
            subscores["functional"] * self.weights["functional"] +
            subscores["contextual"] * self.weights["case_stage"]
        )

        # Protective factor discount
        protective_offset = (subscores["protective"] / 100.0) * 15.0
        overall_score = max(min(raw_vulnerability - protective_offset, 100.0), 0.0)
        overall_score = round(overall_score, 1)

        # Categorization
        if overall_score >= 80.0:
            category = "CRITICAL"
        elif overall_score >= 60.0:
            category = "HIGH"
        elif overall_score >= 35.0:
            category = "MODERATE"
        else:
            category = "LOW"

        # Trajectory & Direction
        direction = "STABLE"
        is_escalating_watch = False
        rate_of_change = 0.0

        if previous_scores and len(previous_scores) > 0:
            last_score = previous_scores[-1]
            rate_of_change = overall_score - last_score
            if rate_of_change > 12.0:
                direction = "ESCALATING"
                is_escalating_watch = True
            elif rate_of_change > 4.0:
                direction = "RISING"
            elif rate_of_change < -5.0:
                direction = "IMPROVING"
            else:
                direction = "STABLE"

        # Confidence assessment based on completeness and data sources
        if completeness_pct >= 80.0 and voice_features:
            confidence = "HIGH"
        elif completeness_pct >= 50.0:
            confidence = "MODERATE"
        else:
            confidence = "LOW"

        return {
            "overall_score": overall_score,
            "risk_category": category,
            "direction": direction,
            "confidence": confidence,
            "completeness_pct": completeness_pct,
            "subscores": subscores,
            "rate_of_change": round(rate_of_change, 1),
            "is_escalating_watch": is_escalating_watch,
            "disclaimer": (
                "Prototype decision-support scoring model for authorized human review. "
                "Does not constitute an automated psychiatric or legal diagnosis."
            )
        }

risk_engine = RiskEngine()
