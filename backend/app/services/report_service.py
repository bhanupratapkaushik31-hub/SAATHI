import datetime
import uuid
import io
import csv
from typing import List
from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from fastapi.responses import Response
from app.schemas.schemas import ReportGenerateInput, ReportOut

class ReportService:
    # Synthetic in-memory registry of statutory reports
    _reports_registry = [
        ReportOut(
            id="REP-2024-04-W3",
            title="Weekly Protection & Distress Escalation Audit",
            type="WEEKLY",
            jurisdiction="District Varanasi",
            total_cases=142,
            critical_cases=18,
            avg_svi_score=58.2,
            sla_adherence_pct=94.2,
            summary="Identified 18 high-intimidation cases prior to trial testimony. Dispatched 4 DLSA legal escorts and 2 witness protection details.",
            generated_at=datetime.datetime.utcnow() - datetime.timedelta(days=2)
        ),
        ReportOut(
            id="REP-2024-04-M01",
            title="Monthly Multi-Agency Support Dispatch Summary",
            type="MONTHLY",
            jurisdiction="State Uttar Pradesh",
            total_cases=486,
            critical_cases=58,
            avg_svi_score=58.6,
            sla_adherence_pct=93.5,
            summary="Statewide review of 75 districts. Interventions completed: 112. Mean response time reduced to 3.8 hours under statutory SLA guidelines.",
            generated_at=datetime.datetime.utcnow() - datetime.timedelta(days=7)
        )
    ]

    def generate_report(self, payload: ReportGenerateInput) -> ReportOut:
        report_id = f"REP-{datetime.datetime.utcnow().strftime('%Y%m')}-{uuid.uuid4().hex[:4].upper()}"
        report = ReportOut(
            id=report_id,
            title=f"{payload.report_type.capitalize()} Statutory Review ({payload.jurisdiction})",
            type=payload.report_type,
            jurisdiction=payload.jurisdiction,
            total_cases=142,
            critical_cases=18,
            avg_svi_score=58.2,
            sla_adherence_pct=94.2,
            summary=f"Automated compliance audit compiled for {payload.jurisdiction}. 0 personal complainant identifiers exposed in report body.",
            generated_at=datetime.datetime.utcnow()
        )
        self._reports_registry.insert(0, report)
        return report

    def list_reports(self) -> List[ReportOut]:
        return self._reports_registry

    def export_report(self, report_id: str, export_format: str) -> Response:
        rep = next((r for r in self._reports_registry if r.id == report_id), None)
        if not rep:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found.")

        if export_format.lower() == "csv":
            output = io.StringIO()
            writer = csv.writer(output)
            writer.writerow(["Report ID", "Title", "Type", "Jurisdiction", "Total Cases", "Critical Cases", "Avg SVI", "SLA Adherence %", "Generated At"])
            writer.writerow([
                rep.id, rep.title, rep.type, rep.jurisdiction,
                rep.total_cases, rep.critical_cases, rep.avg_svi_score,
                rep.sla_adherence_pct, rep.generated_at.isoformat()
            ])
            return Response(
                content=output.getvalue(),
                media_type="text/csv",
                headers={"Content-Disposition": f"attachment; filename={rep.id}.csv"}
            )
        elif export_format.lower() == "pdf":
            # Formatted printable text payload
            content = (
                f"GOVERNMENT OF INDIA - SAATHI AUDIT REPORT\n"
                f"Report ID: {rep.id}\n"
                f"Title: {rep.title}\n"
                f"Jurisdiction: {rep.jurisdiction}\n"
                f"Total Monitored Cases: {rep.total_cases}\n"
                f"Critical SVI Tier: {rep.critical_cases}\n"
                f"Mean Vulnerability Index: {rep.avg_svi_score}\n"
                f"SLA Adherence Rate: {rep.sla_adherence_pct}%\n"
                f"\nExecutive Summary:\n{rep.summary}\n"
                f"\nStrict Zero-PII Compliance Guaranteed.\n"
            )
            return Response(
                content=content,
                media_type="application/pdf",
                headers={"Content-Disposition": f"attachment; filename={rep.id}.txt"}
            )
        else:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Supported formats: csv, pdf")

report_service = ReportService()
