"""
SAATHI — Part 8: Legal Status Adapter
FIR / Court Case Status — equivalent to NCRB crime records query.

DEMO mode: Returns structured mock FIR status with charge sections.
PRODUCTION mode: Requires LEGAL_API_URL + LEGAL_API_KEY env vars.
"""
import os
import datetime
from typing import Dict, Any
from app.integrations.base import GovernmentAdapter, NotConfiguredError


class LegalAdapter(GovernmentAdapter):
    """
    Adapter for FIR registration status and court case tracking.
    Equivalent to querying NCRB / state police portal for case status.
    Used to show counsellors and district officers the current legal
    standing of a victim's grievance case.
    """

    def __init__(self):
        self._api_url = os.getenv("LEGAL_API_URL", "")
        self._api_key = os.getenv("LEGAL_API_KEY", "")
        self._mode = self.PRODUCTION if (self._api_url and self._api_key) else self.DEMO

    @property
    def adapter_name(self) -> str:
        return "Legal / FIR Status Adapter"

    @property
    def adapter_mode(self) -> str:
        return self._mode

    def check_availability(self) -> Dict[str, Any]:
        return self._demo_envelope({
            "available": True,
            "service": "Legal Case & FIR Status Service",
            "message": (
                "Legal adapter operational in DEMO mode. "
                "Configure LEGAL_API_URL and LEGAL_API_KEY for production."
            ),
        })

    def fetch_case(self, external_id: str) -> Dict[str, Any]:
        """
        Retrieves FIR and court case status for a given case reference.
        external_id: SAATHI case ID or linked FIR number.
        """
        if self._mode == self.PRODUCTION:
            self._assert_configured()
            raise NotImplementedError("Legal production HTTP client not yet provisioned.")

        return self._demo_envelope({
            "case_reference": external_id,
            "fir_number": f"FIR/2024/VNS/{external_id[-4:] if len(external_id) >= 4 else '0001'}",
            "fir_registration_date": "2024-03-15",
            "police_station": "Cantt PS, Varanasi",
            "district": "Varanasi",
            "state": "Uttar Pradesh",
            "sections_charged": [
                "IPC 323 — Voluntarily Causing Hurt",
                "IPC 506 — Criminal Intimidation",
                "SC/ST (PoA) Act 1989, Section 3(1)(r) — Atrocity",
            ],
            "fir_status": "REGISTERED_UNDER_INVESTIGATION",
            "investigating_officer": "Inspector R. Sharma (Badge #UP-VNS-4521)",
            "chargesheet_filed": False,
            "chargesheet_due_date": "2024-12-15",
            "court_name": "Special SC/ST Court, Varanasi",
            "next_hearing_date": "2024-10-20",
            "legal_aid_assigned": True,
            "legal_aid_advocate": "Adv. Priya Singh, DLSA",
            "case_status_summary": (
                "Investigation in progress. Chargesheet due December 2024. "
                "Legal aid assigned from District Legal Services Authority."
            ),
        })

    def push_update(self, external_id: str, payload: Dict[str, Any]) -> Dict[str, Any]:
        """Legal records system is read-only from SAATHI's perspective."""
        return self._demo_envelope({
            "status": "READ_ONLY",
            "message": (
                "Legal records system does not accept writes from SAATHI. "
                "Case updates must be submitted through authorized police portals."
            ),
            "case_reference": external_id,
        })

    def _assert_configured(self):
        if not self._api_url or not self._api_key:
            raise NotConfiguredError(
                "LEGAL_API_URL and LEGAL_API_KEY must be set for production mode."
            )


legal_adapter = LegalAdapter()
