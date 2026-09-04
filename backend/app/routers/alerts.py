from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
import datetime
from app.database import get_db
from app.models import Alert, AuditLog
from app.schemas import AlertOut

router = APIRouter(prefix="/api/alerts", tags=["Alerts"])

@router.get("", response_model=List[AlertOut])
def list_alerts(
    is_acknowledged: Optional[bool] = None,
    priority: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(Alert)
    if is_acknowledged is not None:
        query = query.filter(Alert.is_acknowledged == is_acknowledged)
    if priority:
        query = query.filter(Alert.priority == priority)

    alerts = query.order_by(Alert.created_at.desc()).all()
    results = []
    for a in alerts:
        results.append(AlertOut(
            id=a.id,
            case_id=a.case_id,
            case_number=a.case.case_number if a.case else f"CASE-{a.case_id}",
            priority=a.priority,
            title=a.title,
            description=a.description,
            is_escalating=a.is_escalating,
            is_acknowledged=a.is_acknowledged,
            acknowledged_by=a.acknowledged_by,
            created_at=a.created_at
        ))
    return results

@router.post("/{id}/acknowledge")
def acknowledge_alert(id: int, acknowledged_by: str = "Duty Counsellor", db: Session = Depends(get_db)):
    alert = db.query(Alert).filter(Alert.id == id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")

    alert.is_acknowledged = True
    alert.acknowledged_by = acknowledged_by
    alert.acknowledged_at = datetime.datetime.utcnow()

    # Log audit
    audit = AuditLog(
        action="ACKNOWLEDGE_ALERT",
        resource_type="ALERT",
        resource_id=str(alert.id),
        details=f"Alert {alert.id} ({alert.priority}) acknowledged by {acknowledged_by}."
    )
    db.add(audit)
    db.commit()

    return {
        "status": "SUCCESS",
        "alert_id": alert.id,
        "is_acknowledged": True,
        "acknowledged_at": alert.acknowledged_at.isoformat()
    }
