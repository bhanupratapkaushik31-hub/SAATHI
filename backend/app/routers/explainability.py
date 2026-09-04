from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import Case, RiskScore, RiskExplanation
from app.schemas import ExplainabilityResponse

router = APIRouter(prefix="/api/cases", tags=["Explainability"])

@router.get("/{id}/explanation", response_model=ExplainabilityResponse)
def get_case_explanation(id: int, db: Session = Depends(get_db)):
    case = db.query(Case).filter(Case.id == id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")

    latest_score = db.query(RiskScore).filter(RiskScore.case_id == case.id).order_by(RiskScore.calculated_at.desc()).first()
    if not latest_score:
        raise HTTPException(status_code=404, detail="No assessment scores found for this case")

    rexp = db.query(RiskExplanation).filter(RiskExplanation.risk_score_id == latest_score.id).first()
    if not rexp:
        raise HTTPException(status_code=404, detail="Explanation artifact not yet generated")

    return ExplainabilityResponse(
        case_id=case.id,
        session_id=latest_score.session_id,
        risk_category=latest_score.risk_category,
        overall_score=latest_score.overall_score,
        what_changed=rexp.what_changed_json or [],
        why_now=rexp.why_now_json or [],
        what_was_heard=rexp.what_was_heard_json or [],
        what_is_unknown=rexp.what_is_unknown_json or [],
        provenance_graph=rexp.provenance_graph_json or {"nodes": [], "links": []}
    )
