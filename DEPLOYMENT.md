# Deployment Guide: SAATHI
## SIH Problem Statement 26094 — Production Architecture

---

## Environments

| Environment | Database | AI Mode | Adapters |
|---|---|---|---|
| `development` | SQLite | Mock | Demo |
| `demo` (SIH) | SQLite / PostgreSQL | Mock | Demo |
| `production` | PostgreSQL | Configurable | Production |

---

## 1. Local Development (Zero-Dependency)

```bash
# 1. Clone and enter repo
cd h:\OneDrive\Desktop\saarthi

# 2. Backend
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000

# 3. Frontend (new terminal)
cd h:\OneDrive\Desktop\saarthi\frontend
npm install
npm run dev
```

Access:
- Frontend: http://localhost:5173
- API Docs: http://localhost:8000/docs

SQLite database is auto-created at `backend/saathi.db` on first run.
Synthetic demo data is seeded automatically on startup.

---

## 2. Docker Compose (SIH Demo / Staging)

```bash
cd h:\OneDrive\Desktop\saarthi
docker-compose up --build
```

This starts:
- PostgreSQL 16 (port 5432)
- Redis 7 (port 6379)
- FastAPI backend (port 8000)
- React frontend via Nginx (port 5173)

All integration adapters run in **DEMO mode** by default.
No live government APIs are called.

### Demo Reset
```bash
# Obtain admin JWT first
TOKEN=$(curl -s -X POST http://localhost:8000/api/v1/auth/login \
  -d "username=admin&password=admin123" | jq -r .access_token)

# Execute reset
curl -X POST http://localhost:8000/api/v1/admin/reset-demo \
  -H "Authorization: Bearer $TOKEN"
```

---

## 3. Production Checklist

### 3.1 Secrets
- [ ] Generate new `SECRET_KEY` (≥ 64 random bytes):
  ```bash
  python -c "import secrets; print(secrets.token_hex(64))"
  ```
- [ ] Generate new `JWT_SECRET` (same method)
- [ ] Store all secrets in a secrets manager (AWS Secrets Manager / HashiCorp Vault)
- [ ] Rotate secrets every 90 days

### 3.2 Database
- [ ] Use PostgreSQL 15+ in production
- [ ] Enable SSL connection: `postgresql+psycopg2://...?sslmode=require`
- [ ] Set up automated daily backups
- [ ] Test restore from backup before go-live

### 3.3 HTTPS
- [ ] Configure TLS termination at the load balancer or Nginx
- [ ] Enable HSTS (`Strict-Transport-Security` is auto-injected when `APP_ENV=production`)
- [ ] Redirect HTTP → HTTPS

### 3.4 Environment Variables
Set in production environment (not in docker-compose for production):
```
APP_ENV=production
DEBUG=false
SECRET_KEY=<generated>
JWT_SECRET=<generated>
DATABASE_URL=postgresql+psycopg2://user:pass@host:5432/saarthi_db?sslmode=require
REDIS_URL=redis://:password@redis-host:6379/0
CORS_ORIGINS=https://saathi.yourdomain.gov.in
AI_MOCK_MODE=true
INTEGRATION_MODE=demo
DEMO_RESET_ENABLED=false
```

### 3.5 Integration Adapters
When live government APIs are provisioned, set:
```
NHAA_API_URL=https://nhaa-api.gov.in/v1
NHAA_API_KEY=<provisioned-key>
# ... same for IDENTITY, LEGAL, PROTECTION, TELE_MANAS
INTEGRATION_MODE=production
```

Each adapter individually falls back to DEMO mode if its `API_URL` or `API_KEY` is blank.

### 3.6 Monitoring
- [ ] Direct `saarthi.audit` log stream to immutable sink (CloudWatch / Loki / SIEM)
- [ ] Set up uptime monitoring on `/health` endpoint
- [ ] Configure alerting for 5xx error rates > 1%

---

## 4. Environment Variable Reference

| Variable | Default | Description |
|---|---|---|
| `APP_ENV` | `development` | Environment tag |
| `DEBUG` | `true` | Enables debug mode |
| `SECRET_KEY` | ⚠️ change me | Session secret |
| `JWT_SECRET` | ⚠️ change me | JWT signing key |
| `DATABASE_URL` | `sqlite:///./saathi.db` | Database connection |
| `REDIS_URL` | `redis://localhost:6379/0` | Redis connection |
| `CORS_ORIGINS` | `http://localhost:5173,...` | Allowed origins |
| `AI_MOCK_MODE` | `true` | Offline AI mode |
| `INTEGRATION_MODE` | `demo` | Adapter mode |
| `DEMO_RESET_ENABLED` | `true` | Allow demo reset |
| `NHAA_API_URL` | `""` | NHAA 14566 endpoint |
| `NHAA_API_KEY` | `""` | NHAA API key |
| `IDENTITY_API_URL` | `""` | Identity endpoint |
| `IDENTITY_API_KEY` | `""` | Identity API key |
| `LEGAL_API_URL` | `""` | Legal/FIR endpoint |
| `LEGAL_API_KEY` | `""` | Legal API key |
| `PROTECTION_API_URL` | `""` | Protection endpoint |
| `PROTECTION_API_KEY` | `""` | Protection API key |
| `TELE_MANAS_API_URL` | `""` | Tele-MANAS endpoint |
| `TELE_MANAS_API_KEY` | `""` | Tele-MANAS API key |

---

## 5. Health Checks

| Endpoint | Purpose |
|---|---|
| `GET /health` | Application + DB + Redis status |
| `GET /api/health` | Backward-compatible alias |
| `GET /api/v1/integrations/health` | All adapter status (requires auth) |
| `GET /api/v1/admin/system-status` | Full system report (ADMIN only) |
