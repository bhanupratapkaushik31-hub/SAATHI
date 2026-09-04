"""Backward compatibility re-export for app.config."""
from app.core.config import settings, Settings

__all__ = ["settings", "Settings"]
