import datetime
from typing import List, Optional
from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from app.models.models import Alert, Notification, Case
from app.schemas.schemas import AlertOut, AlertAcknowledgeInput, NotificationOut

class NotificationService:
    def get_alerts(
        self, db: Session, case_id: Optional[int] = None, severity: Optional[str] = None
    ) -> List[AlertOut]:
        query = db.query(Alert)
        if case_id:
            query = query.filter(Alert.case_id == case_id)
        if severity and severity != "ALL":
            query = query.filter(Alert.severity == severity)

        alerts = query.order_by(Alert.created_at.desc()).all()
        return [
            AlertOut(
                id=a.id,
                case_id=a.case_id,
                case_number=a.case.case_number if a.case else f"CASE-{a.case_id}",
                type=a.type,
                severity=a.severity,
                title=a.title,
                description=a.description,
                reason=a.reason,
                status=a.status,
                is_acknowledged=a.is_acknowledged,
                acknowledged_by=a.acknowledged_by,
                acknowledged_at=a.acknowledged_at,
                created_at=a.created_at
            )
            for a in alerts
        ]

    def acknowledge_alert(
        self, db: Session, alert_id: int, ack_in: AlertAcknowledgeInput
    ) -> AlertOut:
        alert = db.query(Alert).filter(Alert.id == alert_id).first()
        if not alert:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Alert not found.")

        alert.is_acknowledged = True
        alert.status = "ACKNOWLEDGED"
        alert.acknowledged_by = ack_in.acknowledged_by or "Duty Officer"
        alert.acknowledged_at = datetime.datetime.utcnow()
        db.commit()
        db.refresh(alert)

        return AlertOut(
            id=alert.id,
            case_id=alert.case_id,
            case_number=alert.case.case_number if alert.case else f"CASE-{alert.case_id}",
            type=alert.type,
            severity=alert.severity,
            title=alert.title,
            description=alert.description,
            reason=alert.reason,
            status=alert.status,
            is_acknowledged=alert.is_acknowledged,
            acknowledged_by=alert.acknowledged_by,
            acknowledged_at=alert.acknowledged_at,
            created_at=alert.created_at
        )

    def get_notifications(self, db: Session, user_id: Optional[int] = None) -> List[NotificationOut]:
        query = db.query(Notification)
        if user_id:
            query = query.filter(Notification.user_id == user_id)
        notifications = query.order_by(Notification.created_at.desc()).limit(20).all()
        return [NotificationOut.model_validate(n) for n in notifications]

    def mark_notification_read(self, db: Session, notif_id: int) -> NotificationOut:
        notif = db.query(Notification).filter(Notification.id == notif_id).first()
        if not notif:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notification not found.")
        notif.is_read = True
        db.commit()
        db.refresh(notif)
        return NotificationOut.model_validate(notif)

notification_service = NotificationService()
