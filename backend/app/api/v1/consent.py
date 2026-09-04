from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.models import Consent
from app.schemas.schemas import ConsentCreate, ConsentOut
from app.services.consent_service import consent_service

router = APIRouter(prefix="/consent", tags=["Informed Consent & Privacy"])

@router.post("", response_model=ConsentOut, status_code=status.HTTP_201_CREATED, summary="Record Informed Consent")
def record_consent(consent_in: ConsentCreate, db: Session = Depends(get_db)):
    """Records explicit consent purpose, timestamp, and version."""
    return consent_service.record_consent(db, consent_in)

@router.get("/{victim_id}", response_model=List[ConsentOut], summary="Get Victim Consent History")
def get_victim_consent(victim_id: int, db: Session = Depends(get_db)):
    """Retrieves consent records granted or withdrawn by the complainant."""
    consents = db.query(Consent).filter(Consent.victim_id == victim_id).all()
    return [ConsentOut.model_validate(c) for c in consents]

@router.post("/{consent_id}/withdraw", response_model=ConsentOut, summary="Withdraw Consent")
def withdraw_consent(consent_id: int, db: Session = Depends(get_db)):
    """Revokes active consent for automated processing."""
    return consent_service.withdraw_consent(db, consent_id)
