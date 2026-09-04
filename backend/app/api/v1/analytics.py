from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas.schemas import OverviewAnalyticsOut, DistrictAnalyticsOut, StateAnalyticsOut, NationalAnalyticsOut
from app.services.analytics_service import analytics_service

router = APIRouter(prefix="/analytics", tags=["Analytics & Command Center"])

@router.get("/overview", response_model=OverviewAnalyticsOut, summary="High-Level Operational Analytics")
def get_analytics_overview(db: Session = Depends(get_db)):
    """Returns high-level statistics on monitored cases, risk tiers, and SLA response times."""
    return analytics_service.get_overview(db)

@router.get("/district/{district_id}", response_model=DistrictAnalyticsOut, summary="District Operational Analytics")
def get_district_analytics(district_id: str, db: Session = Depends(get_db)):
    """Returns risk distribution, SVI trends, and resource allocation for the specified district."""
    return analytics_service.get_district_analytics(db, district_id)

@router.get("/state/{state_id}", response_model=StateAnalyticsOut, summary="State Oversight Analytics")
def get_state_analytics(state_id: str, db: Session = Depends(get_db)):
    """Returns comparative district ranking tables, mean distress metrics, and demand forecasts."""
    return analytics_service.get_state_analytics(db, state_id)

@router.get("/national", response_model=NationalAnalyticsOut, summary="Pan-India National Command Center (Zero PII)")
def get_national_analytics(db: Session = Depends(get_db)):
    """
    Returns aggregated pan-India early-warning telemetry with strictly zero personally identifiable information (PII).
    """
    return analytics_service.get_national_analytics(db)

@router.get("/omnichannel", summary="Cross-Channel Analytics & Performance Metrics")
def get_omnichannel_analytics(db: Session = Depends(get_db)):
    """
    Tracks aggregate cross-channel adoption (Web, Voice, IVRS, Chatbot, Mobile),
    completion rates, average session durations, ASR failure rate, and handoff rates.
    """
    from app.services.omnichannel_service import omnichannel_service
    return omnichannel_service.get_analytics(db)
