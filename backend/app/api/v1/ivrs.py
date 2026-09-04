from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.models import InteractionSession, Case
from app.schemas.schemas import IVRSWebhookInput, IVRSInputRequest, IVRSResponse
from app.services.ivrs_service import ivrs_service

router = APIRouter(prefix="/ivrs", tags=["IVRS Telephony Gateway"])


@router.post("/webhook", response_model=IVRSResponse, summary="Incoming Telephony Call Webhook (14566 Helpline)")
def ivrs_webhook(payload: IVRSWebhookInput, db: Session = Depends(get_db)):
    """
    Receives incoming telephone call event from telecom carrier / mock provider.
    Resolves caller to SAATHI Case ID, evaluates previous assessment continuity,
    and returns synthesized voice greeting with speech-first & DTMF menu options.
    """
    return ivrs_service.handle_webhook(db, payload)


@router.post("/input", response_model=IVRSResponse, summary="Process DTMF Keypad or Spoken Voice in IVRS")
def ivrs_input(payload: IVRSInputRequest, db: Session = Depends(get_db)):
    """
    Accepts DTMF digits or spoken Indic vernacular utterances from telephone call.
    Interprets intent ('CONTINUE', 'REPORT', 'SAFETY', 'HUMAN', 'LANGUAGE', 'REPEAT', 'EXIT'),
    updates pending case assessment state, or triggers emergency safety intervention.
    """
    return ivrs_service.process_input(db, payload)


@router.get("/session/{session_id}", response_model=IVRSResponse, summary="Get Current IVRS Call Session Status")
def get_ivrs_session(session_id: str, db: Session = Depends(get_db)):
    sess = db.query(InteractionSession).filter(InteractionSession.session_id == session_id).first()
    if not sess:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="IVRS session not found.")

    return IVRSResponse(
        session_id=sess.session_id,
        case_id=sess.case_id,
        prompt_text="Active call session. Press 1 to continue, 2 to report, 3 for safety assistance.",
        audio_url="/api/v1/voice/sample-ivrs-prompt.mp3",
        expected_input="DTMF_OR_SPEECH",
        current_menu_level=1,
        is_emergency=False,
        hangup=sess.status == "COMPLETED"
    )
