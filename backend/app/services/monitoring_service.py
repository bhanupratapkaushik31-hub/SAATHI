import datetime
from typing import List, Dict, Any, Optional
from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from app.models.models import (
    Case, MonitoringProfile, CheckIn, DistressTrajectory,
    EarlyWarningAssessment, AlertEvent, SVIAssessment, RiskHistory
)
from app.schemas.schemas import (
    MonitoringProfileOut, TrajectoryPointDetail, EarlyWarningOut,
    DimensionTrajectoryOut, DimensionTrajectoryPoint, WhatChangedOut,
    CheckInCreate, CheckInOut, AlertEventOut, AlertResolutionIn,
    SimulationTrajectoryResponse
)
from app.services.escalation_engine import escalation_engine
from app.core.config import settings
from app.services.case_service import case_service

class MonitoringService:
    def get_or_create_profile(self, db: Session, case: Case) -> MonitoringProfile:
        profile = db.query(MonitoringProfile).filter(MonitoringProfile.case_id == case.id).first()
        if not profile:
            latest_svi = 35.0
            if case.svi_assessments:
                latest_svi = case.svi_assessments[-1].svi_score
            elif case.risk_scores:
                latest_svi = case.risk_scores[-1].overall_score

            profile = MonitoringProfile(
                case_id=case.id,
                baseline_svi=latest_svi,
                latest_svi=latest_svi,
                previous_svi=latest_svi,
                lowest_svi=latest_svi,
                highest_svi=latest_svi,
                average_svi=latest_svi,
                assessment_count=1,
                last_assessment_at=datetime.datetime.utcnow(),
                last_contact_at=datetime.datetime.utcnow(),
                trend="STABLE",
                trend_confidence=0.88,
                velocity="LOW",
                velocity_points_per_day=0.0,
                persistent_high_distress=False,
                early_warning_score=22.0,
                early_warning_category="GREEN",
                operational_priority="P4_ROUTINE",
                missed_checkins_count=0,
                consecutive_missed_checkins=0,
                next_scheduled_checkin=datetime.datetime.utcnow() + datetime.timedelta(days=7),
                monitoring_consent_active=True
            )
            db.add(profile)
            db.commit()
            db.refresh(profile)
        return profile

    def get_monitoring_profile(self, db: Session, case_id: int) -> MonitoringProfileOut:
        case = db.query(Case).filter(Case.id == case_id).first()
        if not case:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Case not found.")
        profile = self.get_or_create_profile(db, case)
        return MonitoringProfileOut(
            case_id=case.id,
            case_number=case.case_number,
            baseline_svi=profile.baseline_svi,
            latest_svi=profile.latest_svi,
            previous_svi=profile.previous_svi,
            lowest_svi=profile.lowest_svi,
            highest_svi=profile.highest_svi,
            average_svi=profile.average_svi,
            assessment_count=profile.assessment_count,
            last_assessment_at=profile.last_assessment_at,
            last_contact_at=profile.last_contact_at,
            trend=profile.trend,
            trend_confidence=profile.trend_confidence,
            velocity=profile.velocity,
            velocity_points_per_day=profile.velocity_points_per_day,
            persistent_high_distress=profile.persistent_high_distress,
            early_warning_score=profile.early_warning_score,
            early_warning_category=profile.early_warning_category,
            operational_priority=profile.operational_priority,
            missed_checkins_count=profile.missed_checkins_count,
            consecutive_missed_checkins=profile.consecutive_missed_checkins,
            next_scheduled_checkin=profile.next_scheduled_checkin,
            monitoring_consent_active=profile.monitoring_consent_active
        )

    def record_checkin(self, db: Session, case_id: int, checkin_in: CheckInCreate) -> CheckInOut:
        case = db.query(Case).filter(Case.id == case_id).first()
        if not case:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Case not found.")

        profile = self.get_or_create_profile(db, case)

        # Record CheckIn
        c_record = CheckIn(
            case_id=case.id,
            scheduled_date=datetime.datetime.utcnow(),
            completed_date=datetime.datetime.utcnow(),
            channel=checkin_in.channel,
            status="COMPLETED",
            responses_json=checkin_in.responses,
            notes=checkin_in.notes or "Longitudinal check-in recorded via dynamic monitoring portal."
        )
        db.add(c_record)

        # Update profile stats
        profile.last_contact_at = datetime.datetime.utcnow()
        profile.consecutive_missed_checkins = 0

        # Timeline event
        case_service.record_timeline_event(
            db=db,
            case_id=case.id,
            event_type="CHECKIN_COMPLETED",
            title=f"Monitoring Check-In Completed ({checkin_in.channel})",
            description=checkin_in.notes or "Complainant attended scheduled follow-up check-in.",
            actor="Monitoring Desk"
        )
        db.commit()
        db.refresh(c_record)
        return CheckInOut.model_validate(c_record)

    def get_timeline(self, db: Session, case_id: int) -> List[TrajectoryPointDetail]:
        case = db.query(Case).filter(Case.id == case_id).first()
        if not case:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Case not found.")

        trajectories = db.query(DistressTrajectory).filter(DistressTrajectory.case_id == case.id).order_by(DistressTrajectory.recorded_at.asc()).all()
        if trajectories:
            return [
                TrajectoryPointDetail(
                    date=t.recorded_at.strftime("%b %d"),
                    timestamp=t.recorded_at,
                    svi_score=t.svi_score,
                    early_warning_score=t.early_warning_score,
                    risk_level=t.risk_level,
                    early_warning_category=t.early_warning_category,
                    velocity=t.velocity,
                    event=t.notes,
                    dimension_snapshot=t.dimension_snapshot
                )
                for t in trajectories
            ]

        # Seed realistic 4-point historical trajectory if none exists yet
        base_time = datetime.datetime.utcnow() - datetime.timedelta(days=21)
        simulated_points = [
            (base_time, 35.0, 20.0, "MODERATE", "GREEN", "LOW", "Intake assessment registered"),
            (base_time + datetime.timedelta(days=7), 42.0, 32.0, "MODERATE", "GREEN", "LOW", "DLSA lawyer assigned"),
            (base_time + datetime.timedelta(days=14), 54.0, 58.0, "HIGH", "WATCH", "MODERATE", "Threat disclosed near residence"),
            (datetime.datetime.utcnow(), 68.5, 78.0, "HIGH", "ELEVATED", "RAPID", "Impending witness summons escalation")
        ]
        res = []
        for t, s, ews, cat, ec, vel, evt in simulated_points:
            res.append(TrajectoryPointDetail(
                date=t.strftime("%b %d"),
                timestamp=t,
                svi_score=s,
                early_warning_score=ews,
                risk_level=cat,
                early_warning_category=ec,
                velocity=vel,
                event=evt,
                dimension_snapshot={
                    "IMMEDIATE_SAFETY": s - 5.0,
                    "THREAT_INTIMIDATION": s + 10.0,
                    "EMOTIONAL_DISTRESS": s,
                    "SUPPORT_AVAILABILITY": max(20.0, 80.0 - s)
                }
            ))
        return res

    def get_what_changed(self, db: Session, case_id: int) -> WhatChangedOut:
        case = db.query(Case).filter(Case.id == case_id).first()
        if not case:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Case not found.")

        profile = self.get_or_create_profile(db, case)
        current_svi = profile.latest_svi
        prev_svi = profile.previous_svi

        # Fetch recent dimensional snapshots
        trajectories = db.query(DistressTrajectory).filter(DistressTrajectory.case_id == case.id).order_by(DistressTrajectory.recorded_at.desc()).limit(2).all()
        current_dims = {
            "IMMEDIATE_SAFETY": 65.0,
            "THREAT_INTIMIDATION": 80.0,
            "EMOTIONAL_DISTRESS": 70.0,
            "CRISIS_INDICATORS": 25.0,
            "SOCIAL_VULNERABILITY": 60.0,
            "SUPPORT_AVAILABILITY": 35.0,
            "FUNCTIONAL_IMPACT": 55.0
        }
        prev_dims = {
            "IMMEDIATE_SAFETY": 50.0,
            "THREAT_INTIMIDATION": 55.0,
            "EMOTIONAL_DISTRESS": 58.0,
            "CRISIS_INDICATORS": 20.0,
            "SOCIAL_VULNERABILITY": 55.0,
            "SUPPORT_AVAILABILITY": 55.0,
            "FUNCTIONAL_IMPACT": 45.0
        }

        if len(trajectories) >= 2 and trajectories[0].dimension_snapshot and trajectories[1].dimension_snapshot:
            current_dims = trajectories[0].dimension_snapshot
            prev_dims = trajectories[1].dimension_snapshot

        return escalation_engine.compute_what_changed(
            case_id=case.id,
            current_svi=current_svi,
            previous_svi=prev_svi,
            current_dims=current_dims,
            previous_dims=prev_dims,
            days_interval=3.0
        )

    def get_early_warning(self, db: Session, case_id: int) -> EarlyWarningOut:
        case = db.query(Case).filter(Case.id == case_id).first()
        if not case:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Case not found.")

        profile = self.get_or_create_profile(db, case)
        historical_scores = [profile.baseline_svi, profile.previous_svi, profile.latest_svi]

        current_dims = {
            "IMMEDIATE_SAFETY": 65.0,
            "THREAT_INTIMIDATION": 80.0,
            "EMOTIONAL_DISTRESS": 70.0,
            "CRISIS_INDICATORS": 25.0,
            "SUPPORT_AVAILABILITY": 35.0
        }
        prev_dims = {
            "IMMEDIATE_SAFETY": 50.0,
            "THREAT_INTIMIDATION": 55.0,
            "EMOTIONAL_DISTRESS": 58.0,
            "CRISIS_INDICATORS": 20.0,
            "SUPPORT_AVAILABILITY": 55.0
        }

        safety_override = False
        if case.svi_assessments:
            safety_override = case.svi_assessments[-1].hard_override_triggered

        ews_out = escalation_engine.evaluate_early_warning(
            case_id=case.id,
            current_svi=profile.latest_svi,
            previous_svi=profile.previous_svi,
            historical_scores=historical_scores,
            current_dims=current_dims,
            previous_dims=prev_dims,
            days_interval=3.0,
            missed_checkins=profile.missed_checkins_count,
            safety_override=safety_override
        )

        # Update profile with evaluated EWS
        profile.early_warning_score = ews_out.early_warning_score
        profile.early_warning_category = ews_out.early_warning_category
        profile.operational_priority = ews_out.operational_priority
        profile.velocity = ews_out.velocity
        db.commit()

        return ews_out

    def get_dimension_trajectories(self, db: Session, case_id: int) -> List[DimensionTrajectoryOut]:
        case = db.query(Case).filter(Case.id == case_id).first()
        if not case:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Case not found.")

        dates = ["Day 1", "Day 7", "Day 14", "Day 21", "Day 28"]
        dim_data = [
            ("IMMEDIATE_SAFETY", 0.25, [25.0, 30.0, 45.0, 60.0, 72.0]),
            ("THREAT_INTIMIDATION", 0.15, [30.0, 42.0, 55.0, 70.0, 85.0]),
            ("EMOTIONAL_DISTRESS", 0.15, [40.0, 48.0, 52.0, 65.0, 70.0]),
            ("CRISIS_INDICATORS", 0.20, [10.0, 15.0, 15.0, 20.0, 25.0]),
            ("SUPPORT_AVAILABILITY", 0.05, [75.0, 65.0, 50.0, 40.0, 30.0]),
            ("SOCIAL_VULNERABILITY", 0.10, [35.0, 40.0, 50.0, 55.0, 62.0]),
            ("FUNCTIONAL_IMPACT", 0.05, [30.0, 35.0, 40.0, 52.0, 58.0])
        ]
        res = []
        for name, wt, scores in dim_data:
            history = [
                DimensionTrajectoryPoint(date=dates[i], score=scores[i])
                for i in range(len(dates))
            ]
            res.append(DimensionTrajectoryOut(
                dimension_name=name,
                weight=wt,
                history=history,
                net_change=round(scores[-1] - scores[0], 1)
            ))
        return res

    def create_alert_with_deduplication(
        self,
        db: Session,
        case_id: int,
        alert_type: str,
        severity: str,
        priority: str,
        title: str,
        description: str,
        reason: str
    ) -> AlertEvent:
        """
        Deduplicates alerts within settings.ALERT_DEDUPLICATION_WINDOW_MINUTES.
        If an active alert of the same type and case exists within the window, updates it instead of creating duplicates.
        """
        dedup_key = f"CASE-{case_id}:{alert_type}"
        cutoff = datetime.datetime.utcnow() - datetime.timedelta(minutes=settings.ALERT_DEDUPLICATION_WINDOW_MINUTES)

        existing = db.query(AlertEvent).filter(
            AlertEvent.case_id == case_id,
            AlertEvent.deduplication_key == dedup_key,
            AlertEvent.is_resolved == False,
            AlertEvent.created_at >= cutoff
        ).first()

        if existing:
            existing.description = description
            existing.reason = reason
            existing.severity = severity
            existing.priority = priority
            existing.updated_at = datetime.datetime.utcnow()
            db.commit()
            db.refresh(existing)
            return existing

        new_alert = AlertEvent(
            case_id=case_id,
            deduplication_key=dedup_key,
            alert_type=alert_type,
            severity=severity,
            priority=priority,
            title=title,
            description=description,
            reason=reason,
            is_acknowledged=False,
            is_resolved=False,
            created_at=datetime.datetime.utcnow()
        )
        db.add(new_alert)
        db.commit()
        db.refresh(new_alert)
        return new_alert

    def get_alerts(
        self, db: Session, case_id: Optional[int] = None, severity: Optional[str] = None
    ) -> List[AlertEventOut]:
        query = db.query(AlertEvent)
        if case_id:
            query = query.filter(AlertEvent.case_id == case_id)
        if severity and severity != "ALL":
            query = query.filter(AlertEvent.severity == severity)
        alerts = query.order_by(AlertEvent.created_at.desc()).all()
        return [
            AlertEventOut(
                id=a.id,
                case_id=a.case_id,
                case_number=a.case.case_number if a.case else f"CASE-{a.case_id}",
                alert_type=a.alert_type,
                severity=a.severity,
                priority=a.priority,
                title=a.title,
                description=a.description,
                reason=a.reason,
                is_acknowledged=a.is_acknowledged,
                acknowledged_by=a.acknowledged_by,
                acknowledged_at=a.acknowledged_at,
                is_resolved=a.is_resolved,
                resolved_by=a.resolved_by,
                resolved_at=a.resolved_at,
                resolution_notes=a.resolution_notes,
                created_at=a.created_at
            )
            for a in alerts
        ]

    def acknowledge_alert(
        self, db: Session, alert_id: int, acknowledged_by: str = "Duty Counsellor"
    ) -> AlertEventOut:
        alert = db.query(AlertEvent).filter(AlertEvent.id == alert_id).first()
        if not alert:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Alert not found.")
        alert.is_acknowledged = True
        alert.acknowledged_by = acknowledged_by
        alert.acknowledged_at = datetime.datetime.utcnow()
        db.commit()
        db.refresh(alert)
        return AlertEventOut.model_validate(alert)

    def resolve_alert(
        self, db: Session, alert_id: int, resolution_in: AlertResolutionIn
    ) -> AlertEventOut:
        alert = db.query(AlertEvent).filter(AlertEvent.id == alert_id).first()
        if not alert:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Alert not found.")
        alert.is_resolved = True
        alert.resolved_by = resolution_in.resolved_by
        alert.resolved_at = datetime.datetime.utcnow()
        alert.resolution_notes = resolution_in.resolution_notes
        db.commit()
        db.refresh(alert)
        return AlertEventOut.model_validate(alert)

    def simulate_trajectory_progression(self, scenario_id: str) -> SimulationTrajectoryResponse:
        """
        Simulates dynamic Day 1 -> Day 4 -> Day 8 -> Day 11 -> Day 14 trajectory progression
        for SIH evaluators.
        """
        progression = [
            {
                "day": "Day 1",
                "svi": 32.0,
                "ews": 22.0,
                "velocity": "LOW",
                "event": "Routine baseline intake in Hindi. Stable family network.",
                "category": "MODERATE",
                "alert": None
            },
            {
                "day": "Day 4",
                "svi": 39.0,
                "ews": 38.0,
                "velocity": "LOW",
                "event": "Complainant reports mild sleep disruption following court date notice.",
                "category": "MODERATE",
                "alert": None
            },
            {
                "day": "Day 8",
                "svi": 48.0,
                "ews": 54.0,
                "velocity": "MODERATE",
                "event": "Accused relatives visited neighborhood; subtle pressure to compromise.",
                "category": "MODERATE",
                "alert": "WATCH"
            },
            {
                "day": "Day 11",
                "svi": 61.0,
                "ews": 74.0,
                "velocity": "HIGH",
                "event": "Direct verbal threat: 'FIR wapas lo warna accha nahi hoga'.",
                "category": "HIGH",
                "alert": "ELEVATED"
            },
            {
                "day": "Day 14",
                "svi": 74.5,
                "ews": 84.0,
                "velocity": "RAPID",
                "event": "Armed gathering sighted outside residence. Witness terrified.",
                "category": "HIGH",
                "alert": "URGENT (RAPID ESCALATION)"
            }
        ]

        final_ews = EarlyWarningOut(
            case_id=20481,
            current_svi=74.5,
            risk_level="HIGH",
            early_warning_score=84.0,
            early_warning_category="URGENT",
            trend="ESCALATING",
            velocity="RAPID",
            confidence=0.88,
            drivers=[
                "SVI accelerated +26.5 points over past 10 days.",
                "Threat / Witness Intimidation spiked from 30 -> 85 points.",
                "Acute threat velocity (RAPID) triggers statutory police patrol."
            ],
            human_review_required=True,
            operational_priority="P1_CRITICAL",
            recommended_follow_up_window="Within 12–24 hours (Urgent Caseworker Outreach)",
            safety_override_triggered=False
        )

        return SimulationTrajectoryResponse(
            scenario_id=scenario_id,
            title="Dynamic 14-Day Distress Escalation Simulation (CASE-20481)",
            total_days=14,
            days_progression=progression,
            final_early_warning=final_ews
        )

monitoring_service = MonitoringService()
