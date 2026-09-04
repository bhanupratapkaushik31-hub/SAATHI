import datetime
import uuid
from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from app.models.models import Consent, Victim, AuditLog
from app.schemas.schemas import ConsentCreate, ConsentOut

class ConsentService:
    def record_consent(self, db: Session, consent_in: ConsentCreate) -> ConsentOut:
        victim = db.query(Victim).filter(Victim.id == consent_in.victim_id).first()
        if not victim:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Victim profile not found.")
        
        cid = f"CNS-{uuid.uuid4().hex[:8].upper()}"
        consent = Consent(
            consent_id=cid,
            victim_id=consent_in.victim_id,
            case_id=consent_in.case_id,
            purpose=consent_in.purpose,
            consent_version=consent_in.consent_version,
            channel=consent_in.channel,
            language=consent_in.language,
            granted=consent_in.granted,
            status="GRANTED" if consent_in.granted else "DECLINED",
            timestamp=datetime.datetime.utcnow(),
            granted_at=datetime.datetime.utcnow()
        )
        db.add(consent)

        # Update victim overall consent flag
        if consent_in.granted:
            victim.consent_status = "GRANTED"
        db.commit()
        db.refresh(consent)

        # Audit Log
        audit = AuditLog(
            action="CONSENT_RECORDED",
            resource=f"Consent/{consent.id}",
            details=f"Consent {consent.status} for purpose {consent.purpose} by victim {victim.id}"
        )
        db.add(audit)
        db.commit()

        return ConsentOut.model_validate(consent)

    def withdraw_consent(self, db: Session, consent_id: int) -> ConsentOut:
        consent = db.query(Consent).filter(Consent.id == consent_id).first()
        if not consent:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Consent record not found.")
        
        consent.status = "WITHDRAWN"
        consent.granted = False
        consent.withdrawn_at = datetime.datetime.utcnow()
        db.commit()
        db.refresh(consent)

        audit = AuditLog(
            action="CONSENT_WITHDRAWN",
            resource=f"Consent/{consent.id}",
            details=f"Consent revoked for purpose {consent.purpose}"
        )
        db.add(audit)
        db.commit()

        return ConsentOut.model_validate(consent)

    def verify_consent(self, db: Session, victim_id: int, purpose: str) -> bool:
        # Check active granted consent
        consent = (
            db.query(Consent)
            .filter(
                Consent.victim_id == victim_id,
                Consent.purpose == purpose,
                Consent.status == "GRANTED",
                Consent.granted == True
            )
            .first()
        )
        return consent is not None

consent_service = ConsentService()
