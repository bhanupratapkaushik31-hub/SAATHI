"""
SAATHI Government Integration Adapter Layer
Part 8: Government-Grade Integration Architecture

All adapters run in DEMO mode by default (returns structured synthetic data).
Production mode requires explicit configuration via environment variables.
No live government API is claimed unless explicitly configured.
"""
from app.integrations.registry import AdapterRegistry, get_adapter_registry

__all__ = ["AdapterRegistry", "get_adapter_registry"]
