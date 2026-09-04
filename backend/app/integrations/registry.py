"""
SAATHI — Part 8: Adapter Registry
Single point of access for all government integration adapters.

Usage:
    from app.integrations.registry import get_adapter_registry
    registry = get_adapter_registry()
    nhaa = registry.get_adapter("nhaa")
    health = registry.health_all()
"""
from typing import Dict, Any, Optional
from app.integrations.base import GovernmentAdapter
from app.integrations.nhaa_adapter import NHAAAdapter
from app.integrations.identity_adapter import IdentityAdapter
from app.integrations.legal_adapter import LegalAdapter
from app.integrations.protection_adapter import ProtectionAdapter
from app.integrations.counselling_adapter import CounsellingAdapter


class AdapterRegistry:
    """
    Singleton registry for all government integration adapters.
    Provides centralised access, health monitoring, and mode reporting.
    """

    ADAPTER_NAMES = ["nhaa", "identity", "legal", "protection", "counselling"]

    def __init__(self):
        self._adapters: Dict[str, GovernmentAdapter] = {
            "nhaa":        NHAAAdapter(),
            "identity":    IdentityAdapter(),
            "legal":       LegalAdapter(),
            "protection":  ProtectionAdapter(),
            "counselling": CounsellingAdapter(),
        }

    def get_adapter(self, name: str) -> Optional[GovernmentAdapter]:
        """Returns the named adapter or None if not found."""
        return self._adapters.get(name.lower())

    def health_all(self) -> Dict[str, Any]:
        """
        Returns health status of every registered adapter.
        Used by GET /api/v1/integrations/health.
        """
        results = {}
        all_available = True
        for name, adapter in self._adapters.items():
            try:
                status = adapter.check_availability()
                results[name] = status
                if not status.get("available", False):
                    all_available = False
            except Exception as e:
                results[name] = {
                    "available": False,
                    "adapter_name": adapter.adapter_name,
                    "adapter_mode": adapter.adapter_mode,
                    "error": str(e),
                }
                all_available = False
        return {
            "overall_status": "OPERATIONAL" if all_available else "DEGRADED",
            "adapters": results,
            "total_adapters": len(self._adapters),
            "demo_mode_count": sum(
                1 for a in self._adapters.values() if a.adapter_mode == GovernmentAdapter.DEMO
            ),
            "production_mode_count": sum(
                1 for a in self._adapters.values() if a.adapter_mode == GovernmentAdapter.PRODUCTION
            ),
        }

    def get_modes_summary(self) -> Dict[str, str]:
        """Returns a {adapter_name: mode} summary for system-status endpoint."""
        return {name: adapter.adapter_mode for name, adapter in self._adapters.items()}


# Module-level singleton
_registry_instance: Optional[AdapterRegistry] = None


def get_adapter_registry() -> AdapterRegistry:
    """Returns the singleton AdapterRegistry instance."""
    global _registry_instance
    if _registry_instance is None:
        _registry_instance = AdapterRegistry()
    return _registry_instance
