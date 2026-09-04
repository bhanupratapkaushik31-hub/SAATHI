# Database Architecture: SAATHI
## SIH Problem Statement 26094

---

## 1. Database Backends

| Environment | Database | Connection |
|---|---|---|
| Local / SIH Demo | SQLite 3 | `sqlite:///./saathi.db` |
| Docker / Staging | PostgreSQL 16 | `postgresql://...@postgres:5432/saarthi_db` |
| Production | PostgreSQL 15+ | `postgresql+psycopg2://...?sslmode=require` |

All models use SQLAlchemy 2.x declarative syntax with Alembic for migrations.

---

## 2. Data Model Hierarchy

```
State → District → Victim → Case → AssessmentSession → Indicator → RiskScore (SVI)
                                                                         ↓
                                                                Alert → Intervention
                                                                         ↓
                                                             CaseEvent (audit trail)
```

---

## 3. Model Dictionary

### 3.1 Geographic Entities

| Table | Purpose | Key Fields |
|---|---|---|
| `states` | Indian states covered | `name`, `code`, `active_cases`, `critical_cases`, `average_svi` |
| `districts` | Districts within states | `state_id`, `total_cases`, `critical_count`, `avg_svi`, `mean_response_hours` |

### 3.2 User & Authentication

| Table | Purpose | Key Fields |
|---|---|---|
| `users` | Staff accounts (counsellors, officers, admins) | `username`, `email`, `hashed_password`, `role`, `district`, `state`, `is_active` |

**Roles**: `VICTIM`, `COUNSELLOR`, `DISTRICT_OFFICER`, `STATE_OFFICER`, `NATIONAL_ADMIN`, `ADMIN`

Passwords are bcrypt-hashed with auto-generated salts (never stored in plaintext).

### 3.3 Victim Profile

| Table | Purpose | Key Fields |
|---|---|---|
| `victims` | Privacy-conscious victim profiles | `external_ref_id`, `anonymized_name`, `phone_hash`, `preferred_language`, `consent_status` |

**Privacy Design**:
- `external_ref_id`: UUID reference only — never a government ID
- `anonymized_name`: e.g. "Complainant Anonymized D"
- `phone_hash`: SHA-256 hash of phone number — raw number not stored
- Raw Aadhaar / PAN numbers are never stored in any table

### 3.4 Case Management

| Table | Purpose | Key Fields |
|---|---|---|
| `cases` | Central longitudinal case record | `case_id` (SAATHI-IND-YYYY-XXXXXXX), `victim_id`, `fir_number`, `current_risk_category`, `svi_score`, `ews_score`, `priority_tier` |
| `counsellor_assignments` | Links cases to counsellors | `case_id`, `counsellor_id`, `assigned_at`, `is_active` |

### 3.5 Assessment & Indicators

| Table | Purpose | Key Fields |
|---|---|---|
| `assessment_sessions` | One session per check-in event | `case_id`, `session_number`, `channel`, `language`, `session_status` |
| `assessment_responses` | Individual question answers | `session_id`, `question_id`, `domain`, `raw_response_text`, `sentiment_score` |
| `indicators` | Structured signals extracted from responses | `case_id`, `session_id`, `domain`, `indicator_type`, `value`, `source` |

**Domains**: `SAFETY`, `PSYCHOLOGICAL`, `SOCIAL`, `FUNCTIONAL`

### 3.6 Risk Scoring

| Table | Purpose | Key Fields |
|---|---|---|
| `risk_scores` | SVI score per session | `case_id`, `session_id`, `svi_score`, `risk_category`, `model_version`, `is_overridden`, `override_reason` |
| `risk_explanations` | LIME-style explainability | `risk_score_id`, `dimension`, `weight`, `score`, `explanation_text` |
| `longitudinal_data_points` | Historical trajectory | `case_id`, `svi_score`, `ews_score`, `recorded_at` |

### 3.7 Alerts & Interventions

| Table | Purpose | Key Fields |
|---|---|---|
| `alerts` | Generated distress alerts | `case_id`, `alert_type`, `severity`, `message`, `is_acknowledged`, `acknowledged_by` |
| `interventions` | Assigned human actions | `case_id`, `intervention_type`, `assigned_to`, `status`, `completed_at` |
| `ews_records` | Early Warning Score history | `case_id`, `ews_score`, `ews_tier`, `contributing_factors` |

### 3.8 Operational & Tracking

| Table | Purpose | Key Fields |
|---|---|---|
| `case_events` | Immutable case timeline | `case_id`, `event_type`, `actor_id`, `description` |
| `sla_events` | SLA compliance tracking | `case_id`, `priority_tier`, `sla_due_at`, `resolved_at`, `is_breached` |
| `notifications` | Staff notifications | `user_id`, `title`, `body`, `is_read` |

### 3.9 Multi-Channel

| Table | Purpose | Key Fields |
|---|---|---|
| `channel_sessions` | Cross-channel state sync | `case_id`, `channel`, `channel_session_id`, `last_state_snapshot` |
| `scheduled_followups` | Automated check-in scheduling | `case_id`, `scheduled_at`, `channel`, `status` |

### 3.10 External Integrations (Mock)

| Table | Purpose | Key Fields |
|---|---|---|
| `mock_nhaa_cases` | Simulated NHAA 14566 case ledger | `nhaa_ticket_id`, `case_id`, `sync_status`, `last_sync_at` |

### 3.11 Consent & Audit

| Table | Purpose | Key Fields |
|---|---|---|
| `consents` | Victim consent records | `victim_id`, `consent_type`, `granted_at`, `withdrawn_at`, `channel` |
| `audit_logs` | Tamper-evident access log | `actor_id`, `action`, `target_type`, `target_id`, `timestamp`, `client_ip` |

---

## 4. Data Retention Policy

| Data Category | Retention Period | Action at Expiry |
|---|---|---|
| Victim narratives (raw text) | 7 years (legal requirement) | Archived to encrypted cold storage |
| Audio recordings | 48 hours | Auto-purged after feature extraction |
| Session transcripts | 7 years | Archived |
| Audit logs | 10 years | Immutable, never deleted |
| Synthetic demo data | Session-scoped | Cleared on `POST /admin/reset-demo` |

---

## 5. Backup & Restore

### PostgreSQL Backup
```bash
pg_dump -U saarthi_user saarthi_db | gzip > backup_$(date +%Y%m%d).sql.gz
```

### PostgreSQL Restore
```bash
gunzip -c backup_20240901.sql.gz | psql -U saarthi_user saarthi_db
```

### SQLite Backup (Development)
```bash
cp backend/saathi.db backups/saathi_$(date +%Y%m%d).db
```

---

## 6. Migrations

```bash
cd backend
alembic revision --autogenerate -m "describe_change"
alembic upgrade head
alembic downgrade -1  # Rollback one version
```
