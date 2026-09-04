from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas.schemas import RiskScoreOut, ExplainabilityResponse
from app.services.risk_service import risk_service

router = APIRouter(prefix="/risk", tags=["SVI Risk Scoring & Explainability"])

@router.post("/calculate/{case_id}", response_model=RiskScoreOut, summary="Calculate Prototype SVI Score")
def calculate_risk(case_id: int, db: Session = Depends(get_db)):
    """
    Computes transparent Saathi Vulnerability Index (SVI 0-100) based on multidimensional indicators.
    AI output is explicitly framed as risk indicators and support prioritization, not medical diagnosis.
    """
    return risk_service.calculate_svi_for_case(db, case_id)

@router.get("/explain/{case_id}", response_model=ExplainabilityResponse, summary="Get 4 Explainability Pillars")
def get_explainability(case_id: int, db: Session = Depends(get_db)):
    """
    Returns human-readable explanation factors: What Changed, Why Now, What Was Heard, and What Is Unknown.
    """
    return risk_service.get_explanation(db, case_id)
