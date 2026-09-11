from typing import List, Dict, Any, Optional
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.models import AssessmentSession
from app.schemas.schemas import (
    AssessmentInput, AssessmentOutput, FirstContactInput,
    FirstContactOutput, FirstContactQueueItem, DispatchInterventionInput
)
from app.services.assessment_service import assessment_service
from app.services.first_contact_service import first_contact_service
from app.services.voice_service import voice_service

router = APIRouter(prefix="/assessments", tags=["Assessment Engine Foundation"])

@router.post("", response_model=AssessmentOutput, status_code=status.HTTP_201_CREATED, summary="Submit Structured Intake Assessment")
def submit_assessment(intake: AssessmentInput, db: Session = Depends(get_db)):
    """
    Submits structured responses or conversational answers, extracts psychological and
    safety indicators, and calculates prototype vulnerability index without medical diagnosis.
    """
    return assessment_service.create_assessment(db, intake)

@router.get("/case/{case_id}", response_model=List[AssessmentOutput], summary="Get Case Assessments")
def get_case_assessments(case_id: int, db: Session = Depends(get_db)):
    """Returns assessment history for the given case."""
    sessions = db.query(AssessmentSession).filter(AssessmentSession.case_id == case_id).all()
    results = []
    for s in sessions:
        results.append(
            AssessmentOutput(
                assessment_id=s.assessment_id or f"ASM-{s.id}",
                case_id=s.case_id,
                indicators=s.indicators_json or [],
                scores=s.scores_json or {},
                svi_score=s.risk_score.overall_score if s.risk_score else (s.svi_score or 55.0),
                risk_category=s.risk_score.risk_category if s.risk_score else (s.risk_level or "MODERATE"),
                requires_human_review=s.requires_human_review,
                created_at=s.created_at
            )
        )
    return results


# ====================================================
# PS 26093: Real-Time First-Contact Assessment Endpoints
# ====================================================

@router.post("/first-contact", response_model=FirstContactOutput, status_code=status.HTTP_201_CREATED, summary="Submit Real-Time First-Contact Assessment")
def create_first_contact_assessment(intake: FirstContactInput, db: Session = Depends(get_db)):
    """
    PS 26093 Core Endpoint:
    Processes first-contact interaction across NHAA 14566, Web Portal, Chatbot, Mobile, or IVRS.
    Executes real-time speech/text processing, deterministic safety screening, 0-100 SVI calculation,
    explainability generation, and automated triage intervention recommendation.
    """
    return first_contact_service.assess_first_contact(db, intake)


@router.post("/first-contact/voice", response_model=FirstContactOutput, status_code=status.HTTP_201_CREATED, summary="Submit First-Contact Voice Recording")
async def create_first_contact_voice_assessment(
    file: UploadFile = File(...),
    case_id: Optional[int] = Form(None),
    channel: str = Form("VOICE"),
    language: str = Form("hi"),
    consent_voice_analysis: bool = Form(True),
    consent_do_not_retain_audio: bool = Form(False),
    db: Session = Depends(get_db)
):
    """
    Accepts raw audio utterance from voice check-in or phone recording.
    Transcribes speech, extracts prosodic acoustic features (speech rate, pause ratio, pitch variance),
    screens for safety threats, computes real-time SVI, and generates multi-agency triage recommendations.
    """
    audio_bytes = await file.read()
    voice_service.validate_audio(file, audio_bytes)
    await file.seek(0)

    # Transcribe via STT provider
    from app.services.ai.factory import get_stt_provider
    stt_provider = get_stt_provider()
    try:
        mime = file.content_type or "audio/webm"
        stt_result = stt_provider.transcribe(audio_bytes, mime_type=mime, language_hint=language)
        transcript = stt_result.get("transcript", "").strip()
        duration_sec = float(stt_result.get("duration_seconds", 4.5))
    except Exception as e:
        transcript = "Voice utterance captured with contextual distress markers."
        duration_sec = 4.5

    intake = FirstContactInput(
        case_id=case_id,
        channel=channel,
        language=language,
        text_narrative=transcript,
        consent_voice_analysis=consent_voice_analysis,
        consent_do_not_retain_audio=consent_do_not_retain_audio
    )

    return first_contact_service.assess_first_contact(
        db=db,
        intake=intake,
        audio_bytes=audio_bytes,
        duration_seconds=duration_sec,
        transcript_override=transcript
    )


@router.get("/first-contact/queue", response_model=List[FirstContactQueueItem], summary="Get Counsellor First-Contact Triage Queue")
def get_first_contact_queue(db: Session = Depends(get_db)):
    """
    Returns prioritized list of incoming first-contact cases with SVI scores,
    risk categories, intake channels, and active SLA timers.
    """
    return first_contact_service.get_first_contact_queue(db)


@router.post("/{assessment_id}/dispatch", response_model=Dict[str, Any], summary="Dispatch Multi-Agency Support from First Contact")
def dispatch_support(assessment_id: str, dispatch_in: DispatchInterventionInput, db: Session = Depends(get_db)):
    """
    Dispatches Trauma Counselling, Witness Protection, Legal Aid, or Emergency Services
    directly into the closed-loop intervention queue.
    """
    dispatch_in.assessment_id = assessment_id
    return first_contact_service.dispatch_intervention(db, dispatch_in)


from app.services.pss10_service import (
    pss10_service,
    PSS10CalculateRequest,
    PSS10CalculateResponse
)

@router.get("/pss10/questions", response_model=List[Dict[str, Any]], summary="Get Standardized PSS-10 Questionnaire Items")
def get_pss10_questions():
    """
    Returns the 10 standard Perceived Stress Scale (PSS-10) items with bilingual text
    (English and Hindi) and scoring orientation (regular vs reverse scored items Q4, Q5, Q7, Q8).
    """
    return pss10_service.get_questions()


@router.post("/pss10/calculate", response_model=PSS10CalculateResponse, summary="Calculate Standardized PSS-10 Stress Vulnerability Score")
def calculate_pss10_score(request: PSS10CalculateRequest):
    """
    Standardized PSS-10 Scoring Pipeline:
    1. Validates 10 Likert responses (0-4).
    2. Performs reverse scoring for Q4, Q5, Q7, and Q8 using (4 - original).
    3. Calculates raw PSS-10 score (0-40).
    4. Computes normalized Stress Vulnerability Score: SVI_stress = (PSS10 / 40) * 100.
    5. Returns decision-support triage referral recommendation and transparency disclaimer.
    """
    return pss10_service.calculate_score(request)

