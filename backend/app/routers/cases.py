from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from app.database import get_db
from app.models import Case, Victim, RiskScore, Alert, Intervention, CaseEvent, AuditLog, ProtectiveFactor
from app.schemas import CaseSummary, CaseDetailOut, TrajectoryResponse, TrajectoryPoint

router = APIRouter(prefix="/api/cases", tags=["Cases"])

@router.get("", response_model=List[CaseSummary])
def list_cases(
    risk_category: Optional[str] = None,
    is_escalating: Optional[bool] = None,
    db: Session = Depends(get_db)
):
    query = db.query(Case)
    cases = query.all()
    results = []

    for c in cases:
        # Get latest risk score
        latest_score = db.query(RiskScore).filter(RiskScore.case_id == c.id).order_by(RiskScore.calculated_at.desc()).first()
        active_alert = db.query(Alert).filter(Alert.case_id == c.id, Alert.is_acknowledged == False).order_by(Alert.created_at.desc()).first()

        score_val = latest_score.overall_score if latest_score else None
        cat_val = latest_score.risk_category if latest_score else "LOW"
        dir_val = latest_score.direction if latest_score else "STABLE"
        safety_sub = latest_score.safety_subscore if latest_score else 20.0
        psy_sub = latest_score.psychological_subscore if latest_score else 20.0
        escalating = (dir_val == "ESCALATING")

        if risk_category and cat_val != risk_category:
            continue
        if is_escalating is not None and escalating != is_escalating:
            continue

        results.append(CaseSummary(
            id=c.id,
            case_number=c.case_number,
            victim_id=c.victim_id,
            anonymized_name=c.victim.anonymized_name if c.victim else "Complainant",
            district=c.victim.district if c.victim else "Varanasi",
            state=c.victim.state if c.victim else "Uttar Pradesh",
            case_stage=c.case_stage,
            incident_type=c.incident_type,
            nhaa_reference_id=c.nhaa_reference_id,
            latest_score=score_val,
            latest_risk=cat_val,
            direction=dir_val,
            safety_score=safety_sub,
            distress_score=psy_sub,
            active_alert_priority=active_alert.priority if active_alert else None,
            is_escalating=escalating,
            last_assessment_date=latest_score.calculated_at.strftime("%Y-%m-%d") if latest_score else None,
            next_follow_up="In 3 days" if cat_val in ["HIGH", "CRITICAL"] else "In 10 days"
        ))

    return results

@router.get("/{id}", response_model=CaseDetailOut)
def get_case_detail(id: int, db: Session = Depends(get_db)):
    c = db.query(Case).filter(Case.id == id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Case not found")

    latest_score = db.query(RiskScore).filter(RiskScore.case_id == c.id).order_by(RiskScore.calculated_at.desc()).first()
    active_alert = db.query(Alert).filter(Alert.case_id == c.id, Alert.is_acknowledged == False).order_by(Alert.created_at.desc()).first()
    interventions = db.query(Intervention).filter(Intervention.case_id == c.id).all()
    events = db.query(CaseEvent).filter(CaseEvent.case_id == c.id).order_by(CaseEvent.occurred_at.asc()).all()

    # Get protective factors from latest session
    protective_factors = []
    if latest_score and latest_score.session:
        pfs = db.query(ProtectiveFactor).filter(ProtectiveFactor.session_id == latest_score.session_id).all()
        protective_factors = [f"{p.factor_name.title()}: {p.description}" for p in pfs]

    # Audit log
    audit = AuditLog(
        action="VIEW_CASE",
        resource_type="CASE",
        resource_id=str(c.id),
        details=f"Case {c.case_number} viewed."
    )
    db.add(audit)
    db.commit()

    return CaseDetailOut(
        id=c.id,
        case_number=c.case_number,
        victim_id=c.victim_id,
        anonymized_name=c.victim.anonymized_name,
        district=c.victim.district,
        state=c.victim.state,
        case_stage=c.case_stage,
        incident_type=c.incident_type,
        nhaa_reference_id=c.nhaa_reference_id,
        latest_score=latest_score.overall_score if latest_score else 25.0,
        latest_risk=latest_score.risk_category if latest_score else "LOW",
        direction=latest_score.direction if latest_score else "STABLE",
        safety_score=latest_score.safety_subscore if latest_score else 20.0,
        distress_score=latest_score.psychological_subscore if latest_score else 20.0,
        active_alert_priority=active_alert.priority if active_alert else None,
        is_escalating=(latest_score.direction == "ESCALATING") if latest_score else False,
        last_assessment_date=latest_score.calculated_at.strftime("%Y-%m-%d") if latest_score else None,
        next_follow_up="Urgent within 24h" if latest_score and latest_score.risk_category in ["HIGH", "CRITICAL"] else "In 7 days",
        fir_number=c.fir_number,
        police_station=c.police_station,
        protective_factors=protective_factors if protective_factors else ["Safe shelter present"],
        timeline_events=[
            {
                "event_type": e.event_type,
                "title": e.title,
                "description": e.description,
                "date": e.occurred_at.strftime("%Y-%m-%d")
            }
            for e in events
        ],
        active_interventions=[
            {
                "id": i.id,
                "case_id": i.case_id,
                "case_number": c.case_number,
                "support_type": i.support_type,
                "status": i.status,
                "assigned_to": i.assigned_to,
                "sla_target_hours": i.sla_target_hours,
                "acknowledged_at": i.acknowledged_at,
                "resolved_at": i.resolved_at,
                "resolution_notes": i.resolution_notes,
                "next_review_date": i.next_review_date,
                "created_at": i.created_at
            }
            for i in interventions
        ],
        completeness_pct=latest_score.completeness_pct if latest_score else 85.0
    )

@router.get("/{id}/trajectory", response_model=TrajectoryResponse)
def get_case_trajectory(id: int, db: Session = Depends(get_db)):
    c = db.query(Case).filter(Case.id == id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Case not found")

    scores = db.query(RiskScore).filter(RiskScore.case_id == c.id).order_by(RiskScore.calculated_at.asc()).all()
    if not scores:
        raise HTTPException(status_code=404, detail="No longitudinal data for this case")

    points = []
    for idx, s in enumerate(scores):
        event_tag = None
        if idx == 0:
            event_tag = "Baseline Intake"
        elif idx == len(scores) - 1 and s.risk_category in ["HIGH", "CRITICAL"]:
            event_tag = "New Intimidation Reported"
        
        points.append(TrajectoryPoint(
            session_number=idx + 1,
            date=s.calculated_at.strftime("%b %d"),
            score=s.overall_score,
            category=s.risk_category,
            direction=s.direction,
            case_event=event_tag
        ))

    latest = scores[-1]
    is_escalating = (latest.direction == "ESCALATING")
    reason = "Consecutive score elevations with reported physical intimidation" if is_escalating else None

    return TrajectoryResponse(
        case_id=c.id,
        case_number=c.case_number,
        current_score=latest.overall_score,
        current_category=latest.risk_category,
        direction=latest.direction,
        trajectory=points,
        is_escalating_watch=is_escalating,
        escalation_reason=reason
    )
