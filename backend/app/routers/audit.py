from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models import AuditLog
from pydantic import BaseModel
import datetime

router = APIRouter(prefix="/api/audit", tags=["Audit Logs"])

class AuditLogOut(BaseModel):
    id: int
    user_id: int | None
    username: str
    user_role: str
    action: str
    resource_type: str | None
    resource_id: str | None
    details: str | None
    ip_address: str
    timestamp: datetime.datetime

    class Config:
        from_attributes = True

@router.get("", response_model=List[AuditLogOut])
def get_audit_logs(limit: int = 50, db: Session = Depends(get_db)):
    logs = db.query(AuditLog).order_by(AuditLog.timestamp.desc()).limit(limit).all()
    return logs
