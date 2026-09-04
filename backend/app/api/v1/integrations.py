"""
SAATHI — Part 8: Government Integration API Router
Provides REST access to all government service adapters.

All endpoints:
  - Require JWT authentication
  - Return adapter_mode: DEMO | PRODUCTION in every response
  - Write a structured audit log entry for every access

Routes:
  GET  /api/v1/integrations/health
  GET  /api/v1/integrations/nhaa/{ticket_id}
  POST /api/v1/integrations/nhaa/{ticket_id}/sync
  GET  /api/v1/integrations/legal/{case_id}
  GET  /api/v1/integrations/protection/shelters
  GET  /api/v1/integrations/counselling/queue
  GET  /api/v1/integrations/identity/{victim_ref}
"""
from typing import Optional, Dict, Any
from fastapi import APIRouter, Depends, Request, HTTPException, status
from pydantic import BaseModel, Field
from app.core.security import (
    get_current_user,
    require_roles,
    require_min_role,
    ROLE_COUNSELLOR,
    ROLE_DISTRICT_OFFICER,
    ROLE_ADMIN,
    ROLE_NATIONAL_ADMIN,
)
from app.core.logging import log_audit_event
from app.integrations.registry import get_adapter_registry

router = APIRouter(prefix="/integrations", tags=["Government Integrations (Part 8)"])


# ─────────────────────────────────────────────────────────────────────────────
# Request / Response models
# ─────────────────────────────────────────────────────────────────────────────

class NHAASyncRequest(BaseModel):
    svi_score: float = Field(..., ge=0.0, le=100.0, description="Current SVI score (0–100)")
    risk_category: str = Field(..., description="Risk category: LOW / MODERATE / HIGH / CRITICAL")
    recommendation: str = Field(..., max_length=500, description="Human-authorized recommendation text")

class ProtectionReferralRequest(BaseModel):
    victim_ref: str = Field(..., max_length=64, description="Anonymized victim reference token")
    case_id: str = Field(..., max_length=64, description="SAATHI case ID")
    referral_type: str = Field(default="SHELTER", description="SHELTER | DPC_REFERRAL | PROTECTION_ORDER")
    priority: str = Field(default="STANDARD", description="STANDARD | URGENT")

class CounsellingReferralRequest(BaseModel):
    victim_ref: str = Field(..., max_length=64, description="Anonymized victim reference token")
    case_id: str = Field(..., max_length=64, description="SAATHI case ID")
    priority: str = Field(default="STANDARD", description="STANDARD | URGENT")
    authorized_by_user_id: int = Field(..., description="User ID of the authorizing officer")
    authorized_role: str = Field(..., description="Role of the authorizing officer")


# ─────────────────────────────────────────────────────────────────────────────
# Helpers
# ─────────────────────────────────────────────────────────────────────────────

def _request_id(request: Request) -> str:
    return getattr(request.state, "request_id", "N/A")

def _client_ip(request: Request) -> str:
    return request.client.host if request.client else "unknown"


# ─────────────────────────────────────────────────────────────────────────────
# Endpoints
# ─────────────────────────────────────────────────────────────────────────────

@router.get(
    "/health",
    summary="Integration Adapter Health Check",
    description="Returns health and mode status of all government integration adapters.",
)
def integration_health(
    request: Request,
    current_user=Depends(get_current_user),
):
    """
    Public-ish health check (requires login but no specific role).
    Returns DEMO/PRODUCTION mode for every adapter.
    """
    registry = get_adapter_registry()
    health = registry.health_all()
    log_audit_event(
        action="INTEGRATION_HEALTH_CHECK",
        actor_id=current_user.id,
        actor_role=getattr(current_user, "role", None),
        target_type="integrations",
        target_id="all",
        request_id=_request_id(request),
        client_ip=_client_ip(request),
    )
    return health


@router.get(
    "/nhaa/{ticket_id}",
    summary="Fetch NHAA 14566 Case",
    description="Retrieves case metadata from the National Helpline Against Atrocities portal.",
)
def nhaa_fetch(
    ticket_id: str,
    request: Request,
    current_user=Depends(require_min_role(ROLE_COUNSELLOR)),
):
    registry = get_adapter_registry()
    adapter = registry.get_adapter("nhaa")
    result = adapter.fetch_case(ticket_id)
    log_audit_event(
        action="NHAA_CASE_FETCH",
        actor_id=current_user.id,
        actor_role=getattr(current_user, "role", None),
        target_type="nhaa_ticket",
        target_id=ticket_id,
        request_id=_request_id(request),
        client_ip=_client_ip(request),
    )
    return result


@router.post(
    "/nhaa/{ticket_id}/sync",
    summary="Sync SAATHI Assessment to NHAA",
    description=(
        "Pushes the latest SVI score and risk recommendation back to the "
        "NHAA 14566 case ledger. Requires DISTRICT_OFFICER or above."
    ),
)
def nhaa_sync(
    ticket_id: str,
    payload: NHAASyncRequest,
    request: Request,
    current_user=Depends(require_min_role(ROLE_DISTRICT_OFFICER)),
):
    registry = get_adapter_registry()
    adapter = registry.get_adapter("nhaa")
    result = adapter.push_update(ticket_id, payload.model_dump())
    log_audit_event(
        action="NHAA_SYNC_PUSH",
        actor_id=current_user.id,
        actor_role=getattr(current_user, "role", None),
        target_type="nhaa_ticket",
        target_id=ticket_id,
        request_id=_request_id(request),
        client_ip=_client_ip(request),
        metadata={
            "svi_score": payload.svi_score,
            "risk_category": payload.risk_category,
        },
    )
    return result


