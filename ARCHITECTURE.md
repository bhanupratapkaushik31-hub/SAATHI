# Architecture Overview: SAATHI — Final Production Architecture
## SIH Problem Statement 26094 | Parts 1–8

---

## 1. High-Level System Architecture (Part 8 Final)

```
┌──────────────────────────────────────────────────────────────────────┐
│                        USER INTERACTION LAYER                         │
│  Web Browser / Mobile-Responsive (React + TypeScript)                 │
│  Voice Assistant (Web Speech API + IndicConformer Mock Fallback)       │
│  IVRS Keypad Simulator (Touch-tone / Telephony)                       │
│  Chatbot Interface (Trauma-Informed Conversation Engine)              │
│  Accessibility Mode (Easy Mode / High Contrast / Screen Reader)       │
│  SMS / Text-Style Interface                                           │
└──────────────────────────┬───────────────────────────────────────────┘
                           │  HTTPS + JWT + CORS
                           ▼
┌──────────────────────────────────────────────────────────────────────┐
│                  API & SECURITY GATEWAY (FastAPI)                     │
│  InputSanitizationMiddleware (null-byte, oversized payload)           │
│  SecurityHeadersMiddleware (CSP, X-Frame, HSTS, Referrer-Policy)      │
│  RequestLoggingMiddleware (JSON logs with request_id)                 │
│  CORSMiddleware (origin-allowlist enforced)                           │
│  JWT Authentication + RBAC (require_roles / require_min_role)         │
│  Structured Audit Logger (saarthi.audit — tamper-evident)             │
└──────────┬──────────────────────┬───────────────────────────────────┘
           │                      │
    ┌──────▼──────┐      ┌────────▼────────┐      ┌─────────────────┐
    │ AI PERCEPTION│      │ DECISION LOGIC  │      │ OPERATIONAL      │
    │    LAYER     │      │    LAYER        │      │    LAYER         │
    │ NLP Engine   │      │ SVI Risk Engine │      │ SLA Manager      │
    │ Voice Prosody│      │ EWS Monitoring  │      │ Command Center   │
    │ Multilingual │      │ Explainability  │      │ Assignment Engine│
    │ Safety Guards│      │ Demand Forecast │      │ Multi-Agency     │
    └──────────────┘      └─────────────────┘      └─────────────────┘
                                   │
           ┌────────────────────────▼─────────────────────────┐
           │          GOVERNMENT INTEGRATION LAYER (Part 8)    │
           │                AdapterRegistry                     │
           │  ┌──────────┐ ┌──────────┐ ┌──────────────────┐  │
           │  │  NHAA    │ │  Legal   │ │   Protection     │  │
           │  │ 14566    │ │ FIR/NCRB │ │  Shelter/DPC     │  │
           │  │ Adapter  │ │ Adapter  │ │  Adapter         │  │
           │  └──────────┘ └──────────┘ └──────────────────┘  │
           │  ┌──────────┐ ┌────────────────────────────────┐  │
           │  │ Identity │ │  Tele-MANAS 14416 Counselling  │  │
           │  │  Adapter │ │  Adapter                       │  │
           │  └──────────┘ └────────────────────────────────┘  │
           │                                                    │
           │  All adapters: DEMO mode (synthetic) by default.  │
           │  PRODUCTION mode enabled per-adapter via env vars. │
           └────────────────────────────────────────────────────┘
                                   │
┌──────────────────────────────────▼───────────────────────────────────┐
│                   DATA PERSISTENCE & AUDIT LAYER                      │
│  SQLite (zero-dep SIH demo) / PostgreSQL 16 (production Docker)       │
│  Models: Victims, Cases, Consents, AssessmentSessions, Indicators,    │
│    RiskScores, Alerts, Interventions, CaseEvents, AuditLogs,          │
│    ChannelSessions, EWSRecords, SLAEvents, MockNHAACases              │
│  Tamper-evident audit_logs — never deleted, retention: 10 years       │
└───────────────────────────────────────────────────────────────────────┘
```

