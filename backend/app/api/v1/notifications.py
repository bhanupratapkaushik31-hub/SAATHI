from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas.schemas import NotificationOut
from app.services.notification_service import notification_service

router = APIRouter(prefix="/notifications", tags=["In-App Notifications"])

@router.get("", response_model=List[NotificationOut], summary="List In-App Notifications")
def list_notifications(db: Session = Depends(get_db)):
    """Retrieves recent notifications and status flags for the active session."""
    return notification_service.get_notifications(db)

@router.post("/{notification_id}/read", response_model=NotificationOut, summary="Mark Notification as Read")
def mark_read(notification_id: int, db: Session = Depends(get_db)):
    """Marks notification as read."""
    return notification_service.mark_notification_read(db, notification_id)
