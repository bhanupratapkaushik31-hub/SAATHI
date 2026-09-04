from typing import List, Dict, Any, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas.schemas import (
    MonitoringProfileOut, TrajectoryPointDetail, WhatChangedOut,
    EarlyWarningOut, DimensionTrajectoryOut, CheckInCreate, CheckInOut,
    AlertEventOut, AlertResolutionIn, SimulationTrajectoryResponse
)
from app.services.monitoring_service import monitoring_service
from app.services.synthetic_trajectory_generator import synthetic_trajectory_generator

router = APIRouter(prefix="/monitoring", tags=["Dynamic Mental Health Monitoring & EWS"])

@router.get("/alerts", response_model=List[AlertEventOut], summary="List Dynamic Priority Alerts")
def list_monitoring_alerts(
    case_id: Optional[int] = None,
    severity: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """
    Returns active monitoring alerts with deduplication (RAPID_ESCALATION, PERSISTENT_HIGH_DISTRESS, DIMENSION_ESCALATION).
    """
    return monitoring_service.get_alerts(db, case_id=case_id, severity=severity)

@router.post("/alerts/{alert_id}/acknowledge", response_model=AlertEventOut, summary="Acknowledge Alert")
def acknowledge_monitoring_alert(
    alert_id: int,
    acknowledged_by: str = Query("Duty Counsellor"),
    db: Session = Depends(get_db)
):
    """Marks alert acknowledged with officer timestamp and credentials."""
    return monitoring_service.acknowledge_alert(db, alert_id, acknowledged_by)

@router.post("/alerts/{alert_id}/resolve", response_model=AlertEventOut, summary="Resolve Alert")
def resolve_monitoring_alert(
    alert_id: int,
    resolution_in: AlertResolutionIn,
    db: Session = Depends(get_db)
):
    """Marks alert resolved with professional action justification."""
    return monitoring_service.resolve_alert(db, alert_id, resolution_in)

@router.post("/simulate-trajectory", response_model=SimulationTrajectoryResponse, summary="Simulate Dynamic 14-Day Escalation")
def simulate_dynamic_trajectory(
    scenario_id: str = Query("SCENARIO_DYNAMIC_ESCALATION")
):
    """
    Simulates Day 1 (32) -> Day 4 (39) -> Day 8 (48) -> Day 11 (61) -> Day 14 (74) progression
    demonstrating real-time WORSENING and RAPID ESCALATION alerts for SIH evaluators.
    """
    return monitoring_service.simulate_trajectory_progression(scenario_id)

@router.get("/synthetic-cases", response_model=List[Dict[str, Any]], summary="Get 100+ Synthetic Longitudinal Cases")
def get_synthetic_cases():
    """
    Returns 100+ pre-calibrated synthetic demonstration cases across 7 archetypes.
    """
    return synthetic_trajectory_generator.generate_100_synthetic_cases()

@router.get("/{case_id}", response_model=MonitoringProfileOut, summary="Get Longitudinal Case Profile")
def get_case_profile(case_id: int, db: Session = Depends(get_db)):
    """Retrieves longitudinal monitoring profile, baseline SVI, average, velocity, and priority."""
    return monitoring_service.get_monitoring_profile(db, case_id)

@router.get("/{case_id}/timeline", response_model=List[TrajectoryPointDetail], summary="Get Distress Trajectory Timeline")
def get_distress_timeline(case_id: int, db: Session = Depends(get_db)):
    """Retrieves time series of SVI, EWS, and key life events for interactive graph rendering."""
    return monitoring_service.get_timeline(db, case_id)

@router.get("/{case_id}/trend", summary="Get Trend & Velocity")
def get_case_trend(case_id: int, db: Session = Depends(get_db)):
    """Returns trend classification (IMPROVING, STABLE, WORSENING) and velocity points per day."""
    profile = monitoring_service.get_monitoring_profile(db, case_id)
    return {
        "case_id": profile.case_id,
        "case_number": profile.case_number,
        "current_svi": profile.latest_svi,
        "previous_svi": profile.previous_svi,
        "delta": round(profile.latest_svi - profile.previous_svi, 1),
        "trend": profile.trend,
        "velocity": profile.velocity,
        "velocity_points_per_day": profile.velocity_points_per_day,
        "persistent_high_distress": profile.persistent_high_distress
    }

@router.get("/{case_id}/dimensions", response_model=List[DimensionTrajectoryOut], summary="Get 10-Dimension Historical Trajectories")
def get_dimension_trajectories(case_id: int, db: Session = Depends(get_db)):
    """Returns historical time series per risk dimension to reveal why risk is shifting."""
    return monitoring_service.get_dimension_trajectories(db, case_id)

@router.get("/{case_id}/changes", response_model=WhatChangedOut, summary="Get What Changed Since Last Interaction")
def get_what_changed(case_id: int, db: Session = Depends(get_db)):
    """Synthesizes transparent delta and Top 3 Attention Items for duty caseworkers."""
    return monitoring_service.get_what_changed(db, case_id)

@router.get("/{case_id}/early-warning", response_model=EarlyWarningOut, summary="Get Early Warning Score (EWS)")
def get_early_warning(case_id: int, db: Session = Depends(get_db)):
    """Computes EWS (0-100), alert category (GREEN/WATCH/ELEVATED/URGENT), and primary drivers."""
    return monitoring_service.get_early_warning(db, case_id)

@router.post("/{case_id}/checkin", response_model=CheckInOut, summary="Submit Periodic Follow-up Check-in")
def submit_case_checkin(
    case_id: int,
    checkin: CheckInCreate,
    db: Session = Depends(get_db)
):
    """Records follow-up interaction, updates contact timestamps, and resets missed check-in flags."""
    return monitoring_service.record_checkin(db, case_id, checkin)
