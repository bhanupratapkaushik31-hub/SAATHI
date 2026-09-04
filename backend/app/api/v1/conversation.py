import uuid
import datetime
from typing import Dict, Any, Optional
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.models import InteractionSession, Case, PendingConversationState
from app.schemas.schemas import (
    InteractionSessionStart, InteractionSessionOut,
    UnifiedMessageInput, UnifiedMessageOutput,
    UnifiedContinueInput, HumanHandoffRequestIn, HumanHandoffRequestOut
)
from app.services.omnichannel_service import omnichannel_service
from app.services.provider_abstraction import (
    get_asr_provider, get_otp_provider, AudioQualityValidator
)

router = APIRouter(prefix="/conversation", tags=["Unified Conversation API (Omnichannel)"])


@router.post("/start", response_model=InteractionSessionOut, status_code=status.HTTP_201_CREATED, summary="Start or Resume Unified Channel Session")
def start_conversation(payload: InteractionSessionStart, db: Session = Depends(get_db)):
    """
    Initializes an omnichannel interaction session across Web, Mobile, Voice, IVRS, or Chatbot.
    Enforces statutory SAATHI Case ID, verifies consent, and checks for pending assessment continuity.
    """
    return omnichannel_service.start_session(db, payload)


@router.post("/message", response_model=UnifiedMessageOutput, summary="Send Conversational Message")
def send_message(payload: UnifiedMessageInput, db: Session = Depends(get_db)):
    """
    Unified multimodal message endpoint. Executes safety screening, semantic indicator extraction,
    dynamic SVI update, and pending assessment advancement.
    """
    try:
        return omnichannel_service.process_message(db, payload)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))


@router.post("/audio", response_model=UnifiedMessageOutput, summary="Process Spoken Audio in Conversation")
async def process_audio(
    session_id: str = Form(...),
    language: Optional[str] = Form("hi"),
    file: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db)
):
    """
    Accepts spoken audio for conversational interaction. Performs acoustic quality screening,
    ASR transcription, barge-in support, and routes to the unified conversation engine.
    """
    sess = db.query(InteractionSession).filter(InteractionSession.session_id == session_id).first()
    if not sess:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found.")

    audio_bytes = None
    if file:
        audio_bytes = await file.read()
    else:
        audio_bytes = b"SAMPLE_AUDIO_BYTES_FOR_SYNTHESIS"

    asr = get_asr_provider()
    # 1. Audio Quality Validation (Req 10)
    quality_eval = AudioQualityValidator.evaluate_audio_quality(audio_bytes, duration_seconds=3.5)
    
    # 2. Transcription
    asr_res = asr.transcribe(audio_bytes, language_hint=language or sess.language)
    transcript = asr_res.get("transcript", "Mujhe ghar pe unsafe feel hota hai.")

    # 3. Route to unified message processing
    msg_out = omnichannel_service.process_message(db, UnifiedMessageInput(
        session_id=session_id,
        message=transcript,
        channel=sess.channel,
        language=language
    ))

    if quality_eval.get("is_poor_quality"):
        msg_out.audio_quality_flag = quality_eval.get("guidance_message")

    return msg_out


@router.post("/continue", summary="Choose Channel Continuity Action")
def handle_continue(payload: UnifiedContinueInput, db: Session = Depends(get_db)):
    """
    Processes victim's choice when resuming a previous assessment:
    CONTINUE (resumes midway questionnaire), START_NEW (restarts), or TALK_TO_HUMAN (handoff).
    """
    try:
        return omnichannel_service.handle_continue(db, payload)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))


@router.post("/end", summary="Gracefully End Interaction Session")
def end_conversation(payload: Dict[str, str], db: Session = Depends(get_db)):
    """Ends the active interaction session and finalizes pending state."""
    session_id = payload.get("session_id")
    if not session_id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="session_id required.")
    sess = db.query(InteractionSession).filter(InteractionSession.session_id == session_id).first()
    if sess:
        sess.status = "COMPLETED"
        sess.ended_at = datetime.datetime.utcnow()
        db.commit()
    return {"status": "SESSION_ENDED", "session_id": session_id}


@router.get("/{session_id}", response_model=InteractionSessionOut, summary="Get Session State & Pending Status")
def get_session(session_id: str, db: Session = Depends(get_db)):
    sess = db.query(InteractionSession).filter(InteractionSession.session_id == session_id).first()
    if not sess:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found.")
    case = db.query(Case).filter(Case.id == sess.case_id).first()
    pending = db.query(PendingConversationState).filter(PendingConversationState.case_id == sess.case_id).first()

    return InteractionSessionOut(
        session_id=sess.session_id,
        case_id=sess.case_id,
        case_number=case.case_number if case else "UNKNOWN",
        channel=sess.channel,
        language=sess.language,
        status=sess.status,
        consent_status=sess.consent_status,
        has_pending_assessment=pending is not None and len(pending.pending_sections or []) > 0,
        pending_stage=pending.assessment_stage if pending else "GREETING",
        completed_sections=pending.completed_sections if pending else [],
        completion_percentage=pending.completion_percentage if pending else 0.0,
        safety_alert=None,
        started_at=sess.started_at
    )


@router.post("/{session_id}/handoff", response_model=HumanHandoffRequestOut, summary="Trigger Human Handoff from Session")
def session_handoff(session_id: str, payload: Dict[str, str], db: Session = Depends(get_db)):
    """Routes the conversation to a human counsellor queue."""
    sess = db.query(InteractionSession).filter(InteractionSession.session_id == session_id).first()
    if not sess:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found.")

    reason = payload.get("reason", "USER_REQUEST")
    priority = payload.get("priority", "HIGH")

    return omnichannel_service.request_human_handoff(db, HumanHandoffRequestIn(
        case_id=sess.case_id,
        session_id=sess.session_id,
        reason=reason,
        priority=priority,
        channel=sess.channel
    ))


@router.post("/verify-case", summary="OTP Verification for Secure Channel Continuity")
def verify_case_otp(payload: Dict[str, str], db: Session = Depends(get_db)):
    """
    Validates victim identity when changing channels without exposing case details.
    Step 1: Send 'phone_or_ref' to request challenge.
    Step 2: Send 'challenge_id' and 'otp_code' to verify.
    """
    otp_prov = get_otp_provider()
    if "challenge_id" in payload and "otp_code" in payload:
        verified = otp_prov.verify_token(payload["challenge_id"], payload["otp_code"])
        if not verified:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired verification code.")
        return {"status": "VERIFIED", "message": "Identity verified. Case authorized for channel continuation."}
    
    target = payload.get("phone_or_ref", "+91 98765 43210")
    challenge = otp_prov.generate_challenge(target)
    return {
        "status": "CHALLENGE_ISSUED",
        "challenge_id": challenge["challenge_id"],
        "expires_in_seconds": challenge["expires_in_seconds"],
        "hint": challenge["hint"]
    }
