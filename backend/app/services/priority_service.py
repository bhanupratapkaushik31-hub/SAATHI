from typing import List, Dict, Any, Tuple
from app.core.config import settings

class PriorityService:
    """
    Intelligent Case Prioritisation Service.
    Statutory Notice: Case priority is an administrative dispatch ordering, NOT a clinical diagnosis.
    Priority explanations are grounded in transparent, configurable safety and escalation rules.
    """
    def calculate_case_priority(
        self,
        svi_score: float,
        early_warning_score: float,
        risk_level: str,
        velocity: str = "LOW",
        safety_override: bool = False,
        persistent_high_distress: bool = False,
        dimension_spikes_count: int = 0,
        missed_checkins: int = 0,
        has_overdue_intervention: bool = False,
        human_review_required: bool = False
    ) -> Tuple[str, List[str]]:
        reasons = []

        # 1. Evaluate P1 — CRITICAL conditions
        is_p1 = False
        if safety_override:
            is_p1 = True
            reasons.append("Immediate safety concern detected (active threat or acute peril).")
        if svi_score >= settings.SVI_THRESHOLD_CRITICAL:
            is_p1 = True
            reasons.append(f"Current SVI score ({svi_score:.1f}) meets or exceeds critical threshold ({settings.SVI_THRESHOLD_CRITICAL}).")
        if early_warning_score >= settings.EWS_THRESHOLD_URGENT and svi_score >= 50.0:
            is_p1 = True
            reasons.append(f"Early Warning Score ({early_warning_score:.0f}) indicates urgent escalation momentum.")
        if velocity == "RAPID" and svi_score >= 60.0:
            is_p1 = True
            reasons.append("Accelerated trajectory velocity (RAPID points/day) observed over recent sessions.")

        if is_p1:
            if human_review_required:
                reasons.append("Duty officer verification currently pending.")
            return "P1_CRITICAL", reasons

        # 2. Evaluate P2 — URGENT conditions
        is_p2 = False
        if early_warning_score >= settings.EWS_THRESHOLD_ELEVATED:
            is_p2 = True
            reasons.append(f"Elevated Early Warning Score ({early_warning_score:.0f}) signals sustained worsening.")
        if svi_score >= settings.SVI_THRESHOLD_HIGH:
            is_p2 = True
            reasons.append(f"High risk classification (SVI {svi_score:.1f} >= {settings.SVI_THRESHOLD_HIGH}).")
        if persistent_high_distress:
            is_p2 = True
            reasons.append("Chronic high distress maintained across 3+ consecutive monitoring check-ins.")
        if dimension_spikes_count >= 1:
            is_p2 = True
            reasons.append(f"Acute dimensional surge ({dimension_spikes_count} subdimension spike >= 20 pts).")
        if has_overdue_intervention:
            is_p2 = True
            reasons.append("Assigned multi-agency intervention has breached statutory SLA window.")
        if missed_checkins >= 1 and svi_score >= 50.0:
            is_p2 = True
            reasons.append(f"Unscheduled check-in gap ({missed_checkins} missed follow-up on high-risk case).")

        if is_p2:
            return "P2_URGENT", reasons

        # 3. Evaluate P3 — HIGH PRIORITY conditions
        if early_warning_score >= settings.EWS_THRESHOLD_WATCH or svi_score > settings.SVI_THRESHOLD_MODERATE:
            reasons.append(f"Moderate vulnerability tier (SVI {svi_score:.1f}) requiring scheduled support.")
            if velocity in ["MODERATE", "HIGH"]:
                reasons.append(f"Upward trajectory velocity ({velocity}) noted.")
            return "P3_PRIORITY", reasons

        # 4. Fallback: P4 — ROUTINE
        reasons.append("Stable indicators within expected monitoring baseline.")
        return "P4_ROUTINE", reasons

    def get_sla_window_hours(self, priority: str) -> int:
        if priority == "P1_CRITICAL":
            return settings.SLA_P1_CRITICAL_HOURS
        elif priority == "P2_URGENT":
            return settings.SLA_P2_URGENT_HOURS
        elif priority == "P3_PRIORITY":
            return settings.SLA_P3_PRIORITY_HOURS
        else:
            return settings.SLA_P4_ROUTINE_HOURS

priority_service = PriorityService()
