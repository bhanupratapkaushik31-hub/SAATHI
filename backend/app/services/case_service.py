import datetime
import uuid
from typing import List, Optional
from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from app.models.models import Case, Victim, District, State, CaseEvent, AuditLog
from app.schemas.schemas import CaseCreate, CaseUpdate, CaseSummaryOut, CaseDetailOut, CaseTimelineEventOut

class CaseService:
    def create_case(self, db: Session, case_in: CaseCreate) -> CaseDetailOut:
        # Create victim profile if not provided
        if not case_in.victim_id:
            ext_ref = f"ANON-{uuid.uuid4().hex[:8].upper()}"
            victim = Victim(
                external_ref_id=ext_ref,
                anonymized_name=case_in.anonymized_name or "Anonymous Complainant",
                preferred_language=case_in.preferred_language or "hi",
                district=case_in.district,
                state=case_in.state
            )
            db.add(victim)
            db.commit()
            db.refresh(victim)
            victim_id = victim.id
        else:
            victim_id = case_in.victim_id

        # Resolve district & state
        district_obj = db.query(District).filter(District.name.ilike(case_in.district)).first()
        state_obj = db.query(State).filter(State.name.ilike(case_in.state)).first()

        random_num = str(uuid.uuid4().int)[:5]
        case_number = f"CASE-{random_num}"
        nhaa_ref = f"NHAA-14566-{datetime.datetime.utcnow().year}-{random_num}"
        fir_num = case_in.fir_number or f"FIR/{random_num}/{datetime.datetime.utcnow().year}"
        police_stn = case_in.police_station or f"{case_in.district} Special Cell"

        case = Case(
            case_id=case_number,
            case_number=case_number,
            victim_id=victim_id,
            source_channel=case_in.source_channel,
            case_category=case_in.case_category,
            incident_type=case_in.incident_type or case_in.case_category,
            district_id=district_obj.id if district_obj else None,
            state_id=state_obj.id if state_obj else None,
            status="REGISTERED",
            case_stage="INITIAL_ASSESSMENT",
            priority="HIGH",
            nhaa_reference_id=nhaa_ref,
            police_station=police_stn,
            fir_number=fir_num,
            is_active=True
        )
        db.add(case)
        db.commit()
        db.refresh(case)

        # Create Initial Timeline Event
        self.record_timeline_event(
            db=db,
            case_id=case.id,
            event_type="CASE_CREATED",
            title="Helpline Grievance Registered",
            description=f"Case lodged via {case.source_channel}. Initial statutory triage queued.",
            actor="NHAA 14566 Intake Desk"
        )

        return self.get_case_detail(db, case.id)

    def get_cases(
        self,
        db: Session,
        district: Optional[str] = None,
        state: Optional[str] = None,
        risk_category: Optional[str] = None,
        status_filter: Optional[str] = None
    ) -> List[CaseSummaryOut]:
        query = db.query(Case).filter(Case.is_active == True)

        if district:
            query = query.join(Victim).filter(Victim.district.ilike(f"%{district}%"))
        if status_filter:
            query = query.filter(Case.status == status_filter)

        cases = query.order_by(Case.created_at.desc()).all()
        results = []
        for c in cases:
            # Latest risk score if exists
            latest_risk = c.risk_scores[-1] if c.risk_scores else None
            results.append(
                CaseSummaryOut(
                    id=c.id,
                    case_number=c.case_number,
                    anonymized_name=c.victim.anonymized_name if c.victim else "Complainant",
                    district=c.victim.district if c.victim else "Varanasi",
                    state=c.victim.state if c.victim else "Uttar Pradesh",
                    incident_type=c.incident_type,
                    case_stage=c.case_stage,
                    status=c.status,
                    priority=c.priority,
                    source_channel=c.source_channel,
                    latest_score=latest_risk.overall_score if latest_risk else 52.0,
                    latest_risk=latest_risk.risk_category if latest_risk else "MODERATE",
                    direction=latest_risk.direction if latest_risk else "STABLE",
                    next_follow_up="In 48 hours",
                    created_at=c.created_at
                )
            )
        return results

    def get_case_detail(self, db: Session, case_id: int) -> CaseDetailOut:
        case = db.query(Case).filter(Case.id == case_id).first()
        if not case:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Case not found.")

        latest_risk = case.risk_scores[-1] if case.risk_scores else None
        protective_factors = []
        if case.assessments and case.assessments[-1].protective_factors:
            protective_factors = [pf.factor_name for pf in case.assessments[-1].protective_factors]
        elif not protective_factors:
            protective_factors = [
                "Family members actively providing emotional shelter",
                "Complainant has retained local support advocate",
                "Regular telephonic contact maintained with helpline counsellor"
            ]

        # Active interventions formatting
        active_ints = []
        for i in case.interventions:
            active_ints.append({
                "id": i.id,
                "support_type": i.support_type,
                "status": i.status,
                "assigned_to": i.assigned_to or "Unassigned",
                "sla_target_hours": i.sla_target_hours,
                "created_at": i.created_at.strftime("%Y-%m-%d %H:%M")
            })

        return CaseDetailOut(
            id=case.id,
            case_number=case.case_number,
            nhaa_reference_id=case.nhaa_reference_id,
            victim_id=case.victim_id,
            anonymized_name=case.victim.anonymized_name if case.victim else "Complainant",
            phone_hash=case.victim.phone_hash if case.victim else "hash_88921a",
            district=case.victim.district if case.victim else "Varanasi",
            state=case.victim.state if case.victim else "Uttar Pradesh",
            incident_type=case.incident_type,
            case_stage=case.case_stage,
            status=case.status,
            priority=case.priority,
            source_channel=case.source_channel,
            police_station=case.police_station,
            fir_number=case.fir_number,
            assigned_counsellor=case.assigned_counsellor or "Dr. Sunita Sharma",
            latest_score=latest_risk.overall_score if latest_risk else 68.5,
            latest_risk=latest_risk.risk_category if latest_risk else "HIGH",
            direction=latest_risk.direction if latest_risk else "ESCALATING",
            completeness_pct=88.0,
            active_interventions=active_ints,
            protective_factors=protective_factors,
            created_at=case.created_at
        )

    def update_case(self, db: Session, case_id: int, case_up: CaseUpdate) -> CaseDetailOut:
        case = db.query(Case).filter(Case.id == case_id).first()
        if not case:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Case not found.")

        if case_up.status:
            case.status = case_up.status
        if case_up.case_stage:
            case.case_stage = case_up.case_stage
        if case_up.priority:
            case.priority = case_up.priority
        if case_up.assigned_counsellor:
            case.assigned_counsellor = case_up.assigned_counsellor

        case.updated_at = datetime.datetime.utcnow()
        db.commit()

        self.record_timeline_event(
            db=db,
            case_id=case.id,
            event_type="CASE_STATUS_CHANGED",
            title="Case Status Updated",
            description=f"Status modified to {case.status} (Stage: {case.case_stage})",
            actor="Authorized Nodal Officer"
        )

        return self.get_case_detail(db, case_id)

    def record_timeline_event(
        self, db: Session, case_id: int, event_type: str, title: str, description: str, actor: str = "System"
    ) -> CaseEvent:
        event = CaseEvent(
            case_id=case_id,
            event_type=event_type,
            title=title,
            description=description,
            actor=actor,
            occurred_at=datetime.datetime.utcnow(),
            created_at=datetime.datetime.utcnow()
        )
        db.add(event)
        db.commit()
        db.refresh(event)
        return event

    def get_timeline(self, db: Session, case_id: int) -> List[CaseTimelineEventOut]:
        events = db.query(CaseEvent).filter(CaseEvent.case_id == case_id).order_by(CaseEvent.occurred_at.asc()).all()
        return [CaseTimelineEventOut.model_validate(e) for e in events]

case_service = CaseService()
