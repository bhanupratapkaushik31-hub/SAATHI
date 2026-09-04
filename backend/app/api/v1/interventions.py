from typing import List, Optional
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas.schemas import InterventionCreate, InterventionUpdate, InterventionOut
from app.services.intervention_service import intervention_service

router = APIRouter(prefix="/interventions", tags=["Multi-Agency Interventions"])

@router.post("", response_model=InterventionOut, status_code=status.HTTP_201_CREATED, summary="Create Intervention Dispatch")
def create_intervention(int_in: InterventionCreate, db: Session = Depends(get_db)):
    """Dispatches a support intervention across DLSA, Police, Medical, or Trauma Counselling."""
    return intervention_service.create_intervention(db, int_in)

@router.get("", response_model=List[InterventionOut], summary="List Interventions Queue")
def list_interventions(
    case_id: Optional[int] = None,
    support_type: Optional[str] = None,
    status_filter: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """Lists intervention queue with SLA countdowns and departmental assignments."""
    return intervention_service.get_interventions(
        db, case_id=case_id, support_type=support_type, status_filter=status_filter
    )

@router.get("/{intervention_id}", response_model=InterventionOut, summary="Get Intervention Details")
def get_intervention(intervention_id: int, db: Session = Depends(get_db)):
    """Retrieves specific intervention with notes history."""
    return intervention_service.get_intervention_by_id(db, intervention_id)

@router.patch("/{intervention_id}", response_model=InterventionOut, summary="Update Intervention Status or Officer")
def update_intervention(intervention_id: int, update_in: InterventionUpdate, db: Session = Depends(get_db)):
    """Updates intervention status (PENDING, ASSIGNED, IN_PROGRESS, COMPLETED, ESCALATED, CANCELLED)."""
    return intervention_service.update_intervention(db, intervention_id, update_in)
