# SAARTHI — Post-Prototype TODO & Production Readiness Tracker

> Generated from codebase analysis on 2026-09-04.  
> Status: SIH Prototype complete (Parts 1–8). Items below are required for production deployment.

---

## Legend

| Priority | Meaning |
|----------|---------|
| P0 | Blocker for production deployment |
| P1 | Required before live user onboarding |
| P2 | Important for scale, reliability, or compliance |
| P3 | Nice-to-have / polish / hardening |

---

## P0 — Blockers

### 1. Replace Mock AI Providers with Real Integrations
- **STT (Speech-to-Text)**: Integrate Bhashini / OpenAI Whisper / IndicConformer. Current `MockSTTProvider` returns hardcoded Hindi transcript.
- **LLM (Conversational AI)**: Integrate Ollama/Qwen / AI4Bharat / cloud LLM. Current `MockLLMProvider` uses keyword matching only.
- **TTS (Text-to-Speech)**: Integrate IndicTTS or browser-native synthesis with real audio files. Current `MockTTSProvider` returns a static `/api/voice/sample-cue.mp3`.
- **Language Detection**: Replace Unicode-range heuristic with IndicLID / fastText model.
- **Safety Classifier**: Upgrade from rule-based keyword matching to a trained classifier for IMMEDIATE_DANGER, SELF_HARM, SUICIDAL_IDEATION, etc.

**Files**: `backend/app/services/ai/factory.py`, `backend/app/services/ai/interfaces.py`, `backend/app/services/ai/mock_providers.py`, `backend/app/services/ai/local_providers.py`, `backend/app/services/ai/external_providers.py`

---

### 2. Implement Production Government Adapter HTTP Clients
All 5 adapters raise `NotImplementedError` in PRODUCTION mode:

- **NHAA 14566 Adapter** (`integrations/nhaa_adapter.py:64`) — Implement live HTTP client for case fetch + assessment sync push.
- **Legal/FIR Adapter** (`integrations/legal_adapter.py:52`) — Implement live FIR/NCRB status fetch + charge section lookup.
- **Protection/Shelter Adapter** (`integrations/protection_adapter.py:51,77`) — Implement shelter availability query + DPC referral push.
- **Tele-MANAS Counselling Adapter** (`integrations/counselling_adapter.py:59,89`) — Implement Tele-MANAS 14416 referral dispatch + status polling.
- **Identity Verification Adapter** (`integrations/identity_adapter.py:54`) — Implement Aadhaar/identity verification API client.

**Each adapter needs**:
- Retry + timeout logic (recommended: 3 retries, 10s timeout)
- HMAC signature verification for webhook callbacks
- Circuit breaker to prevent cascade failures
- Structured error mapping to SAARTHI error codes

**Files**: `backend/app/integrations/*.py`, `backend/app/integrations/base.py`, `backend/app/integrations/registry.py`

---

## P1 — Required Before Live User Onboarding

### 3. Remove Hardcoded Secrets & Add Secret Management
- **JWT Secret**: `docker-compose.yml:48` contains hardcoded fallback. Move to Docker secrets / HashiCorp Vault / AWS Secrets Manager.
- **Database Password**: `docker-compose.yml:11` hardcoded. Use secrets.
- **Redis AUTH**: `docker-compose.yml:27` has no password configured. Enable `requirepass`.
- **Demo OTP**: `provider_abstraction.py:317` hardcodes `"14566"` as master OTP. Remove before production.
- **Integration API Keys**: All `{SERVICE}_API_KEY` env vars should come from a secrets manager, not `.env` files.

**Files**: `docker-compose.yml`, `backend/app/core/config.py`, `backend/app/services/provider_abstraction.py`

---

### 4. Connect Frontend Services to Real Backend APIs
Frontend currently imports mock data directly, bypassing the API layer:

| Service | Mock Import | Real API Endpoint |
|---------|-------------|-------------------|
| `caseService.ts` | `mock/mockCases.ts` | `/api/v1/cases/*` |
| `interventionService.ts` | `mock/mockInterventions.ts` | `/api/v1/interventions/*` |
| `analyticsService.ts` | `mock/mockDistricts.ts` | `/api/v1/analytics/*` |
| `reportService.ts` | `mock/mockReports.ts` | `/api/v1/reports/*` |
| `notificationService.ts` | `mock/mockNotifications.ts` | `/api/v1/notifications/*` |
| `AlertsCenterPage.tsx` | `mock/mockAlerts.ts` | `/api/v1/alerts/*` |

**Action**: Remove all mock imports, use `apiClient.ts` for all data fetching. Keep mock data only for `VITE_USE_MOCK=true` development mode.

**Files**: `frontend/src/services/*.ts`, `frontend/src/pages/**/*.tsx`, `frontend/src/mock/*.ts`

---

### 5. Fix Silent Exception Swallowing
Bare `except Exception: pass` hides failures and causes data loss:

- `backend/app/services/conversation_manager.py:61` — Redis GET failures silently ignored
- `backend/app/services/conversation_manager.py:106` — Redis SET failures silently ignored
- `backend/app/services/conversation_manager.py:329` — Redis SCAN/DELETE failures silently ignored
- `backend/app/services/omnichannel_service.py:259` — Session persistence failure silently ignored

**Fix**: Replace with structured logging + graceful degradation. If Redis is down, fall back to in-memory sessions with a warning log.

---

### 6. Write Proper Alembic Database Migrations
All current migrations are empty `pass` stubs:
- `backend/app/db/migrations/versions/0001_svi_tables.py`
- `backend/app/db/migrations/versions/0002_part5_monitoring_tables.py`
- `backend/app/db/migrations/versions/0003_part6_operations_tables.py`

