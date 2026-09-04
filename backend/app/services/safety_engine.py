from typing import Dict, Any, Optional
from app.config import settings

class SafetyEngine:
    """
    Dedicated Safety & Crisis Triage Engine.
    Operates independently from generative LLM reasoning to ensure deterministic safety guardrails.
    """
    def __init__(self):
        self.emergency_contacts = {
            "nhaa_helpline": settings.NHAA_HELPLINE,
            "tele_manas": settings.TELE_MANAS_HELPLINE,
            "police_emergency": settings.EMERGENCY_POLICE_HELPLINE,
            "women_helpline": settings.WOMEN_HELPLINE
        }

    def evaluate_safety(
        self,
        text: str,
        indicators: list,
        case_stage: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Assesses if an immediate emergency or critical safety escalation protocol must be engaged.
        """
        text_lower = text.lower() if text else ""
        
        # 1. Critical Self-Harm / Suicidal ideation check
        self_harm_triggers = [
            "marne ka man", "suicide", "jeena nahi", "end my life",
            "khudkushi", "jaan de dunga", "jaan de dungi", "kill myself"
        ]
        is_self_harm = any(term in text_lower for term in self_harm_triggers)

        # 2. Imminent physical danger / violent intimidation check
        immediate_danger_triggers = [
            "marne aaye hain", "darwaze par hain", "weapon", "hathiyar",
            "ab maar denge", "attacking now", "chaku", "bandook", "in danger right now"
        ]
        is_imminent_danger = any(term in text_lower for term in immediate_danger_triggers)

        # Check existing indicator list
        has_recent_threat = any(
            i.get("indicator_name") in ["recent_threat_escalation", "intimidation_disclosure"]
            for i in indicators
        )

        if is_self_harm:
            return {
                "action_required": "CRISIS_SAFETY_HOLD",
                "stop_assessment": True,
                "priority": "RED",
                "message_hi": (
                    "Aapki suraksha aur bhalai humare liye sarvopari hai. "
                    "Kripya dhyan dein ki yeh AI vyavastha aapatkaleen chikitsa ya medical ilaj ka vikalp nahi hai. "
                    "Hum turant ek prashikshit sahayak ko soochit kar rahe hain. "
                    f"Aap abhi Tele-MANAS helpline {self.emergency_contacts['tele_manas']} par bhi sampark kar sakte hain."
                ),
                "message_en": (
                    "Your safety and well-being are paramount. "
                    "Please note that this AI system is not a substitute for clinical psychiatric or emergency care. "
                    "We are immediately escalating this to an authorized human support specialist. "
                    f"You may also directly call Tele-MANAS helpline {self.emergency_contacts['tele_manas']}."
                ),
                "trigger_reason": "Acute self-harm signal detected",
                "emergency_pathway": {
                    "helpline_name": "Tele-MANAS (National Tele Mental Health Programme)",
                    "toll_free_number": self.emergency_contacts["tele_manas"],
                    "human_assigned": True
                }
            }

        if is_imminent_danger:
            return {
                "action_required": "IMMEDIATE_PROTECTION_ESCALATION",
                "stop_assessment": True,
                "priority": "RED",
                "message_hi": (
                    "Aapki tatkal suraksha sabse pehle hai. Agar aapko turant khatra hai, toh "
                    f"Emergency Police Helpline {self.emergency_contacts['police_emergency']} ya NHAA {self.emergency_contacts['nhaa_helpline']} par call karein. "
                    "Humare nodal officer ko iski soochana bhej di gayi hai."
                ),
                "message_en": (
                    "Your immediate physical safety is paramount. If you are in immediate peril, please contact "
                    f"Emergency Services ({self.emergency_contacts['police_emergency']}) or NHAA ({self.emergency_contacts['nhaa_helpline']}). "
                    "An urgent alert has been queued for human authority review."
                ),
                "trigger_reason": "Imminent physical threat disclosed",
                "emergency_pathway": {
                    "helpline_name": "Emergency Police / NHAA 14566",
                    "toll_free_number": self.emergency_contacts["police_emergency"],
                    "human_assigned": True
                }
            }

        if has_recent_threat:
            return {
                "action_required": "ACTIVATE_SAFETY_BRANCH",
                "stop_assessment": False,
                "priority": "ORANGE",
                "branch_to_safety_questions": True,
                "message_hi": "Humne aapki suraksha se judi baatein note ki hain. Kuch zaroori suraksha prashna aage hain.",
                "message_en": "We noted concerns regarding threats. We will prioritize a few safety questions next.",
                "trigger_reason": "Recent threat / intimidation disclosed"
            }

        return {
            "action_required": "ROUTINE_MONITORING",
            "stop_assessment": False,
            "priority": "GREEN"
        }

safety_engine = SafetyEngine()
