from typing import List, Optional
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas.schemas import (
    CaseCreate, CaseUpdate, CaseSummaryOut, CaseDetailOut, CaseTimelineEventOut,
    HumanHandoffRequest, HumanHandoffResponse, ConversationSummaryOutput
)
from app.services.case_service import case_service

router = APIRouter(prefix="/cases", tags=["Cases"])

@router.post("", response_model=CaseDetailOut, status_code=status.HTTP_201_CREATED, summary="Create / Lodge Case")
def create_case(case_in: CaseCreate, db: Session = Depends(get_db)):
    """Lodges a new case via helpline, portal, or intake form."""
    return case_service.create_case(db, case_in)

@router.get("", response_model=List[CaseSummaryOut], summary="List Monitored Cases")
def list_cases(
    district: Optional[str] = None,
    state: Optional[str] = None,
    status_filter: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """Returns active monitored cases filtered by district, state, or triage status."""
    return case_service.get_cases(
        db, district=district, state=state, status_filter=status_filter
    )

@router.get("/{case_id}", response_model=CaseDetailOut, summary="Get Comprehensive Case Dossier")
def get_case_detail(case_id: int, db: Session = Depends(get_db)):
    """Retrieves full case details including protective factors, verified status, and interventions."""
    return case_service.get_case_detail(db, case_id)

@router.patch("/{case_id}", response_model=CaseDetailOut, summary="Update Case Stage or Priority")
def update_case(case_id: int, case_up: CaseUpdate, db: Session = Depends(get_db)):
    """Updates case stage, assigned counsellor, or priority."""
    return case_service.update_case(db, case_id, case_up)

@router.get("/{case_id}/timeline", response_model=List[CaseTimelineEventOut], summary="Get Case Event Timeline")
def get_case_timeline(case_id: int, db: Session = Depends(get_db)):
    """Returns chronological audit of events, check-ins, interventions, and alerts."""
    return case_service.get_timeline(db, case_id)

@router.post("/{case_id}/handoff", response_model=HumanHandoffResponse, summary="Forward Case for Human Review")
def trigger_human_handoff(
    case_id: int,
    payload: HumanHandoffRequest,
    db: Session = Depends(get_db)
):
    """
    Manually or programmatically queues a case into the authorized human review queue.
    Accepts reasons: HIGH_RISK, CRITICAL_RISK, USER_REQUEST, REPEATED_DISTRESS, SAFETY_CONCERN, AI_UNCERTAINTY.
    """
    from app.services.emergency_service import emergency_service
    res = emergency_service.trigger_crisis_hold(
        db=db,
        case_id=case_id,
        reason=payload.reason,
        detected_indicators=[payload.reason],
        notes=payload.notes
    )
    import datetime
    return HumanHandoffResponse(
        status="QUEUED",
        message="Your request has been forwarded for human review.",
        case_id=case_id,
        handoff_id=res["handoff_id"],
        assigned_queue=res["assigned_queue"],
        timestamp=datetime.datetime.utcnow()
    )

@router.get("/{case_id}/conversation-summary", response_model=ConversationSummaryOutput, summary="Get Structured Conversation Summary")
def get_case_conversation_summary(
    case_id: int,
    db: Session = Depends(get_db)
):
    """
    Generates a structured, non-diagnostic conversation summary synthesizing
    disclosed distress indicators, threat disclosures, and requested support.
    """
    from app.services.summary_service import summary_service
    return summary_service.generate_summary(db, case_id)

