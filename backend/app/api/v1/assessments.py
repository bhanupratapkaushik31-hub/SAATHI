from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.models import AssessmentSession
from app.schemas.schemas import AssessmentInput, AssessmentOutput
from app.services.assessment_service import assessment_service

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
                svi_score=s.risk_score.overall_score if s.risk_score else 55.0,
                risk_category=s.risk_score.risk_category if s.risk_score else "MODERATE",
                requires_human_review=s.requires_human_review,
                created_at=s.created_at
            )
        )
    return results