**Current state**: Schema is created via `Base.metadata.create_all` on startup. This is fine for initial deploy but breaks on schema changes.

**Fix**: Generate real migration scripts for all schema changes. Use `alembic revision --autogenerate` + manual review. Ensure `upgrade()` and `downgrade()` are both implemented.

---

## P2 — Scale, Reliability, Compliance

### 7. Add Real SMS/OTP Gateway Integration
- Current OTP flow is mock-only (`MockOTPProvider` with demo code `14566`).
- Integrate with SMS gateway (e.g., Twilio, AWS SNS, or government SMS gateway).
- Add rate limiting on OTP requests to prevent abuse.
- Store OTP hashes, not plaintext (even in demo).

**Files**: `backend/app/services/provider_abstraction.py`, `backend/app/api/v1/auth.py`

---

### 8. Implement File Upload Security & Cloud Storage
- Current uploads go to local filesystem (`backend/uploads/`).
- Add virus/malware scanning (ClamAV or similar) before accepting uploads.
- Migrate to S3-compatible object storage or government cloud (MeghRaj).
- Set maximum file size limits per content type.
- Generate presigned URLs instead of serving files directly.

**Files**: `backend/app/services/storage_service.py`, `backend/Dockerfile`, `docker-compose.yml`

---

### 9. Add Real-time Push Notifications
- Current notifications are in-app only.
- Integrate Firebase Cloud Messaging (FCM) for mobile push.
- Add email notifications for SLA breaches and critical alerts.
- Add SMS fallback for victims without smartphones.

**Files**: `backend/app/services/notification_service.py`, `frontend/src/services/notificationService.ts`

---

### 10. Implement Audit Log Archival Strategy
Schema declares 10-year retention for `saarthi.audit`, but:
- No archival/cold-storage strategy defined.
- No partitioning plan for high-volume tables (`CaseEvent`, `AuditLog`).
- No retention policy enforcement (auto-delete after 10 years per policy).

**Action**: Define archival plan (e.g., quarterly export to S3/Glacier, PostgreSQL partitioning).

---

### 11. Harden WebSocket Security
- `api/v1/websocket.py` has no authentication. Any client can connect to any case_id.
- Add JWT validation on WebSocket connection.
- Enforce role-based channel access (victim sees only own case, counsellor sees assigned cases).

**Files**: `backend/app/api/v1/websocket.py`

---

### 12. Add Rate Limiting to All Routes
- `backend/app/core/rate_limit.py` exists but is not applied to any router.
- Apply different limits per role: victims (lenient), anonymous (strict), admins (standard).
- Add rate limit headers (`X-RateLimit-*`) to responses.

**Files**: `backend/app/core/rate_limit.py`, `backend/app/main.py`, all router files.

---

## P3 — Hardening & Polish

### 13. Add End-to-End Tests
- No E2E tests visible in the repository.
- Add Playwright or Cypress suite covering:
  - Victim registration → check-in → SVI calculation
  - Counsellor case review → intervention dispatch → reassessment
  - Authority dashboard → alert acknowledgment → SLA tracking
  - Multi-channel: web → IVRS → chat continuity

**Directory**: `tests/e2e/` (new)

---

### 14. Frontend Engineering Improvements
- **State Management**: Introduce Redux Toolkit or Zustand for global state (auth, case context).
- **Error Boundaries**: Add React error boundaries to prevent white-screen crashes.
- **Loading States**: Standardize skeleton loaders across all data-fetching components.
- **Accessibility Audit**: Wire `AccessibilityContext` to all components; run WCAG 2.1 AA audit.
- **Mobile Responsiveness**: Audit all pages for mobile layout; add responsive breakpoints.

**Files**: `frontend/src/context/`, `frontend/src/components/`, all page files.

---

### 15. Backend Code Quality
- Add `mypy` / `pyright` type checking to CI.
- Add `ruff` or `flake8` linting to CI.
- Add pre-commit hooks for formatting (Black) + linting.
- Resolve the `except Exception: pass` anti-patterns (see P1 item 5).
- Add structured PII masking in logs (ensure no victim names/phone numbers appear in plaintext logs).

---

### 16. Deployment & Infrastructure
- **HTTPS Termination**: Frontend Dockerfile serves on HTTP only. Add Nginx reverse proxy with Let's Encrypt certs.
- **Database Backups**: Add automated PostgreSQL backup strategy (pg_dump + S3 upload).
- **Health Check Probes**: Add Kubernetes-ready liveness/readiness probes.
- **Observability**: Add OpenTelemetry tracing + Prometheus metrics export.
- **CI/CD Pipeline**: Add GitHub Actions / GitLab CI for test + build + deploy.

---

## Quick Reference: File Inventory

| Category | Key Files |
|----------|-----------|
| Backend Entry | `backend/app/main.py` |
| Config | `backend/app/core/config.py`, `backend/app/config.py` |
| Database | `backend/app/database.py`, `backend/app/db/migrations/versions/*.py` |
| Models | `backend/app/models/models.py` |
| Schemas | `backend/app/schemas/schemas.py` |
| Services | `backend/app/services/*.py`, `backend/app/services/ai/*.py` |
| Integrations | `backend/app/integrations/*.py` |
| API v1 | `backend/app/api/v1/*.py` |
| Legacy Routers | `backend/app/routers/*.py` |
| Frontend Entry | `frontend/src/main.tsx`, `frontend/src/App.tsx` |
| Frontend Pages | `frontend/src/pages/**/*.tsx` |
| Frontend Services | `frontend/src/services/*.ts` |
| Frontend Mock | `frontend/src/mock/*.ts` |
| Docker | `docker-compose.yml`, `backend/Dockerfile`, `frontend/Dockerfile` |
| Tests | `tests/test_*.py`, `tests/conftest.py` |
