from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas.schemas import ChatMessageInput, ChatMessageOutput, ChatHistoryMessage
from app.services.chat_service import chat_service

router = APIRouter(prefix="/chat", tags=["Chatbot & Safety Assistant"])

@router.post("/message", response_model=ChatMessageOutput, summary="Send Support Message & Screen for Risk")
def send_chat_message(chat_in: ChatMessageInput, db: Session = Depends(get_db)):
    """
    Receives conversational input, executes safety hold screening, detects threat/distress
    indicators, and returns empathetic trauma-informed response without medical diagnosis.
    """
    return chat_service.process_message(db, chat_in)

@router.get("/history/{case_id}", response_model=List[ChatHistoryMessage], summary="Get Conversation History")
def get_chat_history(case_id: int, db: Session = Depends(get_db)):
    """Returns stored conversation transcript and risk flag annotations for the case."""
    return chat_service.get_history(db, case_id)
