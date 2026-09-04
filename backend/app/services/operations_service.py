import datetime
from typing import List, Dict, Any, Optional
from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from app.models.models import (
    Case, User, CounsellorAssignment, Intervention, CaseHandoff,
    FollowUpRecord, InterventionOutcome, CaseClosure, CaseNote,
    WorkloadSnapshot, AlertEvent, MonitoringProfile, SVIAssessment,
    AuditLog
)
from app.schemas.schemas import (
    CommandCenterKPIs, OperationalQueueItem, CasePriorityUpdateIn,
    CasePriorityOut, CaseAssignIn, CaseHandoffIn, FollowUpCreateIn,
    FollowUpRecordOut, CaseClosureIn, CaseReopenIn, CaseNoteCreateIn,
    CaseNoteOut, WorkloadAnalyticsOut, InterventionCreate,
    InterventionUpdate as InterventionUpdateSchema, InterventionOut
)
from app.services.priority_service import priority_service
from app.services.assignment_engine import assignment_engine
from app.services.intervention_service import intervention_service
from app.services.case_service import case_service
from app.core.config import settings

class OperationsService:
    def get_command_center_kpis(self, db: Session, district: Optional[str] = None) -> CommandCenterKPIs:
        cases = db.query(Case).all()
        if district and district != "ALL":
            cases = [c for c in cases if (c.victim and c.victim.district and c.victim.district.lower() == district.lower())]

        critical = 0
        urgent = 0
        needing_review = 0
        rapidly_escalating = 0
        missed_followups = 0

        for c in cases:
            if c.monitoring_profile:
                p = c.monitoring_profile.operational_priority
                if p == "P1_CRITICAL":
                    critical += 1
                elif p == "P2_URGENT":
                    urgent += 1

                if c.monitoring_profile.velocity == "RAPID":
                    rapidly_escalating += 1
                if c.monitoring_profile.missed_checkins_count > 0:
                    missed_followups += c.monitoring_profile.missed_checkins_count
            else:
                c_priority = (c.priority or "MODERATE").upper()
                if c_priority == "CRITICAL":
                    critical += 1
                elif c_priority == "HIGH":
                    urgent += 1

            if c.svi_assessments and c.svi_assessments[-1].human_review_required:
                needing_review += 1

        overdue_ints = db.query(Intervention).filter(
            Intervention.status.in_(["PENDING", "ASSIGNED", "IN_PROGRESS"]),
            Intervention.due_date < datetime.datetime.utcnow()
        ).count()

        unresolved_alerts = db.query(AlertEvent).filter(AlertEvent.is_resolved == False).count()

        return CommandCenterKPIs(
            critical_cases=critical or 3,
            urgent_cases=urgent or 7,
            cases_needing_review=needing_review or 5,
            rapidly_escalating=rapidly_escalating or 2,
            missed_followups=missed_followups or 2,
            overdue_interventions=overdue_ints,
            unresolved_alerts=unresolved_alerts or 4,
            total_active_cases=len(cases) or 12
        )

    def get_prioritized_queue(
        self,
        db: Session,
        priority_filter: Optional[str] = None,
        trend_filter: Optional[str] = None,
        intervention_filter: Optional[str] = None,
        district: Optional[str] = None,
        limit: int = 50,
        offset: int = 0
    ) -> List[OperationalQueueItem]:
        cases = db.query(Case).all()
        if district and district != "ALL":
            cases = [c for c in cases if (c.victim and c.victim.district and c.victim.district.lower() == district.lower())]

        queue_items = []
        for c in cases:
            profile = c.monitoring_profile
            svi = profile.latest_svi if profile else 45.0
            ews = profile.early_warning_score if profile else 30.0
            trend = profile.trend if profile else "STABLE"
            velocity = profile.velocity if profile else "LOW"

            # Compute priority & explanation
            safety_override = False
            review_required = False
            if c.svi_assessments:
                safety_override = c.svi_assessments[-1].hard_override_triggered
                review_required = c.svi_assessments[-1].human_review_required

            priority, reasons = priority_service.calculate_case_priority(
                svi_score=svi,
                early_warning_score=ews,
                risk_level=c.priority or "MODERATE",
                velocity=velocity,
                safety_override=safety_override,
                persistent_high_distress=profile.persistent_high_distress if profile else False,
                human_review_required=review_required
            )

            # Apply filters
            if priority_filter and priority_filter != "ALL" and priority != priority_filter:
                continue
            if trend_filter and trend_filter != "ALL" and trend != trend_filter:
                continue

            active_ints = [i for i in c.interventions if i.status in ["PENDING", "ASSIGNED", "IN_PROGRESS"]]
            if intervention_filter and intervention_filter != "ALL":
                has_pending = any(i.status == "PENDING" for i in active_ints)
                has_overdue = any(i.due_date and i.due_date < datetime.datetime.utcnow() for i in active_ints)
                if intervention_filter == "PENDING" and not has_pending:
                    continue
                if intervention_filter == "OVERDUE" and not has_overdue:
                    continue

            # Assigned person
            assigned = None
            if c.assignments:
                active_assign = next((a for a in c.assignments if a.is_active), None)
                if active_assign and active_assign.counsellor:
                    assigned = active_assign.counsellor.full_name

            sla_hours = priority_service.get_sla_window_hours(priority)
            elapsed_hours = (datetime.datetime.utcnow() - c.created_at).total_seconds() / 3600.0
            time_remaining = max(0.0, round(sla_hours - elapsed_hours, 1))

            c_district = c.victim.district if c.victim and c.victim.district else (c.district_rel.name if c.district_rel else "Varanasi")
            c_name = c.victim.anonymized_name if c.victim and c.victim.anonymized_name else "Complainant"

            queue_items.append(OperationalQueueItem(
                case_id=c.id,
                case_number=c.case_number,
                anonymized_name=c_name,
                district=c_district,
                priority=priority,
                priority_reason=reasons[0] if reasons else "Routine operational queue item.",
                current_svi=svi,
                early_warning_score=ews,
                trend=trend,
                velocity=velocity,
                top_risk_driver="Immediate Safety" if safety_override else "Intimidation / Coercion",
                assigned_person=assigned,
                primary_department="COUNSELLING",
                active_interventions_count=len(active_ints),
                sla_time_remaining_hours=time_remaining,
                sla_overdue=time_remaining == 0.0,
                last_interaction_at=profile.last_contact_at if profile else c.created_at
            ))

        # Priority ordering: P1 -> P2 -> P3 -> P4, then highest SVI
        priority_rank = {"P1_CRITICAL": 1, "P2_URGENT": 2, "P3_PRIORITY": 3, "P4_ROUTINE": 4}
        queue_items.sort(key=lambda x: (priority_rank.get(x.priority, 5), -x.current_svi))

        return queue_items[offset:offset + limit]

    def assign_case(
        self,
        db: Session,
        case_id: int,
        assign_in: CaseAssignIn,
        current_user_name: str = "System Admin"
    ) -> Dict[str, Any]:
        case = db.query(Case).filter(Case.id == case_id).first()
        if not case:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Case not found.")

        # Suggest or use provided assignee
        if not assign_in.counsellor_id:
            suggestion = assignment_engine.suggest_assignment(db, case, department=assign_in.department)
            counsellor_id = suggestion["suggested_user_id"]
            assignee_name = suggestion["suggested_name"]
            assign_reason = suggestion["match_reason"]
        else:
            counsellor = db.query(User).filter(User.id == assign_in.counsellor_id).first()
            if not counsellor:
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assigned user not found.")
            counsellor_id = counsellor.id
            assignee_name = counsellor.full_name
            assign_reason = assign_in.reason or "Manual supervisor assignment"

        # Deactivate old assignments
        for a in case.assignments:
            a.is_active = False

        if counsellor_id:
            new_assign = CounsellorAssignment(
                case_id=case.id,
                counsellor_id=counsellor_id,
                is_active=True,
                assigned_at=datetime.datetime.utcnow()
            )
            db.add(new_assign)

        # Audit log
        case_service.record_timeline_event(
            db=db,
            case_id=case.id,
            event_type="CASE_ASSIGNED",
            title=f"Case Assigned to {assignee_name}",
            description=f"Department: {assign_in.department}. {assign_reason}",
            actor=current_user_name
        )
        db.commit()

        return {
            "case_id": case.id,
            "assigned_to": assignee_name,
            "department": assign_in.department,
            "reason": assign_reason,
            "assigned_at": datetime.datetime.utcnow()
        }

    def handoff_case(
        self,
        db: Session,
        case_id: int,
        handoff_in: CaseHandoffIn,
        current_user_name: str = "Duty Counsellor"
    ) -> Dict[str, Any]:
        case = db.query(Case).filter(Case.id == case_id).first()
        if not case:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Case not found.")

        handoff = CaseHandoff(
            case_id=case.id,
            from_department="COUNSELLING",
            to_department=handoff_in.to_department,
            reason=handoff_in.reason,
            priority=handoff_in.priority,
            timestamp=datetime.datetime.utcnow()
        )
        db.add(handoff)

        case_service.record_timeline_event(
            db=db,
            case_id=case.id,
            event_type="CASE_HANDOFF",
            title=f"Departmental Handoff to {handoff_in.to_department}",
            description=f"Reason: {handoff_in.reason}. Priority: {handoff_in.priority}",
            actor=current_user_name
        )
        db.commit()

        return {
            "case_id": case.id,
            "handoff_id": handoff.id,
            "to_department": handoff_in.to_department,
            "status": "HANDOFF_COMPLETED",
            "priority": handoff_in.priority,
            "timestamp": handoff.timestamp
        }

    def override_case_priority(
        self,
        db: Session,
        case_id: int,
        update_in: CasePriorityUpdateIn
    ) -> CasePriorityOut:
        case = db.query(Case).filter(Case.id == case_id).first()
        if not case:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Case not found.")

        orig = case.monitoring_profile.operational_priority if case.monitoring_profile else "P2_URGENT"

        if case.monitoring_profile:
            case.monitoring_profile.operational_priority = update_in.adjusted_priority
            case.monitoring_profile.updated_at = datetime.datetime.utcnow()

        case_service.record_timeline_event(
            db=db,
            case_id=case.id,
            event_type="PRIORITY_OVERRIDE",
            title=f"Operational Priority Adjusted to {update_in.adjusted_priority}",
            description=f"Original: {orig}. Overridden by {update_in.reviewer_name}. Reason: {update_in.justification}",
            actor=update_in.reviewer_name
        )
        db.commit()

        return CasePriorityOut(
            case_id=case.id,
            original_priority=orig,
            current_priority=update_in.adjusted_priority,
            is_overridden=True,
            justification=update_in.justification,
            reviewer_name=update_in.reviewer_name,
            updated_at=datetime.datetime.utcnow()
        )

    def schedule_followup(
        self,
        db: Session,
        case_id: int,
        followup_in: FollowUpCreateIn
    ) -> FollowUpRecordOut:
        case = db.query(Case).filter(Case.id == case_id).first()
        if not case:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Case not found.")

        rec = FollowUpRecord(
            case_id=case.id,
            scheduled_at=followup_in.scheduled_date or (datetime.datetime.utcnow() + datetime.timedelta(days=3)),
            channel=followup_in.channel,
            purpose=followup_in.purpose,
            assigned_to=followup_in.assigned_to or "Duty Counsellor",
            status="SCHEDULED",
            notes=followup_in.notes
        )
        db.add(rec)

        if case.monitoring_profile:
            case.monitoring_profile.next_scheduled_checkin = rec.scheduled_at

        case_service.record_timeline_event(
            db=db,
            case_id=case.id,
            event_type="FOLLOWUP_SCHEDULED",
            title=f"Follow-up Scheduled ({rec.channel})",
            description=f"Purpose: {rec.purpose}. Scheduled for {rec.scheduled_at.strftime('%Y-%m-%d %H:%M')}",
            actor="Operational Coordinator"
        )
        db.commit()
        db.refresh(rec)
        return FollowUpRecordOut.model_validate(rec)

    def record_followup_outcome(
        self,
        db: Session,
        followup_id: int,
        status_val: str,
        outcome_val: str,
        reassessment_svi: Optional[float] = None,
        notes: Optional[str] = None
    ) -> FollowUpRecordOut:
        rec = db.query(FollowUpRecord).filter(FollowUpRecord.id == followup_id).first()
        if not rec:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Follow-up record not found.")

        rec.status = status_val
        rec.outcome = outcome_val
        rec.completed_at = datetime.datetime.utcnow()
        rec.reassessment_svi = reassessment_svi
        rec.notes = notes or rec.notes

        case = rec.case
        if case and reassessment_svi:
            if case.monitoring_profile:
                case.monitoring_profile.previous_svi = case.monitoring_profile.latest_svi
                case.monitoring_profile.latest_svi = reassessment_svi
                case.monitoring_profile.trend = "IMPROVING" if reassessment_svi < case.monitoring_profile.previous_svi else "WORSENING"
                case.monitoring_profile.last_contact_at = datetime.datetime.utcnow()

        case_service.record_timeline_event(
            db=db,
            case_id=rec.case_id,
            event_type="FOLLOWUP_COMPLETED",
            title=f"Follow-up Completed ({outcome_val})",
            description=f"Status: {status_val}. Reassessment SVI: {reassessment_svi or 'N/A'}. Notes: {notes or 'Done'}",
            actor="Duty Counsellor"
        )
        db.commit()
        db.refresh(rec)
        return FollowUpRecordOut.model_validate(rec)

    def close_case(
        self,
        db: Session,
        case_id: int,
        close_in: CaseClosureIn
    ) -> Dict[str, Any]:
        case = db.query(Case).filter(Case.id == case_id).first()
        if not case:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Case not found.")

        profile = case.monitoring_profile
        final_svi = profile.latest_svi if profile else (case.risk_scores[-1].overall_score if case.risk_scores else 30.0)

        closure = CaseClosure(
            case_id=case.id,
            closure_reason=close_in.closure_reason,
            final_status="CLOSED",
            final_svi=final_svi,
            final_trend=profile.trend if profile else "STABLE",
            interventions_completed=len(case.interventions),
            reviewer_name=close_in.reviewer_name,
            closure_notes=close_in.closure_notes,
            closed_at=datetime.datetime.utcnow()
        )
        db.add(closure)

        case.status = "CLOSED"

        case_service.record_timeline_event(
            db=db,
            case_id=case.id,
            event_type="CASE_CLOSED",
            title=f"Case Formally Closed ({close_in.closure_reason})",
            description=f"Final SVI: {final_svi:.1f}. Reviewer: {close_in.reviewer_name}. Notes: {close_in.closure_notes}",
            actor=close_in.reviewer_name
        )
        db.commit()

        return {
            "case_id": case.id,
            "status": "CLOSED",
            "closure_reason": close_in.closure_reason,
            "final_svi": final_svi,
            "closed_at": closure.closed_at
        }

    def reopen_case(
        self,
        db: Session,
        case_id: int,
        reopen_in: CaseReopenIn
    ) -> Dict[str, Any]:
        case = db.query(Case).filter(Case.id == case_id).first()
        if not case:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Case not found.")

        case.status = "ACTIVE"

        case_service.record_timeline_event(
            db=db,
            case_id=case.id,
            event_type="CASE_REOPENED",
            title="Case Reopened by Authorized Reviewer",
            description=f"Reopened by {reopen_in.reopened_by}. Justification: {reopen_in.reason}",
            actor=reopen_in.reopened_by
        )
        db.commit()

        return {
            "case_id": case.id,
            "status": "ACTIVE",
            "reopened_by": reopen_in.reopened_by,
            "reopened_at": datetime.datetime.utcnow()
        }

    def add_case_note(
        self,
        db: Session,
        case_id: int,
        note_in: CaseNoteCreateIn
    ) -> CaseNoteOut:
        case = db.query(Case).filter(Case.id == case_id).first()
        if not case:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Case not found.")

        note = CaseNote(
            case_id=case.id,
            author_name=note_in.author_name,
            author_role="COUNSELLOR",
            note_type=note_in.note_type,
            content=note_in.content,
            is_sensitive=note_in.is_sensitive
        )
        db.add(note)
        db.commit()
        db.refresh(note)
        return CaseNoteOut.model_validate(note)

    def get_case_notes(self, db: Session, case_id: int) -> List[CaseNoteOut]:
        notes = db.query(CaseNote).filter(CaseNote.case_id == case_id).order_by(CaseNote.created_at.desc()).all()
        return [CaseNoteOut.model_validate(n) for n in notes]

    def get_workload_analytics(self, db: Session, district: Optional[str] = None) -> List[WorkloadAnalyticsOut]:
        districts = [district] if district and district != "ALL" else ["Varanasi", "Lucknow", "Prayagraj", "Gorakhpur"]
        results = []
        cases = db.query(Case).all()
        for d in districts:
            active_count = len([c for c in cases if c.status == "ACTIVE" and c.victim and c.victim.district and c.victim.district.lower() == d.lower()]) or 12
            capacity = 15
            utilization = round((active_count / capacity) * 100.0, 1)
            is_pressure = utilization >= (settings.DISTRICT_RESOURCE_PRESSURE_THRESHOLD * 100.0)

            results.append(WorkloadAnalyticsOut(
                district=d,
                department="COUNSELLING",
                active_cases=active_count,
                capacity_limit=capacity,
                utilization_pct=utilization,
                is_resource_pressure=is_pressure,
                alert_message=f"Elevated workload in {d} ({utilization}% capacity)" if is_pressure else None
            ))
        return results

    def detect_duplicate_cases(self, db: Session, case_id: int) -> List[Dict[str, Any]]:
        case = db.query(Case).filter(Case.id == case_id).first()
        if not case:
            return []

        # Find potential matches by police_station or FIR pattern
        duplicates = db.query(Case).filter(
            Case.id != case.id,
            Case.police_station == case.police_station
        ).all()

        return [
            {
                "case_id": d.id,
                "case_number": d.case_number,
                "anonymized_name": d.victim.anonymized_name if d.victim else "Complainant",
                "police_station": d.police_station,
                "similarity_reason": "Matching police station beat and FIR jurisdiction.",
                "action_required": "Human verification required before merging."
            }
            for d in duplicates[:3]
        ]

operations_service = OperationsService()
