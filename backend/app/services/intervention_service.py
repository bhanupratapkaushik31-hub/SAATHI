import datetime
from typing import List, Optional
from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from app.models.models import Intervention, InterventionUpdate, Case, AuditLog
from app.schemas.schemas import InterventionCreate, InterventionUpdate as InterventionUpdateSchema, InterventionOut
from app.services.case_service import case_service

class InterventionService:
    def create_intervention(self, db: Session, int_in: InterventionCreate) -> InterventionOut:
        case = db.query(Case).filter(Case.id == int_in.case_id).first()
        if not case:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Case not found.")

        due_date = int_in.due_date or (datetime.datetime.utcnow() + datetime.timedelta(hours=int_in.sla_target_hours))

        intervention = Intervention(
            case_id=case.id,
            support_type=int_in.support_type,
            priority=int_in.priority,
            assigned_to=int_in.assigned_to,
            assigned_at=datetime.datetime.utcnow() if int_in.assigned_to else None,
            status="ASSIGNED" if int_in.assigned_to else "PENDING",
            sla_target_hours=int_in.sla_target_hours,
            due_date=due_date,
            reason=int_in.reason or "Automated triage recommendation triggered by vulnerability threshold.",
            created_at=datetime.datetime.utcnow()
        )
        db.add(intervention)
        db.commit()
        db.refresh(intervention)

        # Timeline Event
        case_service.record_timeline_event(
            db=db,
            case_id=case.id,
            event_type="INTERVENTION_CREATED",
            title=f"Support Dispatched: {intervention.support_type.replace('_', ' ')}",
            description=f"Assigned to {intervention.assigned_to or 'General Queue'} with {intervention.sla_target_hours}h SLA.",
            actor="Intervention Routing Engine"
        )

        return self._format_intervention(intervention)

    def get_interventions(
        self,
        db: Session,
        case_id: Optional[int] = None,
        support_type: Optional[str] = None,
        status_filter: Optional[str] = None
    ) -> List[InterventionOut]:
        query = db.query(Intervention)
        if case_id:
            query = query.filter(Intervention.case_id == case_id)
        if support_type and support_type != "ALL":
            query = query.filter(Intervention.support_type == support_type)
        if status_filter and status_filter != "ALL":
            query = query.filter(Intervention.status == status_filter)

        items = query.order_by(Intervention.created_at.desc()).all()
        return [self._format_intervention(i) for i in items]

    def get_intervention_by_id(self, db: Session, intervention_id: int) -> InterventionOut:
        item = db.query(Intervention).filter(Intervention.id == intervention_id).first()
        if not item:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Intervention not found.")
        return self._format_intervention(item)

    def update_intervention(
        self, db: Session, intervention_id: int, update_in: InterventionUpdateSchema
    ) -> InterventionOut:
        item = db.query(Intervention).filter(Intervention.id == intervention_id).first()
        if not item:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Intervention not found.")

        old_status = item.status
        if update_in.status:
            item.status = update_in.status
            if update_in.status in ["COMPLETED", "RESOLVED"]:
                item.resolved_at = datetime.datetime.utcnow()
        if update_in.assigned_to:
            item.assigned_to = update_in.assigned_to
            item.assigned_at = datetime.datetime.utcnow()
        if update_in.resolution_notes:
            item.resolution_notes = update_in.resolution_notes

        item.updated_at = datetime.datetime.utcnow()

        # Log history record
        if update_in.resolution_notes or update_in.status:
            hist = InterventionUpdate(
                intervention_id=item.id,
                author=update_in.author or "Authorized Officer",
                note=update_in.resolution_notes or f"Status shifted from {old_status} to {item.status}",
                status_change=item.status,
                timestamp=datetime.datetime.utcnow()
            )
            db.add(hist)

        db.commit()
        db.refresh(item)

        # Timeline Event
        if update_in.status in ["COMPLETED", "RESOLVED"]:
            case_service.record_timeline_event(
                db=db,
                case_id=item.case_id,
                event_type="INTERVENTION_COMPLETED",
                title=f"Support Completed: {item.support_type.replace('_', ' ')}",
                description=f"Action resolved: {item.resolution_notes or 'Closed loop verification confirmed.'}",
                actor=update_in.author or "Support Officer"
            )

        return self._format_intervention(item)

    def _format_intervention(self, item: Intervention) -> InterventionOut:
        return InterventionOut(
            id=item.id,
            case_id=item.case_id,
            case_number=item.case.case_number if item.case else f"CASE-{item.case_id}",
            support_type=item.support_type,
            status=item.status,
            priority=item.priority,
            assigned_to=item.assigned_to,
            sla_target_hours=item.sla_target_hours,
            due_date=item.due_date,
            reason=item.reason,
            acknowledged_at=item.acknowledged_at,
            resolved_at=item.resolved_at,
            resolution_notes=item.resolution_notes,
            created_at=item.created_at
        )

intervention_service = InterventionService()
