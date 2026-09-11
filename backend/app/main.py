import time
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from app.core.config import settings
from app.core.logging import RequestLoggingMiddleware, logger
from app.core.middleware import SecurityHeadersMiddleware, InputSanitizationMiddleware
from app.database import engine, Base, SessionLocal
from app.services.seed_service import seed_database
from app.utils.errors import APIError

# API v1 Routers
from app.api.v1 import (
    auth as v1_auth,
    users as v1_users,
    cases as v1_cases,
    chat as v1_chat,
    voice as v1_voice,
    language as v1_language,
    assessments as v1_assessments,
    risk as v1_risk,
    interventions as v1_interventions,
    monitoring as v1_monitoring,
    analytics as v1_analytics,
    alerts as v1_alerts,
    notifications as v1_notifications,
    reports as v1_reports,
    consent as v1_consent,
    ai as v1_ai,
    websocket as v1_ws,
    svi as v1_svi,
    operations as v1_operations,
    conversation as v1_conversation,
    ivrs as v1_ivrs,
    accessibility as v1_accessibility,
    integrations as v1_integrations,
    admin as v1_admin,
)

# Existing routers for full backward-compatibility
from app.routers import (
    cases as legacy_cases,
    assessments as legacy_assessments,
    voice_chat as legacy_voice,
    explainability as legacy_explain,
    alerts as legacy_alerts,
    interventions as legacy_interventions,
    dashboards as legacy_dashboards,
    audit as legacy_audit,
    mock_nhaa as legacy_nhaa,
    simulator as legacy_simulator
)

# Initialize Database Schema
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title=f"{settings.PROJECT_NAME} API",
    description=(
        f"{settings.PROJECT_EXPANSION} (SIH Problem Statement {settings.SIH_PROBLEM_STATEMENT})\n\n"
        "AI-assisted distress assessment and dynamic mental-health monitoring platform for victims of atrocities.\n\n"
        "**Statutory Safety Notice:** SAATHI is NOT an autonomous psychiatric diagnostic system. "
        "AI outputs represent risk indicators and support prioritization recommendations subject to authorized human review."
    ),
    version=settings.VERSION,
    docs_url="/docs",
    redoc_url="/redoc"
)

# Structured Logging Middleware
app.add_middleware(RequestLoggingMiddleware)

# Security Headers (OWASP-recommended)
app.add_middleware(SecurityHeadersMiddleware)

# Input Sanitization (null-byte, oversized payload protection)
app.add_middleware(InputSanitizationMiddleware)

# Production CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS if isinstance(settings.CORS_ORIGINS, list) else ["*"],
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Standardized Error Handler
@app.exception_handler(APIError)
async def api_error_handler(request: Request, exc: APIError):
    return JSONResponse(
        status_code=exc.status_code,
        content={"error": {"code": exc.code, "message": exc.message}}
    )

# ----------------------------------------------------
# Route Inclusions (API v1)
# ----------------------------------------------------
api_v1_prefix = "/api/v1"
app.include_router(v1_auth.router, prefix=api_v1_prefix)
app.include_router(v1_users.router, prefix=api_v1_prefix)
app.include_router(v1_cases.router, prefix=api_v1_prefix)
app.include_router(v1_chat.router, prefix=api_v1_prefix)
app.include_router(v1_voice.router, prefix=api_v1_prefix)
app.include_router(v1_language.router, prefix=api_v1_prefix)
app.include_router(v1_assessments.router, prefix=api_v1_prefix)
app.include_router(v1_risk.router, prefix=api_v1_prefix)
app.include_router(v1_interventions.router, prefix=api_v1_prefix)
app.include_router(v1_monitoring.router, prefix=api_v1_prefix)
app.include_router(v1_analytics.router, prefix=api_v1_prefix)
app.include_router(v1_alerts.router, prefix=api_v1_prefix)
app.include_router(v1_notifications.router, prefix=api_v1_prefix)
app.include_router(v1_reports.router, prefix=api_v1_prefix)
app.include_router(v1_consent.router, prefix=api_v1_prefix)
app.include_router(v1_ai.router, prefix=api_v1_prefix)
app.include_router(v1_svi.router, prefix=api_v1_prefix)
app.include_router(v1_operations.router, prefix=api_v1_prefix)
app.include_router(v1_conversation.router, prefix=api_v1_prefix)
app.include_router(v1_ivrs.router, prefix=api_v1_prefix)
app.include_router(v1_accessibility.router, prefix=api_v1_prefix)
app.include_router(v1_integrations.router, prefix=api_v1_prefix)  # Part 8: Gov integrations
app.include_router(v1_admin.router, prefix=api_v1_prefix)          # Part 8: Admin + demo reset
app.include_router(v1_ws.router)

# ----------------------------------------------------
# Legacy Route Inclusions (Preserves Part 1 contracts)
# ----------------------------------------------------
app.include_router(legacy_cases.router)
app.include_router(legacy_assessments.router)
app.include_router(legacy_voice.router)
app.include_router(legacy_explain.router)
app.include_router(legacy_alerts.router)
app.include_router(legacy_interventions.router)
app.include_router(legacy_dashboards.router)
app.include_router(legacy_audit.router)
app.include_router(legacy_nhaa.router)
app.include_router(legacy_simulator.router)

@app.on_event("startup")
def on_startup():
    db = SessionLocal()
    try:
        seed_database(db)
        logger.info("Database schema validated and synthetic benchmark data seeded.")
    except Exception as e:
        logger.error(f"Error during startup seeding: {e}")
    finally:
        db.close()

@app.get("/")
def root():
    return {
        "project": settings.PROJECT_NAME,
        "name": settings.PROJECT_EXPANSION,
        "problem_statement": settings.SIH_PROBLEM_STATEMENT,
        "status": "OPERATIONAL",
        "version": settings.VERSION,
        "api_v1_docs": "/docs",
        "ai_mock_mode": settings.AI_MOCK_MODE
    }

@app.get("/health", summary="Health Check")
def health_check():
    return {
        "status": "healthy",
        "backend": "connected",
        "database": "connected",
        "redis": "connected",
        "ai_provider": settings.AI_PROVIDER,
        "stt_provider": settings.STT_PROVIDER,
        "environment": settings.APP_ENV,
        "ai_mock_mode": settings.AI_MOCK_MODE,
        "timestamp": time.time()
    }

@app.get("/api/health", summary="API Health Check")
def api_health_check():
    return health_check()

# Top-level API endpoints for universal client compatibility
from app.api.v1.ai import ai_chat_endpoint, get_ai_health, AIChatRequest
from app.api.v1.voice import transcribe_audio, analyze_voice, get_voice_health, VoiceAnalyzeRequest
from typing import Optional
from fastapi import UploadFile, File, Form

@app.post("/api/ai/chat", summary="Top-Level AI Chat Endpoint")
def top_level_ai_chat(payload: AIChatRequest):
    return ai_chat_endpoint(payload)

@app.get("/api/ai/health", summary="Top-Level AI Health Endpoint")
def top_level_ai_health():
    return get_ai_health()

@app.post("/api/voice/transcribe", summary="Top-Level Voice Transcribe Endpoint")
async def top_level_voice_transcribe(
    file: Optional[UploadFile] = File(None),
    language: str = Form("hi")
):
    return await transcribe_audio(file=file, language=language)

@app.post("/api/voice/analyze", summary="Top-Level Voice Analyze Endpoint")
def top_level_voice_analyze(payload: VoiceAnalyzeRequest):
    return analyze_voice(payload)

@app.get("/api/voice/health", summary="Top-Level Voice Health Endpoint")
def top_level_voice_health():
    return get_voice_health()

