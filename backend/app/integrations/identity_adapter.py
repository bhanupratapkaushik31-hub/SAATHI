"""
SAATHI — Part 8: Identity Verification Adapter
Aadhaar-equivalent victim identity reconciliation stub.

DEMO mode: Returns synthetic identity confirmation.
PRODUCTION mode: Requires IDENTITY_API_URL + IDENTITY_API_KEY env vars.

PRIVACY NOTE: This adapter never stores or transmits raw Aadhaar numbers.
It only accepts a hashed victim reference token for reconciliation.
"""
import os
import datetime
from typing import Dict, Any
from app.integrations.base import GovernmentAdapter, NotConfiguredError


class IdentityAdapter(GovernmentAdapter):
    """
    Identity reconciliation adapter.
    Used to confirm that a victim's SAATHI profile corresponds to
    a registered complainant in the national identity system.
    """

    def __init__(self):
        self._api_url = os.getenv("IDENTITY_API_URL", "")
        self._api_key = os.getenv("IDENTITY_API_KEY", "")
        self._mode = self.PRODUCTION if (self._api_url and self._api_key) else self.DEMO

    @property
    def adapter_name(self) -> str:
        return "Identity Reconciliation Adapter"

    @property
    def adapter_mode(self) -> str:
        return self._mode

    def check_availability(self) -> Dict[str, Any]:
        return self._demo_envelope({
            "available": True,
            "service": "Identity Reconciliation Service",
            "message": (
                "Identity adapter operational in DEMO mode. "
                "Configure IDENTITY_API_URL and IDENTITY_API_KEY for production."
            ),
        })

    def fetch_case(self, external_id: str) -> Dict[str, Any]:
        """
        Verifies victim identity against national registry.
        external_id: hashed victim reference token (never raw Aadhaar).
        """
        if self._mode == self.PRODUCTION:
            self._assert_configured()
            raise NotImplementedError("Identity production HTTP client not yet provisioned.")

        return self._demo_envelope({
            "victim_ref_token": external_id,
            "reconciliation_status": "CONFIRMED",
            "identity_tier": "REGISTERED_COMPLAINANT",
            "state_of_registration": "Uttar Pradesh",
            "district_of_registration": "Varanasi",
            "registration_authority": "District Magistrate Office",
            "date_verified": datetime.datetime.utcnow().strftime("%Y-%m-%d"),
            "data_minimization_note": (
                "Only reconciliation status returned. "
                "No raw identity data is transmitted or stored by SAATHI."
            ),
        })

    def push_update(self, external_id: str, payload: Dict[str, Any]) -> Dict[str, Any]:
        """Identity system is read-only from SAATHI's perspective."""
        return self._demo_envelope({
            "status": "READ_ONLY",
            "message": "Identity reconciliation system does not accept writes from SAATHI.",
            "victim_ref_token": external_id,
        })

    def _assert_configured(self):
        if not self._api_url or not self._api_key:
            raise NotConfiguredError(
                "IDENTITY_API_URL and IDENTITY_API_KEY must be set for production mode."
            )


identity_adapter = IdentityAdapter()
