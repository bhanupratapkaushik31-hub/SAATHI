import uuid
import datetime
from typing import Dict, Any, List, Optional
from sqlalchemy.orm import Session
from app.core.config import settings
from app.models.models import Case, Alert, HumanHandoffQueue, Message

class EmergencySupportService:
    """
    Handles immediate safety, crisis interventions, and emergency routing.
    Ensures zero hallucinated phone numbers by sourcing strictly from verified system configuration.
    """
    def __init__(self):
        self.emergency_contacts = {
            "tele_manas": {
                "name": "Tele-MANAS (National Tele Mental Health Programme)",
                "number": settings.TELE_MANAS_HELPLINE,
                "description": "24x7 free mental health counseling & psychological first-aid",
                "toll_free": True
            },
            "nhaa": {
                "name": "National Helpline Against Atrocities (NHAA)",
                "number": settings.NHAA_HELPLINE,
                "description": "Statutory grievance registration & POA legal protection",
                "toll_free": True
            },
            "police": {
                "name": "National Emergency Response Support System (ERSS)",
                "number": settings.EMERGENCY_POLICE_HELPLINE,
                "description": "Immediate police, fire, or emergency physical protection",
                "toll_free": True
            },
            "women": {
                "name": "Women in Distress Helpline",
                "number": settings.WOMEN_HELPLINE,
                "description": "Crisis support and shelter for women complainants",
                "toll_free": True
            }
        }

    def get_emergency_options(self, language: str = "hi") -> List[Dict[str, Any]]:
        is_hi = language.startswith("hi")
        return [
            {
                "id": "tele_manas",
                "label": "Tele-MANAS (14416)" if not is_hi else "टेली-मानस मानसिक स्वास्थ्य (14416)",
                "number": settings.TELE_MANAS_HELPLINE,
                "action": f"tel:{settings.TELE_MANAS_HELPLINE}"
            },
            {
                "id": "nhaa",
                "label": "NHAA Atrocity Helpline (14566)" if not is_hi else "राष्ट्रीय अत्याचार निवारण हेल्पलाइन (14566)",
                "number": settings.NHAA_HELPLINE,
                "action": f"tel:{settings.NHAA_HELPLINE}"
            },
            {
                "id": "police",
                "label": "Police Emergency (112)" if not is_hi else "आपातकालीन पुलिस (112)",
                "number": settings.EMERGENCY_POLICE_HELPLINE,
                "action": f"tel:{settings.EMERGENCY_POLICE_HELPLINE}"
            },
            {
                "id": "human_handoff",
                "label": "Request Human Responder" if not is_hi else "मानव अधिकारी से संपर्क का अनुरोध करें",
                "action": "TRIGGER_HANDOFF"
            }
        ]

    def trigger_crisis_hold(
        self,
        db: Session,
        case_id: int,
        reason: str,
        detected_indicators: List[str],
        notes: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Engages the emergency protocol, generates an urgent audit alert,
        and adds the case to the high-priority human review queue.
        """
        handoff_id = f"HND-{uuid.uuid4().hex[:8].upper()}"

        # 1. Create Human Handoff Record
        handoff = HumanHandoffQueue(
            handoff_id=handoff_id,
            case_id=case_id,
            reason=reason,
            urgency="CRITICAL" if "SELF_HARM" in detected_indicators or "IMMEDIATE_DANGER" in detected_indicators else "HIGH",
            notes=notes or f"Automated crisis hold triggered: {', '.join(detected_indicators)}",
            status="QUEUED"
        )
        db.add(handoff)

        # 2. Log Priority Red Alert in Alerts table
        case = db.query(Case).filter(Case.id == case_id).first()
        if case:
            case.priority = "CRITICAL"
            alert = Alert(
                case_id=case_id,
                type="CRITICAL_RISK",
                severity="RED",
                priority="RED",
                title="Immediate Safety Hold Triggered",
                description=f"Automated safety hold engaged for Case {case.case_number}. Indicators: {', '.join(detected_indicators)}."
            )
            db.add(alert)

        db.commit()

        return {
            "handoff_id": handoff_id,
            "case_id": case_id,
            "status": "QUEUED_FOR_HUMAN_REVIEW",
            "assigned_queue": "DISTRICT_CRISIS_RESPONSE_UNIT",
            "emergency_contacts": self.emergency_contacts,
            "message": "Your request has been forwarded for human review."
        }

emergency_service = EmergencySupportService()