@router.get(
    "/legal/{case_id}",
    summary="Fetch FIR / Legal Case Status",
    description="Retrieves FIR registration status and court hearing information.",
)
def legal_fetch(
    case_id: str,
    request: Request,
    current_user=Depends(require_min_role(ROLE_COUNSELLOR)),
):
    registry = get_adapter_registry()
    adapter = registry.get_adapter("legal")
    result = adapter.fetch_case(case_id)
    log_audit_event(
        action="LEGAL_CASE_FETCH",
        actor_id=current_user.id,
        actor_role=getattr(current_user, "role", None),
        target_type="legal_case",
        target_id=case_id,
        request_id=_request_id(request),
        client_ip=_client_ip(request),
    )
    return result


@router.get(
    "/protection/shelters",
    summary="Shelter & Protection Resource Availability",
    description="Returns available shelter beds and District Protection Committee status.",
)
def protection_shelters(
    district: Optional[str] = None,
    request: Request = None,
    current_user=Depends(require_min_role(ROLE_COUNSELLOR)),
):
    registry = get_adapter_registry()
    adapter = registry.get_adapter("protection")
    result = adapter.fetch_case(district or "Varanasi")
    log_audit_event(
        action="PROTECTION_SHELTER_QUERY",
        actor_id=current_user.id,
        actor_role=getattr(current_user, "role", None),
        target_type="shelter_registry",
        target_id=district or "Varanasi",
        request_id=_request_id(request) if request else "N/A",
        client_ip=_client_ip(request) if request else "unknown",
    )
    return result


@router.post(
    "/protection/refer",
    summary="Submit Shelter Referral",
    description="Submits a protection or shelter referral for a victim. Requires DISTRICT_OFFICER or above.",
)
def protection_refer(
    payload: ProtectionReferralRequest,
    request: Request,
    current_user=Depends(require_min_role(ROLE_DISTRICT_OFFICER)),
):
    registry = get_adapter_registry()
    adapter = registry.get_adapter("protection")
    result = adapter.push_update(
        payload.victim_ref,
        {
            "victim_ref": payload.victim_ref,
            "case_id": payload.case_id,
            "referral_type": payload.referral_type,
            "priority": payload.priority,
        },
    )
    log_audit_event(
        action="PROTECTION_REFERRAL_SUBMITTED",
        actor_id=current_user.id,
        actor_role=getattr(current_user, "role", None),
        target_type="shelter_referral",
        target_id=payload.case_id,
        request_id=_request_id(request),
        client_ip=_client_ip(request),
        metadata={"referral_type": payload.referral_type, "priority": payload.priority},
    )
    return result


@router.get(
    "/counselling/queue",
    summary="Tele-MANAS Counsellor Queue Status",
    description="Returns current Tele-MANAS 14416 queue depth and availability.",
)
def counselling_queue(
    district: Optional[str] = None,
    request: Request = None,
    current_user=Depends(require_min_role(ROLE_COUNSELLOR)),
):
    registry = get_adapter_registry()
    adapter = registry.get_adapter("counselling")
    result = adapter.fetch_case(district or "UP")
    log_audit_event(
        action="TELE_MANAS_QUEUE_QUERY",
        actor_id=current_user.id,
        actor_role=getattr(current_user, "role", None),
        target_type="counselling_queue",
        target_id=district or "UP",
        request_id=_request_id(request) if request else "N/A",
        client_ip=_client_ip(request) if request else "unknown",
    )
    return result


@router.post(
    "/counselling/refer",
    summary="Submit Tele-MANAS Referral",
    description=(
        "Submits a Tele-MANAS referral for a high-risk victim. "
        "MUST be authorized by a COUNSELLOR or DISTRICT_OFFICER. "
        "AI ASSIST — HUMAN DECIDES: This endpoint enforces human authorization."
    ),
)
def counselling_refer(
    payload: CounsellingReferralRequest,
    request: Request,
    current_user=Depends(require_min_role(ROLE_COUNSELLOR)),
):
    registry = get_adapter_registry()
    adapter = registry.get_adapter("counselling")
    result = adapter.push_update(
        payload.victim_ref,
        payload.model_dump(),
    )
    log_audit_event(
        action="TELE_MANAS_REFERRAL_SUBMITTED",
        actor_id=current_user.id,
        actor_role=getattr(current_user, "role", None),
        target_type="counselling_referral",
        target_id=payload.case_id,
        request_id=_request_id(request),
        client_ip=_client_ip(request),
        metadata={
            "priority": payload.priority,
            "authorized_by_user_id": payload.authorized_by_user_id,
            "authorized_role": payload.authorized_role,
        },
    )
    return result


@router.get(
    "/identity/{victim_ref}",
    summary="Identity Reconciliation",
    description=(
        "Verifies that a victim's SAATHI profile corresponds to a registered "
        "complainant. Only the reconciliation STATUS is returned — no raw identity data. "
        "Requires DISTRICT_OFFICER or above."
    ),
)
def identity_verify(
    victim_ref: str,
    request: Request,
    current_user=Depends(require_min_role(ROLE_DISTRICT_OFFICER)),
):
    registry = get_adapter_registry()
    adapter = registry.get_adapter("identity")
    result = adapter.fetch_case(victim_ref)
    log_audit_event(
        action="IDENTITY_VERIFICATION_QUERY",
        actor_id=current_user.id,
        actor_role=getattr(current_user, "role", None),
        target_type="identity_reconciliation",
        target_id=victim_ref,
        request_id=_request_id(request),
        client_ip=_client_ip(request),
    )
    return result
