"""
SAATHI — Part 8: Protection Services Adapter
District Protection Committee / Shelter Home Availability

DEMO mode: Returns structured synthetic shelter/protection data.
PRODUCTION mode: Requires PROTECTION_API_URL + PROTECTION_API_KEY env vars.
"""
import os
import datetime
from typing import Dict, Any, List
from app.integrations.base import GovernmentAdapter, NotConfiguredError


class ProtectionAdapter(GovernmentAdapter):
    """
    Adapter for District Protection Committee and Shelter Home availability.
    Allows counsellors and district officers to query safe shelter capacity,
    DPC meeting status, and active protection orders in the victim's district.
    """

    def __init__(self):
        self._api_url = os.getenv("PROTECTION_API_URL", "")
        self._api_key = os.getenv("PROTECTION_API_KEY", "")
        self._mode = self.PRODUCTION if (self._api_url and self._api_key) else self.DEMO

    @property
    def adapter_name(self) -> str:
        return "Protection Services Adapter"

    @property
    def adapter_mode(self) -> str:
        return self._mode

    def check_availability(self) -> Dict[str, Any]:
        return self._demo_envelope({
            "available": True,
            "service": "District Protection Committee & Shelter Registry",
            "message": (
                "Protection adapter operational in DEMO mode. "
                "Configure PROTECTION_API_URL and PROTECTION_API_KEY for production."
            ),
        })

    def fetch_case(self, external_id: str) -> Dict[str, Any]:
        """
        Retrieves available protection resources for a given district.
        external_id: district name or district code.
        """
        if self._mode == self.PRODUCTION:
            self._assert_configured()
            raise NotImplementedError("Protection production HTTP client not yet provisioned.")

        return self._demo_envelope({
            "district": external_id if external_id else "Varanasi",
            "state": "Uttar Pradesh",
            "shelters": self._mock_shelters(),
            "dpc_status": {
                "last_meeting_date": "2024-08-15",
                "next_meeting_date": "2024-09-15",
                "pending_protection_orders": 3,
                "active_protection_orders": 12,
            },
            "nodal_officer": {
                "name": "Shri Anil Kumar",
                "designation": "District SC/ST Protection Officer",
                "contact": "0542-XXXXXXX",
            },
            "quick_referral_available": True,
        })

    def push_update(self, external_id: str, payload: Dict[str, Any]) -> Dict[str, Any]:
        """
        Submits a shelter referral or protection order request for a victim.
        """
        if self._mode == self.PRODUCTION:
            self._assert_configured()
            raise NotImplementedError("Protection production HTTP client not yet provisioned.")

        return self._demo_envelope({
            "referral_status": "SUBMITTED",
            "district": external_id,
            "victim_ref": payload.get("victim_ref", "REDACTED"),
            "referral_type": payload.get("referral_type", "SHELTER"),
            "submitted_at": datetime.datetime.utcnow().isoformat() + "Z",
            "estimated_response_hours": 4,
            "case_reference": payload.get("case_id", ""),
        })

    def _mock_shelters(self) -> List[Dict[str, Any]]:
        return [
            {
                "shelter_name": "Rashtriya Mahila Kosh Shelter Home",
                "address": "Civil Lines, Varanasi",
                "capacity": 30,
                "current_occupancy": 18,
                "available_beds": 12,
                "services": ["Legal Aid", "Counselling", "Medical", "Vocational Training"],
                "contact": "0542-XXXXXXX",
                "emergency_intake": True,
            },
            {
                "shelter_name": "Vatsalya Short Stay Home",
                "address": "Sigra, Varanasi",
                "capacity": 20,
                "current_occupancy": 14,
                "available_beds": 6,
                "services": ["Counselling", "Medical", "Childcare"],
                "contact": "0542-YYYYYYY",
                "emergency_intake": False,
            },
        ]

    def _assert_configured(self):
        if not self._api_url or not self._api_key:
            raise NotConfiguredError(
                "PROTECTION_API_URL and PROTECTION_API_KEY must be set for production mode."
            )


protection_adapter = ProtectionAdapter()
