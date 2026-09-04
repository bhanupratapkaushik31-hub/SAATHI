"""
SAATHI — Part 8: NHAA 14566 Integration Adapter
National Helpline Against Atrocities — Grievance Portal

DEMO mode: Returns structured synthetic NHAA ticket data.
PRODUCTION mode: Requires NHAA_API_URL + NHAA_API_KEY env vars.

This extends the existing MockNHAAService pattern into the
full GovernmentAdapter ABC for unified API access.
"""
import os
import datetime
from typing import Dict, Any
from app.integrations.base import GovernmentAdapter, NotConfiguredError


class NHAAAdapter(GovernmentAdapter):
    """
    Adapter for National Helpline Against Atrocities (NHAA - 14566).
    Provides bi-directional synchronisation between the national grievance
    portal and SAATHI's continuous victim well-being intelligence.
    """

    HELPLINE_CODE = "14566"
    PORTAL_NAME = "National Helpline Against Atrocities (NHAA) Portal"

    def __init__(self):
        self._api_url = os.getenv("NHAA_API_URL", "")
        self._api_key = os.getenv("NHAA_API_KEY", "")
        self._mode = self.PRODUCTION if (self._api_url and self._api_key) else self.DEMO

    @property
    def adapter_name(self) -> str:
        return f"NHAA {self.HELPLINE_CODE} Adapter"

    @property
    def adapter_mode(self) -> str:
        return self._mode

    def check_availability(self) -> Dict[str, Any]:
        return self._demo_envelope({
            "available": True,
            "helpline": self.HELPLINE_CODE,
            "portal": self.PORTAL_NAME,
            "message": (
                "NHAA adapter operational in DEMO mode. "
                "Configure NHAA_API_URL and NHAA_API_KEY for production."
            ),
        }) if self._mode == self.DEMO else self._production_envelope({
            "available": True,
            "helpline": self.HELPLINE_CODE,
            "portal": self.PORTAL_NAME,
            "message": "NHAA adapter configured for production sync.",
        })

    def fetch_case(self, external_id: str) -> Dict[str, Any]:
        """
        Retrieves case metadata from NHAA portal.
        DEMO: Returns rich synthetic ticket matching NHAA data schema.
        """
        if self._mode == self.PRODUCTION:
            self._assert_configured()
            # Production: would call self._api_url with self._api_key
            raise NotImplementedError("NHAA production HTTP client not yet provisioned.")

        # ── DEMO synthetic response ──
        return self._demo_envelope({
            "nhaa_ticket_id": external_id,
            "caller_name_redacted": "Complainant **-****",
            "caller_category": "Victim / Complainant",
            "helpline": self.HELPLINE_CODE,
            "registration_date": "2024-03-15T10:30:00Z",
            "section_act": "PoA Act 1989 / IPC 506 (Criminal Intimidation)",
            "district": "Varanasi",
            "state": "Uttar Pradesh",
            "police_station": "Cantt PS",
            "fir_status": "Registered — Under Investigation",
            "investigation_officer": "Inspector R. Sharma",
            "next_hearing_date": "2024-10-20",
            "legal_aid_assigned": True,
            "protection_order_status": "PENDING",
            "saathi_sync_status": "MONITORING_ACTIVE",
            "last_nhaa_contact": "2024-09-01T09:00:00Z",
        })

    def push_update(self, external_id: str, payload: Dict[str, Any]) -> Dict[str, Any]:
        """
        Pushes SAATHI well-being assessment summary back to NHAA case ledger.
        DEMO: Returns a synthetic acknowledgment.
        """
        if self._mode == self.PRODUCTION:
            self._assert_configured()
            raise NotImplementedError("NHAA production HTTP client not yet provisioned.")

        svi_score = payload.get("svi_score", 0.0)
        risk_category = payload.get("risk_category", "UNKNOWN")
        recommendation = payload.get("recommendation", "Review pending")

        return self._demo_envelope({
            "sync_status": "SUCCESS",
            "nhaa_ticket_id": external_id,
            "ledger_entry": (
                f"[SAATHI INTELLIGENCE FEED]: Well-being SVI evaluated at "
                f"{svi_score:.1f} ({risk_category}). "
                f"Recommended human action: {recommendation}. "
                f"Logged for District Nodal Officer review."
            ),
            "acknowledged_at": datetime.datetime.utcnow().isoformat() + "Z",
        })

    def _assert_configured(self):
        if not self._api_url or not self._api_key:
            raise NotConfiguredError(
                "NHAA_API_URL and NHAA_API_KEY must be set for production mode."
            )


nhaa_adapter = NHAAAdapter()
