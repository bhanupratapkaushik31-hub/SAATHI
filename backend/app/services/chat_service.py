from typing import List
from sqlalchemy.orm import Session
from app.models.models import Message
from app.schemas.schemas import ChatMessageInput, ChatMessageOutput, ChatHistoryMessage
from app.services.conversation_manager import conversation_manager

class ChatService:
    def process_message(self, db: Session, chat_in: ChatMessageInput) -> ChatMessageOutput:
        # Route through full 9-stage conversation state machine with pre-LLM safety gate
        output = conversation_manager.process_turn(db, chat_in, source_modality="TEXT")
        
        # Ensure backward-compatible flag names for crisis holds
        if "SELF_HARM" in output.risk_flags and "CRISIS_SELF_HARM_ALERT" not in output.risk_flags:
            output.risk_flags.append("CRISIS_SELF_HARM_ALERT")
            
        return output

    def get_history(self, db: Session, case_id: int) -> List[ChatHistoryMessage]:
        messages = (
            db.query(Message)
            .filter(Message.case_id == case_id)
            .order_by(Message.timestamp.asc())
            .all()
        )
        return [ChatHistoryMessage.model_validate(m) for m in messages]

chat_service = ChatService()
