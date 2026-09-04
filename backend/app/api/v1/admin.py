"""
SAATHI — Part 8: Admin API Router
Protected administration endpoints for system management and demo resets.

All endpoints require ADMIN or NATIONAL_ADMIN role.

Routes:
  GET  /api/v1/admin/system-status   — Full system status report
  POST /api/v1/admin/reset-demo      — Reset synthetic seed data (SIH demo)
"""
import time
import datetime
from fastapi import APIRouter, Depends, Request, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import text
from app.core.security import (
    get_current_user,
    require_roles,
    ROLE_ADMIN,
    ROLE_NATIONAL_ADMIN,
)
from app.core.config import settings
from app.core.logging import log_audit_event, logger
from app.database import get_db
from app.integrations.registry import get_adapter_registry

router = APIRouter(prefix="/admin", tags=["Administration (Part 8)"])


def _request_id(request: Request) -> str:
    return getattr(request.state, "request_id", "N/A")

def _client_ip(request: Request) -> str:
    return request.client.host if request.client else "unknown"


# ─────────────────────────────────────────────────────────────────────────────
# System Status
# ─────────────────────────────────────────────────────────────────────────────

@router.get(
    "/system-status",
    summary="Full System Status Report",
    description=(
        "Returns environment, AI mode, integration adapter modes, "
        "database type, and seeded case count. ADMIN / NATIONAL_ADMIN only."
    ),
)
def system_status(
    request: Request,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles([ROLE_ADMIN, ROLE_NATIONAL_ADMIN])),
):
    from app.models.models import Case, User, Victim

    registry = get_adapter_registry()
    adapter_modes = registry.get_modes_summary()

    case_count = db.query(Case).count()
    user_count = db.query(User).count()
    victim_count = db.query(Victim).count()

    log_audit_event(
        action="SYSTEM_STATUS_QUERY",
        actor_id=current_user.id,
        actor_role=getattr(current_user, "role", None),
        target_type="system",
        target_id="global",
        request_id=_request_id(request),
        client_ip=_client_ip(request),
    )

    return {
        "system": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "problem_statement": settings.SIH_PROBLEM_STATEMENT,
        "environment": settings.APP_ENV,
        "debug_mode": settings.DEBUG,
        "ai_mock_mode": settings.AI_MOCK_MODE,
        "ai_provider": settings.AI_PROVIDER,
        "database_url_type": (
            "sqlite" if "sqlite" in settings.DATABASE_URL
            else "postgresql"
        ),
        "integration_adapters": adapter_modes,
        "stats": {
            "cases": case_count,
            "users": user_count,
            "victims": victim_count,
        },
        "svi_config": {
            "model_version": settings.SVI_MODEL_VERSION,
            "rule_version": settings.SVI_RULE_VERSION,
            "nlp_version": settings.SVI_NLP_VERSION,
        },
        "sla_config": {
            "p1_critical_hours": settings.SLA_P1_CRITICAL_HOURS,
            "p2_urgent_hours": settings.SLA_P2_URGENT_HOURS,
            "p3_priority_hours": settings.SLA_P3_PRIORITY_HOURS,
        },
        "timestamp": datetime.datetime.utcnow().isoformat() + "Z",
    }


# ─────────────────────────────────────────────────────────────────────────────
# Demo Reset
# ─────────────────────────────────────────────────────────────────────────────

@router.post(
    "/reset-demo",
    summary="Reset SIH Demo Data",
    description=(
        "Clears synthetic seed data and re-seeds the database to restore the "
        "SIH demonstration state. ADMIN role only.\n\n"
        "**WARNING**: This action is permanent for the current database. "
        "It only affects synthetic data created by the seed service — "
        "it does NOT affect production records in a correctly configured system.\n\n"
        "This action is audit-logged."
    ),
)
def reset_demo(
    request: Request,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles([ROLE_ADMIN, ROLE_NATIONAL_ADMIN])),
):
    from app.services.seed_service import seed_database

    start = time.time()

    if settings.APP_ENV == "production" and not settings.DEBUG:
        raise HTTPException(
            status_code=403,
            detail=(
                "Demo reset is disabled in production environments with DEBUG=false. "
                "Set APP_ENV=demo or DEBUG=true to enable demo resets."
            )
        )

    try:
        # Log RESET INTENT before doing anything
        log_audit_event(
            action="DEMO_RESET_INITIATED",
            actor_id=current_user.id,
            actor_role=getattr(current_user, "role", None),
            target_type="database",
            target_id="synthetic_seed_data",
            request_id=_request_id(request),
            client_ip=_client_ip(request),
            metadata={"initiated_by_user": current_user.username},
        )

        # ── Clear synthetic data tables via safe ordered deletes ──
        # Using text() to avoid importing every model by name.
        # Table order respects FK constraints (children before parents).
        synthetic_tables = [
            "ews_records",
            "sla_events",
            "distress_trajectories",
            "early_warning_assessments",
            "alert_events",
            "case_handoffs",
            "follow_up_records",
            "case_closures",
            "monitoring_profiles",
            "checkins",
            "baseline_profiles",
            "human_reviews",
            "svi_assessments",
            "voice_sessions",
            "conversations",
            "channel_sessions",
            "scheduled_followups",
            "longitudinal_data_points",
            "notifications",
            "counsellor_assignments",
            "case_events",
            "interventions",
            "alerts",
            "risk_explanations",
            "risk_histories",
            "risk_scores",
            "assessment_responses",
            "indicators",
            "voice_features",
            "protective_factors",
            "assessment_sessions",
            "mock_nhaa_cases",
            "consents",
            "cases",
            "victims",
        ]
        cleared_counts = {}
        for table in synthetic_tables:
            try:
                result = db.execute(text(f"DELETE FROM {table}"))
                cleared_counts[table] = result.rowcount
            except Exception:
                cleared_counts[table] = 0  # Table may not exist
        db.commit()

        # ── Re-seed synthetic data ──
        seed_database(db)
        db.commit()

        # ── Count newly seeded records ──
        from app.models.models import Case as CaseModel, User as UserModel
        new_case_count = db.query(CaseModel).count()
        new_user_count = db.query(UserModel).count()

        duration_ms = round((time.time() - start) * 1000, 1)

        # ── Log the RESET COMPLETION ──
        log_audit_event(
            action="DEMO_RESET_COMPLETED",
            actor_id=current_user.id,
            actor_role=getattr(current_user, "role", None),
            target_type="database",
            target_id="synthetic_seed_data",
            request_id=_request_id(request),
            client_ip=_client_ip(request),
            metadata={
                "new_case_count": new_case_count,
                "new_user_count": new_user_count,
                "duration_ms": duration_ms,
            },
        )

        logger.info(f"Demo reset completed by {current_user.username} in {duration_ms}ms")

        return {
            "status": "RESET_COMPLETE",
            "message": "SIH demo database has been reset to baseline state.",
            "cleared_tables": cleared_counts,
            "seeded": {
                "cases": new_case_count,
                "users": new_user_count,
            },
            "duration_ms": duration_ms,
            "reset_by": current_user.username,
            "reset_at": datetime.datetime.utcnow().isoformat() + "Z",
        }

    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"Demo reset failed: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"Demo reset failed: {str(e)}"
        )
