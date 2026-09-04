"""
SAATHI — Part 8: Government Integration Adapter Base Classes
Follows the same ABC pattern established in provider_abstraction.py.

MODES:
  DEMO       — Returns structured synthetic data. No external calls.
  PRODUCTION — Reads environment variables for API endpoint/key.
               Raises NotConfiguredError if required vars are absent.

STATUTORY NOTE:
  No adapter will claim a live government connection unless explicitly
  configured. All demo responses are clearly marked with adapter_mode='DEMO'.
"""
from abc import ABC, abstractmethod
from typing import Dict, Any, Optional
import datetime


class NotConfiguredError(Exception):
    """Raised when a production adapter is accessed without required env vars."""
    pass


class GovernmentAdapter(ABC):
    """
    Abstract base for all government service integration adapters.
    Concrete implementations must implement fetch_case and push_update.
    """

    DEMO = "DEMO"
    PRODUCTION = "PRODUCTION"

    @property
    @abstractmethod
    def adapter_name(self) -> str:
        """Human-readable adapter name, e.g. 'NHAA 14566 Adapter'."""
        pass

    @property
    @abstractmethod
    def adapter_mode(self) -> str:
        """Returns DEMO or PRODUCTION."""
        pass

    @abstractmethod
    def check_availability(self) -> Dict[str, Any]:
        """
        Health-check for this adapter.
        Returns dict: {available, mode, adapter_name, checked_at, message}
        """
        pass

    @abstractmethod
    def fetch_case(self, external_id: str) -> Dict[str, Any]:
        """
        Pull case/record from the external government system.
        Returns structured dict; always includes adapter_mode key.
        """
        pass

    @abstractmethod
    def push_update(self, external_id: str, payload: Dict[str, Any]) -> Dict[str, Any]:
        """
        Write back an update to the external government system.
        Returns structured acknowledgment dict; always includes adapter_mode.
        """
        pass

    def _demo_envelope(self, data: Dict[str, Any]) -> Dict[str, Any]:
        """Wraps any response with standard DEMO metadata envelope."""
        return {
            **data,
            "adapter_mode": self.DEMO,
            "adapter_name": self.adapter_name,
            "note": (
                "This response is synthetic demonstration data. "
                "No live government API is connected."
            ),
            "generated_at": datetime.datetime.utcnow().isoformat() + "Z",
        }

    def _production_envelope(self, data: Dict[str, Any]) -> Dict[str, Any]:
        """Wraps any response with standard PRODUCTION metadata envelope."""
        return {
            **data,
            "adapter_mode": self.PRODUCTION,
            "adapter_name": self.adapter_name,
            "generated_at": datetime.datetime.utcnow().isoformat() + "Z",
        }
