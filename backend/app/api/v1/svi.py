from typing import List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas.schemas import (
    SVIAssessRequest, SVIAssessResponse, HumanReviewRequest,
    HumanReviewResponse, SVIEvidenceItem, SVISimulateRequest,
    SVISimulateResponse
)
from app.services.risk_service import risk_service

router = APIRouter(prefix="/svi", tags=["Stress Vulnerability Index (SVI) Engine"])

@router.post("/assess", response_model=SVIAssessResponse, summary="Perform Multimodal SVI Assessment")
def assess_svi(request: SVIAssessRequest, db: Session = Depends(get_db)):
    """
    Computes transparent Saathi Stress Vulnerability Index (0-100) across 10 dimensions.
    Non-diagnostic decision-support engine for authorized caseworkers.
    """
    return risk_service.perform_svi_assessment(db, request)

@router.get("/{case_id}/latest", response_model=SVIAssessResponse, summary="Get Latest SVI Assessment for Case")
def get_latest_svi(case_id: int, db: Session = Depends(get_db)):
    """
    Retrieves the most recent SVI assessment including dimensional subscores, evidence, and recommendations.
    """
    return risk_service.get_latest_svi(db, case_id)

@router.get("/{case_id}/history", response_model=List[Dict[str, Any]], summary="Get SVI Historical Trajectory")
def get_svi_history(case_id: int, db: Session = Depends(get_db)):
    """
    Returns chronological history of SVI assessments for trend and velocity visualization.
    """
    return risk_service.get_svi_history(db, case_id)

@router.get("/{case_id}/trend", response_model=Dict[str, Any], summary="Get SVI Longitudinal Trend & Alerts")
def get_svi_trend(case_id: int, db: Session = Depends(get_db)):
    """
    Returns current vs previous score delta, trend direction (IMPROVING/STABLE/WORSENING/ESCALATING), and escalation alert flag.
    """
    return risk_service.get_svi_trend(db, case_id)

@router.get("/{case_id}/explanation", response_model=Dict[str, Any], summary="Get Plain-Language SVI Explanation")
def get_svi_explanation(case_id: int, db: Session = Depends(get_db)):
    """
    Returns concise human-readable narrative explaining primary drivers of vulnerability without clinical terminology.
    """
    return risk_service.get_svi_explanation(db, case_id)

@router.post("/{assessment_id}/human-review", response_model=HumanReviewResponse, summary="Submit Caseworker Review / Override")
def submit_human_review(
    assessment_id: str,
    review_in: HumanReviewRequest,
    db: Session = Depends(get_db)
):
    """
    Records professional caseworker review, priority adjustments, and clinical/legal notes without destroying the original AI assessment.
    """
    return risk_service.submit_human_review(db, assessment_id, review_in)

@router.get("/{assessment_id}/evidence", response_model=List[SVIEvidenceItem], summary="Get Traceable Evidence Tree")
def get_assessment_evidence(assessment_id: str, db: Session = Depends(get_db)):
    """
    Returns granular evidence factors, confidence ratings, and exact verbatim quotes supporting the SVI score.
    """
    return risk_service.get_assessment_evidence(db, assessment_id)

@router.post("/simulate", response_model=SVISimulateResponse, summary="Simulate SIH Evaluation Scenarios")
def simulate_svi_scenario(request: SVISimulateRequest):
    """
    Generates deterministic synthetic demonstrations for SIH evaluators.
    Supports SCENARIO_LOW, SCENARIO_MODERATE, SCENARIO_HIGH, SCENARIO_CRITICAL,
    SCENARIO_ESCALATING, SCENARIO_IMPROVING, SCENARIO_CONTRADICTORY, and SCENARIO_LOW_CONFIDENCE.
    """
    return risk_service.simulate_scenario(request.scenario_id, request.custom_text)
