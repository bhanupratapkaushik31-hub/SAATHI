from typing import Dict, Any, List
from sqlalchemy.orm import Session
from app.models.models import Case, Conversation, Message
from app.schemas.schemas import ConversationSummaryOutput
from app.services.conversation_manager import conversation_manager

class SummaryService:
    """
    Generates structured, non-diagnostic conversation summaries for caseworker review.
    Synthesizes disclosed indicators, concerns, and requested support services.
    """
    def generate_summary(self, db: Session, case_id: int) -> ConversationSummaryOutput:
        case = db.query(Case).filter(Case.id == case_id).first()
        conv = db.query(Conversation).filter(Conversation.case_id == case_id).first()
        messages = (
            db.query(Message)
            .filter(Message.case_id == case_id)
            .order_by(Message.timestamp.asc())
            .all()
        )

        state = conversation_manager.get_state(db, case_id) if conv else {}
        collected = state.get("collected_information", {})

        # Aggregate risk flags and user texts
        user_texts = [m.message_text for m in messages if m.sender == "VICTIM"]
        aggregated_flags: List[str] = []
        for m in messages:
            if m.risk_flags:
                for f in m.risk_flags:
                    if f not in aggregated_flags:
                        aggregated_flags.append(f)

        # Distill presenting concern
        presenting = collected.get("presenting_concern")
        if not presenting:
            presenting = user_texts[0] if user_texts else "General grievance intake"

        # Distill safety concern
        threat_flags = [f for f in aggregated_flags if any(t in f.lower() for t in ["threat", "intimidation", "danger", "harm", "retaliation"])]
        if threat_flags or collected.get("safety_response"):
            safety_concern = collected.get("safety_response") or f"Reported situational concerns: {', '.join(threat_flags)}"
        else:
            safety_concern = "No acute physical threat explicitly disclosed."

        # Distill distress indicators
        distress_flags = [f for f in aggregated_flags if any(d in f.lower() for d in ["fear", "insomnia", "distress", "panic", "isolation", "sleep"])]

        # Distill support requested
        support_requested: List[str] = []
        combined_text = " ".join(user_texts).lower()
        if any(w in combined_text for w in ["legal", "kanoon", "wakeel", "dlsa", "court", "adhikar"]):
            support_requested.append("DLSA Free Legal Aid")
        if any(w in combined_text for w in ["counsel", "counsellor", "man", "dimag", "chinta", "ro"]):
            support_requested.append("Trauma & Mental Health Counselling")
        if any(w in combined_text for w in ["police", "suraksha", "protect", "protection", "dhamki"]):
            support_requested.append("Witness & Complainant Protection")
        if any(w in combined_text for w in ["doctor", "chot", "dawa", "hospital", "medical"]):
            support_requested.append("Medical Assistance")

        if not support_requested:
            support_requested = ["Case Follow-up & Welfare Monitoring"]

        lang = conv.language if conv else "hi"
        channel = conv.channel if conv else "CHATBOT"
        requires_human = bool(conv.requires_human_review) if conv else (len(threat_flags) > 0)

        return ConversationSummaryOutput(
            case_id=case_id,
            presenting_concern=presenting,
            safety_concern=safety_concern,
            reported_distress_indicators=distress_flags if distress_flags else ["Mild situational worry reported"],
            threat_indicators=threat_flags if threat_flags else ["None registered"],
            support_requested=support_requested,
            language=lang,
            interaction_channel=channel,
            human_review_required=requires_human,
            total_turns=len(messages),
            disclaimer=(
                "Statutory notice: This summary synthesizes victim-disclosed concerns for human caseworker review. "
                "It does not represent a psychiatric or forensic evaluation."
            )
        )

summary_service = SummaryService()