---

## 2. Multi-Channel Unified Pipeline

Regardless of channel (Web, Voice, IVRS, Chat, SMS, Accessibility), all
signals are converted into common structured **Domain Indicators**:
- `SAFETY`: fear, intimidation, recent threat, safe shelter
- `PSYCHOLOGICAL`: sleep disturbance, hopelessness, anxiety
- `SOCIAL`: community isolation, boycott, trusted support
- `FUNCTIONAL`: livelihood impact, routine impairment

Cross-channel state is synchronized via Case ID (`SAATHI-IND-YYYY-XXXXXXX`).
A victim switching from Web (Day 1) → IVRS (Day 4) → Chatbot (Day 8)
continues their authorized case journey seamlessly.

---

## 3. Government Integration Adapter Architecture (Part 8)

### Adapter Pattern
All adapters extend `GovernmentAdapter` ABC (`integrations/base.py`):
```
GovernmentAdapter (ABC)
├── check_availability() → health dict
├── fetch_case(external_id) → case data dict
├── push_update(external_id, payload) → acknowledgment dict
├── adapter_name → str
└── adapter_mode → "DEMO" | "PRODUCTION"
```

### DEMO vs PRODUCTION Mode
| Factor | DEMO | PRODUCTION |
|---|---|---|
| Data source | Synthetic, structured | Live government API |
| External calls | None | HTTP to API_URL |
| Configuration | No env vars needed | `{NAME}_API_URL` + `{NAME}_API_KEY` |
| Fallback | Default (always available) | `NotConfiguredError` if vars absent |
| Response tag | `adapter_mode: DEMO` | `adapter_mode: PRODUCTION` |

---

## 4. Data Model Hierarchy

```
Victim → Case → AssessmentSession → Indicator → RiskScore (SVI) → Alert → Intervention
                                                                        ↓
                                                                 CaseEvent (immutable)
```

- One victim → multiple cases (across incidents / time)
- One case → unlimited longitudinal sessions
- Records never overwritten — trajectory velocity tracking is preserved

---

## 5. RBAC Access Matrix (Part 8 Finalized)

| Role | Data Access | Integration Access |
|---|---|---|
| `VICTIM` | Own profile, check-in history | None |
| `COUNSELLOR` | Assigned case indicators, trajectory | NHAA fetch, Legal fetch, Shelter query, Counselling queue |
| `DISTRICT_OFFICER` | Case management, risk category, FIR | All COUNSELLOR + NHAA sync push, Shelter referral, Identity verify |
| `STATE_OFFICER` | Aggregated district statistics | All DISTRICT_OFFICER + state-level |
| `NATIONAL_ADMIN` | Anonymized national trends | All STATE_OFFICER + national |
| `ADMIN` | System metrics, audit logs | All + system-status, demo-reset |

---

## 6. Security Layers (Part 8)

1. **Transport**: HTTPS enforced (HSTS in production)
2. **Gateway**: CORS allowlist, security headers, input sanitization
3. **Authentication**: JWT (HS256, configurable expiry)
4. **Authorization**: Role hierarchy enforced on every endpoint
5. **Data Scope**: `require_data_scope()` enforces least-privilege
6. **Audit**: Every critical action logged to `saarthi.audit`
7. **AI Safety**: AI outputs are recommendations only — human authorization required for all external actions (referrals, syncs)

---

## 7. AI Ethical Safeguards

> **SAATHI is a decision-support platform. It does NOT autonomously diagnose, treat, or take legal/protective action.**

- SVI scores are **risk indicators**, not clinical diagnoses
- All alerts require **human acknowledgment** before action
- Tele-MANAS referrals require **explicit authorized_by_user_id**
- NHAA sync requires **DISTRICT_OFFICER** minimum role
- Every AI decision includes **explainability output** (LIME-style factors)
