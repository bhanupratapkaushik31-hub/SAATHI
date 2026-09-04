from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import Case, RiskScore, Alert, Intervention
from app.schemas import (
    CounsellorDashboardStats, AuthorityDashboardStats, DemandForecastItem, DistrictMetric
)
from app.services.forecast_engine import forecast_engine

router = APIRouter(prefix="/api/dashboard", tags=["Dashboards"])

@router.get("/counsellor", response_model=CounsellorDashboardStats)
def get_counsellor_dashboard_metrics(db: Session = Depends(get_db)):
    total_cases = db.query(Case).filter(Case.is_active == True).count()
    
    # Get latest risk category for each case
    critical_count = 0
    high_count = 0
    moderate_count = 0
    escalating_count = 0

    cases = db.query(Case).filter(Case.is_active == True).all()
    for c in cases:
        latest = db.query(RiskScore).filter(RiskScore.case_id == c.id).order_by(RiskScore.calculated_at.desc()).first()
        if latest:
            if latest.risk_category == "CRITICAL":
                critical_count += 1
            elif latest.risk_category == "HIGH":
                high_count += 1
            elif latest.risk_category == "MODERATE":
                moderate_count += 1
            
            if latest.direction == "ESCALATING":
                escalating_count += 1

    unack_alerts = db.query(Alert).filter(Alert.is_acknowledged == False).count()
    pending_interventions = db.query(Intervention).filter(Intervention.status.in_(["NEW", "ASSIGNED", "IN_PROGRESS"])).count()

    return CounsellorDashboardStats(
        active_cases=total_cases,
        critical_cases=critical_count,
        high_cases=high_count,
        moderate_cases=moderate_count,
        escalating_cases=escalating_count,
        pending_follow_ups=pending_interventions,
        unacknowledged_alerts=unack_alerts
    )

@router.get("/authority", response_model=AuthorityDashboardStats)
def get_authority_dashboard_metrics(level: str = "district", db: Session = Depends(get_db)):
    total_cases = db.query(Case).count()
    
    risk_distribution = {"LOW": 0, "MODERATE": 0, "HIGH": 0, "CRITICAL": 0}
    escalating_count = 0
    
    cases = db.query(Case).all()
    for c in cases:
        latest = db.query(RiskScore).filter(RiskScore.case_id == c.id).order_by(RiskScore.calculated_at.desc()).first()
        if latest:
            cat = latest.risk_category
            risk_distribution[cat] = risk_distribution.get(cat, 0) + 1
            if latest.direction == "ESCALATING":
                escalating_count += 1

    high_critical = risk_distribution.get("HIGH", 0) + risk_distribution.get("CRITICAL", 0)
    forecast_items = forecast_engine.generate_demand_forecast(total_cases, high_critical)

    # District comparative data
    districts = [
        DistrictMetric(district_name="Varanasi", total_cases=10, critical_count=2, high_count=3, moderate_count=3, low_count=2, escalating_count=2, mean_response_hours=3.8),
        DistrictMetric(district_name="Mirzapur", total_cases=6, critical_count=1, high_count=2, moderate_count=2, low_count=1, escalating_count=1, mean_response_hours=5.2),
        DistrictMetric(district_name="Chandauli", total_cases=4, critical_count=0, high_count=1, moderate_count=2, low_count=1, escalating_count=0, mean_response_hours=4.1),
        DistrictMetric(district_name="Jaunpur", total_cases=5, critical_count=1, high_count=1, moderate_count=2, low_count=1, escalating_count=1, mean_response_hours=6.0)
    ]

    return AuthorityDashboardStats(
        total_cases=total_cases,
        risk_distribution=risk_distribution,
        escalating_watch_count=escalating_count,
        avg_intervention_response_hours=4.2,
        support_backlog_count=db.query(Intervention).filter(Intervention.status == "NEW").count(),
        district_comparison=districts,
        demand_forecast=[DemandForecastItem(**item) for item in forecast_items]
    )
