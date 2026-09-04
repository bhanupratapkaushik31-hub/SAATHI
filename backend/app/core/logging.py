import logging
import time
import json
import uuid
from typing import Any, Dict, Optional
from starlette.middleware.base import BaseHTTPMiddleware
from fastapi import Request, Response
from app.core.config import settings

# ── Application Logger ────────────────────────────────────────────────────────
logger = logging.getLogger("saarthi.backend")
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] [%(name)s] %(message)s"
)

# ── Audit Logger ──────────────────────────────────────────────────────────────
# Separate named logger for tamper-evident audit trails.
# In production this stream should be directed to an immutable
# append-only sink (e.g. CloudWatch Logs, Loki, SIEM).
audit_logger = logging.getLogger("saarthi.audit")
audit_logger.setLevel(logging.INFO)


def log_audit_event(
    action: str,
    actor_id: Optional[int],
    actor_role: Optional[str],
    target_type: str,
    target_id: Optional[Any],
    request_id: Optional[str] = None,
    client_ip: Optional[str] = None,
    metadata: Optional[Dict[str, Any]] = None,
) -> None:
    """
    Writes a structured JSON audit record to the saarthi.audit logger.

    Parameters
    ----------
    action      : Short action code, e.g. CASE_VIEW, ASSESSMENT_EXPORT,
                  ESCALATION_TRIGGERED, DEMO_RESET, NHAA_SYNC_PUSH.
    actor_id    : ID of the user performing the action.
    actor_role  : Role of the actor (COUNSELLOR, DISTRICT_OFFICER, etc.).
    target_type : Type of the target entity, e.g. 'case', 'victim', 'alert'.
    target_id   : Primary key or reference of the target entity.
    request_id  : X-Request-ID from the HTTP request middleware.
    client_ip   : Client IP address.
    metadata    : Additional structured context (non-sensitive only).

    NEVER include: raw passwords, OTPs, raw Aadhaar numbers, or victim
    narratives in the metadata field.
    """
    entry = {
        "audit": True,
        "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "env": settings.APP_ENV,
        "request_id": request_id or "N/A",
        "action": action,
        "actor_id": actor_id,
        "actor_role": actor_role,
        "target_type": target_type,
        "target_id": str(target_id) if target_id is not None else None,
        "client_ip": client_ip or "unknown",
        "metadata": metadata or {},
    }
    audit_logger.info(json.dumps(entry))

class RequestLoggingMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next) -> Response:
        request_id = str(uuid.uuid4())[:8]
        request.state.request_id = request_id
        start_time = time.time()

        # Sanitize sensitive paths
        path = request.url.path

        try:
            response = await call_next(request)
            duration_ms = round((time.time() - start_time) * 1000, 2)

            log_entry = {
                "request_id": request_id,
                "method": request.method,
                "path": path,
                "status_code": response.status_code,
                "duration_ms": duration_ms,
                "client_ip": request.client.host if request.client else "unknown"
            }
            logger.info(json.dumps(log_entry))
            response.headers["X-Request-ID"] = request_id
            return response
        except Exception as e:
            duration_ms = round((time.time() - start_time) * 1000, 2)
            log_entry = {
                "request_id": request_id,
                "method": request.method,
                "path": path,
                "error": str(e),
                "duration_ms": duration_ms
            }
            logger.error(json.dumps(log_entry))
            raise e
