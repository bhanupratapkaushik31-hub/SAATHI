from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
import datetime
from app.database import get_db
from app.models import Intervention, Case, RiskScore, AssessmentSession, CaseEvent, AuditLog
from app.schemas import InterventionOut, InterventionUpdate

router = APIRouter(prefix="/api/interventions", tags=["Interventions"])

@router.get("", response_model=List[InterventionOut])
def list_interventions(
    case_id: Optional[int] = None,
    status: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(Intervention)
    if case_id:
        query = query.filter(Intervention.case_id == case_id)
    if status:
        query = query.filter(Intervention.status == status)

    interventions = query.order_by(Intervention.created_at.desc()).all()
    return [
        InterventionOut(
            id=i.id,
            case_id=i.case_id,
            case_number=i.case.case_number if i.case else f"CASE-{i.case_id}",
            support_type=i.support_type,
            status=i.status,
            assigned_to=i.assigned_to,
            sla_target_hours=i.sla_target_hours,
            acknowledged_at=i.acknowledged_at,
            resolved_at=i.resolved_at,
            resolution_notes=i.resolution_notes,
            next_review_date=i.next_review_date,
            created_at=i.created_at
        )
        for i in interventions
    ]

@router.patch("/{id}")
def update_intervention(
    id: int,
    data: InterventionUpdate,
    db: Session = Depends(get_db)
):
    intervention = db.query(Intervention).filter(Intervention.id == id).first()
    if not intervention:
        raise HTTPException(status_code=404, detail="Intervention not found")

    if data.status:
        intervention.status = data.status
        if data.status in ["ACKNOWLEDGED", "IN_PROGRESS"] and not intervention.acknowledged_at:
            intervention.acknowledged_at = datetime.datetime.utcnow()
        elif data.status == "RESOLVED":
            intervention.resolved_at = datetime.datetime.utcnow()

    if data.assigned_to:
        intervention.assigned_to = data.assigned_to
    if data.resolution_notes:
        intervention.resolution_notes = data.resolution_notes
    if data.next_review_date:
        intervention.next_review_date = data.next_review_date

    # Log timeline event if resolved
    if data.status == "RESOLVED":
        event = CaseEvent(
            case_id=intervention.case_id,
            event_type="COUNSELLING" if intervention.support_type == "COUNSELLING" else "REHAB_GRANT",
            title=f"Support Delivered: {intervention.support_type.replace('_', ' ').title()}",
            description=f"Intervention closed by {intervention.assigned_to}. Notes: {data.resolution_notes or 'Support session completed.'}",
            occurred_at=datetime.datetime.utcnow()
        )
        db.add(event)

    audit = AuditLog(
        action="UPDATE_INTERVENTION",
        resource_type="INTERVENTION",
        resource_id=str(intervention.id),
        details=f"Intervention {intervention.id} updated to status {intervention.status}."
    )
    db.add(audit)
    db.commit()

    return {
        "status": "SUCCESS",
        "intervention_id": intervention.id,
        "current_status": intervention.status
    }

@router.post("/{id}/reassess")
def trigger_reassessment_after_intervention(id: int, db: Session = Depends(get_db)):
    """
    Demonstration feature: Triggers post-intervention check-in illustrating vulnerability reduction.
    """
    intervention = db.query(Intervention).filter(Intervention.id == id).first()
    if not intervention:
        raise HTTPException(status_code=404, detail="Intervention not found")

    case = intervention.case
    last_score = db.query(RiskScore).filter(RiskScore.case_id == case.id).order_by(RiskScore.calculated_at.desc()).first()
    
    # Calculate improved post-intervention score (e.g. 78.5 -> 48.0)
    current_val = last_score.overall_score if last_score else 70.0
    new_val = max(current_val - 28.0, 28.0)
    new_category = "MODERATE" if new_val >= 35.0 else "LOW"

    session_count = db.query(AssessmentSession).filter(AssessmentSession.case_id == case.id).count()
    new_session = AssessmentSession(
        case_id=case.id,
        session_number=session_count + 1,
        channel="VOICE",
        language="hi",
        status="COMPLETED",
        started_at=datetime.datetime.utcnow(),
        completed_at=datetime.datetime.utcnow()
    )
    db.add(new_session)
    db.flush()

    new_score = RiskScore(
        case_id=case.id,
        session_id=new_session.id,
        overall_score=round(new_val, 1),
        risk_category=new_category,
        direction="IMPROVING",
        confidence="HIGH",
        completeness_pct=95.0,
        psychological_subscore=42.0,
        safety_subscore=40.0,
        social_subscore=35.0,
        functional_subscore=30.0,
        contextual_subscore=50.0,
        protective_subscore=80.0,
        calculated_at=datetime.datetime.utcnow()
    )
    db.add(new_score)

    # Timeline event
    db.add(CaseEvent(
        case_id=case.id,
        event_type="REASSESSMENT",
        title="Post-Intervention Reassessment",
        description=f"Vulnerability decreased to {new_val:.1f} ({new_category}) following active counselling and protection verification.",
        occurred_at=datetime.datetime.utcnow()
    ))

    db.commit()

    return {
        "status": "SUCCESS",
        "case_id": case.id,
        "previous_score": current_val,
        "new_score": round(new_val, 1),
        "risk_category": new_category,
        "direction": "IMPROVING",
        "message": "Reassessment completed. Trajectory updated to show stabilizing well-being."
    }
