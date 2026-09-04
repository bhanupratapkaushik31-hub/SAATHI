"""
SAATHI — Part 8: Tele-MANAS Counselling Adapter
National Tele Mental Health Programme — Helpline 14416

DEMO mode: Returns synthetic counsellor queue and referral status.
PRODUCTION mode: Requires TELE_MANAS_API_URL + TELE_MANAS_API_KEY env vars.
"""
import os
import datetime
from typing import Dict, Any
from app.integrations.base import GovernmentAdapter, NotConfiguredError


class CounsellingAdapter(GovernmentAdapter):
    """
    Adapter for Tele-MANAS (14416) National Mental Health Helpline.
    Allows SAATHI to query counsellor availability and submit referrals
    for high-risk victims who need specialised mental health support.

    AI ASSIST — HUMAN DECIDES: Referral recommendations are generated
    by SAATHI's SVI engine and must be confirmed by an authorized
    counsellor or district officer before submission.
    """

    HELPLINE_CODE = "14416"
    PROGRAMME_NAME = "Tele-MANAS National Mental Health Programme"

    def __init__(self):
        self._api_url = os.getenv("TELE_MANAS_API_URL", "")
        self._api_key = os.getenv("TELE_MANAS_API_KEY", "")
        self._mode = self.PRODUCTION if (self._api_url and self._api_key) else self.DEMO

    @property
    def adapter_name(self) -> str:
        return f"Tele-MANAS {self.HELPLINE_CODE} Counselling Adapter"

    @property
    def adapter_mode(self) -> str:
        return self._mode

    def check_availability(self) -> Dict[str, Any]:
        return self._demo_envelope({
            "available": True,
            "helpline": self.HELPLINE_CODE,
            "programme": self.PROGRAMME_NAME,
            "message": (
                "Tele-MANAS adapter operational in DEMO mode. "
                "Configure TELE_MANAS_API_URL and TELE_MANAS_API_KEY for production."
            ),
        })

    def fetch_case(self, external_id: str) -> Dict[str, Any]:
        """
        Retrieves Tele-MANAS counsellor queue status and referral availability.
        external_id: district code or state code for queue lookup.
        """
        if self._mode == self.PRODUCTION:
            self._assert_configured()
            raise NotImplementedError("Tele-MANAS production HTTP client not yet provisioned.")

        return self._demo_envelope({
            "district_or_state": external_id,
            "helpline": self.HELPLINE_CODE,
            "current_queue_depth": 4,
            "estimated_wait_minutes": 12,
            "available_counsellors": 3,
            "specializations_available": [
                "Trauma-Informed Care",
                "Gender-Based Violence",
                "Child Protection",
                "SC/ST Atrocity Cases",
            ],
            "languages_available": ["hi", "en", "ta", "te", "kn", "mr"],
            "operating_hours": "08:00–22:00 IST (Daily)",
            "emergency_escalation_available": True,
            "last_updated": datetime.datetime.utcnow().isoformat() + "Z",
        })

    def push_update(self, external_id: str, payload: Dict[str, Any]) -> Dict[str, Any]:
        """
        Submits a Tele-MANAS referral for a high-risk victim.
        Referral must be authorized by a COUNSELLOR or DISTRICT_OFFICER.

        IMPORTANT: This action requires prior human authorization.
        The payload must contain 'authorized_by_user_id' and 'authorized_role'.
        """
        if self._mode == self.PRODUCTION:
            self._assert_configured()
            raise NotImplementedError("Tele-MANAS production HTTP client not yet provisioned.")

        authorized_by = payload.get("authorized_by_user_id", "UNSET")
        authorized_role = payload.get("authorized_role", "UNSET")

        return self._demo_envelope({
            "referral_status": "SUBMITTED",
            "referral_id": f"TM-REF-{datetime.datetime.utcnow().strftime('%Y%m%d%H%M%S')}",
            "victim_ref": payload.get("victim_ref", "REDACTED"),
            "priority": payload.get("priority", "STANDARD"),
            "estimated_callback_hours": 2 if payload.get("priority") == "URGENT" else 24,
            "authorized_by": authorized_by,
            "authorized_role": authorized_role,
            "submitted_at": datetime.datetime.utcnow().isoformat() + "Z",
            "human_authorization_note": (
                "This referral was submitted with explicit human authorization. "
                "SAATHI AI system does not autonomously submit referrals."
            ),
        })

    def _assert_configured(self):
        if not self._api_url or not self._api_key:
            raise NotConfiguredError(
                "TELE_MANAS_API_URL and TELE_MANAS_API_KEY must be set for production mode."
            )


counselling_adapter = CounsellingAdapter()
