from typing import List, Optional
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas.schemas import AlertOut, AlertAcknowledgeInput
from app.services.notification_service import notification_service

router = APIRouter(prefix="/alerts", tags=["Priority Alerts Center"])

@router.get("", response_model=List[AlertOut], summary="List Real-Time Priority Alerts")
def list_alerts(
    case_id: Optional[int] = None,
    severity: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """Returns active priority alerts (CRITICAL_RISK, RISK_ESCALATION, MISSED_CHECK_IN, PROTECTION_CONCERN)."""
    return notification_service.get_alerts(db, case_id=case_id, severity=severity)

@router.post("/{alert_id}/acknowledge", response_model=AlertOut, summary="Acknowledge SLA Alert")
def acknowledge_alert(
    alert_id: int, ack_in: AlertAcknowledgeInput, db: Session = Depends(get_db)
):
    """Acknowledges high-priority alert and records statutory SLA officer timestamp."""
    return notification_service.acknowledge_alert(db, alert_id, ack_in)
