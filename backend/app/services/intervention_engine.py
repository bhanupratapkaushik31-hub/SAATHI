from typing import Dict, Any, List, Optional
import datetime
from sqlalchemy.orm import Session
from app.models import Intervention, Alert, Case, RiskScore

class InterventionEngine:
    """
    Closed-Loop Intervention Engine.
    Maps multidimensional vulnerabilities to specific support streams,
    tracks operational SLAs, assignment, contact attempts, and triggers reassessment.
    """
    def __init__(self):
        self.sla_rules = {
            "CRITICAL": 4,      # 4-hour SLA for critical safety/distress
            "HIGH": 12,        # 12-hour SLA
            "MODERATE": 48,    # 48-hour SLA
            "LOW": 96          # 96-hour SLA routine follow-up
        }

    def recommend_interventions(
        self,
        risk_score: float,
        risk_category: str,
        subscores: Dict[str, float],
        indicators: List[Dict[str, Any]]
    ) -> List[Dict[str, Any]]:
        """
        Determines targeted interventions across support departments.
        """
        recommendations = []

        # 1. Safety & Protection Review
        if subscores.get("safety", 0) >= 60.0 or any("threat" in i.get("indicator_name", "") for i in indicators):
            recommendations.append({
                "support_type": "SAFETY_PROTECTION",
                "priority": "HIGH" if subscores.get("safety", 0) >= 75 else "MEDIUM",
                "sla_hours": self.sla_rules.get(risk_category, 12),
                "suggested_action": "Urgent review with Sub-Divisional Magistrate / Nodal Police Officer for witness protection.",
                "department": "District Administration / Witness Protection Cell"
            })

        # 2. Mental Health & Trauma Counselling
        if subscores.get("psychological", 0) >= 50.0:
            recommendations.append({
                "support_type": "COUNSELLING",
                "priority": "HIGH" if subscores.get("psychological", 0) >= 70 else "MEDIUM",
                "sla_hours": self.sla_rules.get(risk_category, 24),
                "suggested_action": "Assign District Trauma Counsellor for telephonic or in-person empathetic support check-in.",
                "department": "District Mental Health Programme / Tele-MANAS"
            })

        # 3. Legal Aid Support
        if any("court" in i.get("quote", "").lower() or "vakeel" in i.get("quote", "").lower() for i in indicators):
            recommendations.append({
                "support_type": "LEGAL_AID",
                "priority": "MEDIUM",
                "sla_hours": 48,
                "suggested_action": "Route case details to District Legal Services Authority (DLSA) panel advocate.",
                "department": "DLSA (District Legal Services Authority)"
            })

        # 4. Welfare & Rehabilitation Support
        if subscores.get("social", 0) >= 60.0:
            recommendations.append({
                "support_type": "REHABILITATION",
                "priority": "LOW",
                "sla_hours": 72,
                "suggested_action": "Verify disbursement of interim relief compensation and social security benefits.",
                "department": "Social Welfare Department"
            })

        if not recommendations:
            recommendations.append({
                "support_type": "COUNSELLING",
                "priority": "LOW",
                "sla_hours": 72,
                "suggested_action": "Periodic routine well-being check-in in 14 days.",
                "department": "Community Support Officer"
            })

        return recommendations

    def create_intervention_record(
        self,
        db: Session,
        case_id: int,
        alert_id: Optional[int],
        support_type: str,
        risk_category: str
    ) -> Intervention:
        sla = self.sla_rules.get(risk_category, 24)
        intervention = Intervention(
            case_id=case_id,
            alert_id=alert_id,
            support_type=support_type,
            status="NEW",
            sla_target_hours=sla,
            assigned_to="Duty Counsellor - Central Unit",
            assigned_at=datetime.datetime.utcnow()
        )
        db.add(intervention)
        db.commit()
        db.refresh(intervention)
        return intervention

intervention_engine = InterventionEngine()
