from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models import MockNHAACase, Case, RiskScore
from app.schemas import MockNHAACaseOut
from app.services.mock_nhaa_service import mock_nhaa_service

router = APIRouter(prefix="/api/mock-nhaa", tags=["Mock NHAA 14566 Integration"])

@router.get("/cases", response_model=List[MockNHAACaseOut])
def list_nhaa_cases(db: Session = Depends(get_db)):
    nhaa_cases = db.query(MockNHAACase).all()
    results = []
    for nc in nhaa_cases:
        latest = db.query(RiskScore).filter(RiskScore.case_id == nc.case_id).order_by(RiskScore.calculated_at.desc()).first()
        results.append(MockNHAACaseOut(
            nhaa_ticket_id=nc.nhaa_ticket_id,
            saathi_case_id=nc.case_id,
            caller_category=nc.caller_category,
            registration_date=nc.registration_date.strftime("%Y-%m-%d"),
            grievance_summary=nc.grievance_summary,
            case_stage=nc.case.case_stage if nc.case else "INVESTIGATION",
            status=nc.status,
            latest_saathi_svi=latest.overall_score if latest else 35.0,
            latest_risk_category=latest.risk_category if latest else "MODERATE",
            safety_review_requested=(latest.risk_category in ["HIGH", "CRITICAL"]) if latest else False
        ))
    return results

@router.get("/cases/{ticket_id}")
def get_nhaa_case_profile(ticket_id: str):
    return mock_nhaa_service.get_external_case_profile(ticket_id)

@router.post("/cases/{ticket_id}/sync")
def sync_case_to_nhaa(ticket_id: str, db: Session = Depends(get_db)):
    nc = db.query(MockNHAACase).filter(MockNHAACase.nhaa_ticket_id == ticket_id).first()
    if not nc:
        raise HTTPException(status_code=404, detail="NHAA ticket not found")

    latest = db.query(RiskScore).filter(RiskScore.case_id == nc.case_id).order_by(RiskScore.calculated_at.desc()).first()
    score = latest.overall_score if latest else 45.0
    cat = latest.risk_category if latest else "MODERATE"

    return mock_nhaa_service.sync_saathi_assessment_to_nhaa(
        ticket_id=ticket_id,
        svi_score=score,
        risk_category=cat,
        recommendation="District Trauma Counsellor follow-up & Witness Protection review"
    )
