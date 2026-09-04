from typing import List
from fastapi import APIRouter
from app.schemas.schemas import ReportGenerateInput, ReportOut
from app.services.report_service import report_service

router = APIRouter(prefix="/reports", tags=["Reports & Audit Documentation"])

@router.post("/generate", response_model=ReportOut, summary="Generate Statutory Audit Report")
def generate_report(payload: ReportGenerateInput):
    """Generates Daily, Weekly, Monthly, or District statutory audit summaries."""
    return report_service.generate_report(payload)

@router.get("", response_model=List[ReportOut], summary="List Reports")
def list_reports():
    """Lists compiled administrative and oversight reports."""
    return report_service.list_reports()

@router.get("/{report_id}/export/{export_format}", summary="Export Report as CSV or PDF")
def export_report(report_id: str, export_format: str):
    """Exports compiled report as downloadable CSV or formatted printable text."""
    return report_service.export_report(report_id, export_format)
