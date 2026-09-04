# Security, Privacy & Confidentiality Architecture: SAATHI
## SIH Problem Statement 26094 | Parts 1–8 Final

---

## 1. Ethical & Trauma-Informed Safeguards

1. **Explicit Informed Consent**: Every complainant is presented with a clear consent notice in plain language before psychological screening begins. Purpose, authorized access boundaries, and the strictly voluntary nature are highlighted. Declining consent completely disables psychological probing; grievance monitoring remains unaffected.

2. **Trauma-Minimizing Conversation Memory**: The system never asks victims to retell past traumatic narratives. Check-ins focus strictly on *current well-being, present safety, sleep quality, and current intimidation pressure*.

3. **Emergency Safe Exit**: Victims can instantly click the **Safe Exit** button to hide the screen and redirect to a benign search page.

4. **Non-Diagnostic Integrity**: SAATHI is architected as decision support for authorized human officers. It strictly refrains from issuing autonomous psychiatric diagnoses or executing autonomous criminal/legal actions.

5. **AI Assist — Human Decides**: Every external action (NHAA sync, Tele-MANAS referral, protection referral) requires explicit human authorization. The system records `authorized_by_user_id` and `authorized_role` for every such action.

---

## 2. Role-Based Access Control (RBAC)

### Role Hierarchy (ascending privilege)
```
VICTIM < COUNSELLOR < DISTRICT_OFFICER < STATE_OFFICER < NATIONAL_ADMIN < ADMIN
```

| Role | Permitted Data Scope |
|---|---|
| **VICTIM** | Own profile, check-in history, assigned counsellor contact only |
| **COUNSELLOR** | Assigned case indicators, trajectory, SVI scores — no other victims' data |
| **DISTRICT_OFFICER** | Case management, risk category, FIR status, protection review |
| **STATE / NATIONAL** | Aggregated anonymized trends — no individual victim identifiers |
| **ADMIN** | System metrics, audit logs, demo reset |

### Implementation
- `require_roles([...])` — exact role match guard
- `require_min_role(min_role)` — hierarchy-aware guard (recommended for new endpoints)
- `require_data_scope(scope)` — named scope enforcement (`own_cases_only`, `district_only`, `unrestricted`)

---

## 3. HTTP Security Headers (Part 8)

Applied by `SecurityHeadersMiddleware` on every response:

| Header | Value | Purpose |
|---|---|---|
| `X-Content-Type-Options` | `nosniff` | Prevent MIME-type sniffing |
| `X-Frame-Options` | `DENY` | Prevent clickjacking |
| `X-XSS-Protection` | `1; mode=block` | Legacy XSS protection |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Limit referrer leakage |
| `Permissions-Policy` | `camera=(), geolocation=(), payment=()` | Restrict browser features |
| `Content-Security-Policy` | See below | XSS mitigation |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` | HTTPS enforcement (production only) |
| `X-SAATHI-Environment` | `APP_ENV value` | Environment identification |

### Content Security Policy
```
default-src 'self';
script-src 'self' 'unsafe-inline' 'unsafe-eval';
style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;
font-src 'self' https://fonts.gstatic.com;
img-src 'self' data: blob:;
connect-src 'self' ws: wss:;
media-src 'self' blob:;
frame-ancestors 'none';
```

> **Production note**: Replace `unsafe-inline`/`unsafe-eval` with nonce-based CSP when React is built with CSP-compatible tooling.

---

## 4. Input Validation (Part 8)

Applied by `InputSanitizationMiddleware`:
- Rejects URLs containing null bytes (`\x00`)
- Enforces 20 MB maximum body size (accommodates audio uploads)
- Validates `Content-Type` on mutation requests
- Returns `400 INVALID_REQUEST` or `413 PAYLOAD_TOO_LARGE` on violation

`sanitize_string(value, max_length)` is available in `core/security.py` for endpoint-level string sanitization (strips null bytes, control characters, enforces max length).

---

## 5. Audit Logging (Part 8)

### Dual Logger Architecture
- `saarthi.backend` — operational logs (requests, errors, startup)
- `saarthi.audit` — tamper-evident audit trail

### Audit Event Format
```json
{
  "audit": true,
  "timestamp": "2024-09-01T10:30:00Z",
  "env": "production",
  "request_id": "abc12345",
  "action": "NHAA_SYNC_PUSH",
  "actor_id": 42,
  "actor_role": "DISTRICT_OFFICER",
  "target_type": "nhaa_ticket",
  "target_id": "NHAA-2024-001234",
  "client_ip": "10.0.1.5",
  "metadata": {"svi_score": 78.4, "risk_category": "CRITICAL"}
}
```

### Audited Actions
| Action Code | Trigger |
|---|---|
| `CASE_VIEW` | Any sensitive case record accessed |
| `ASSESSMENT_EXPORT` | Assessment data exported |
| `ESCALATION_TRIGGERED` | Alert escalated |
| `NHAA_CASE_FETCH` | NHAA adapter queried |
| `NHAA_SYNC_PUSH` | SVI pushed to NHAA |
| `LEGAL_CASE_FETCH` | Legal adapter queried |
| `PROTECTION_SHELTER_QUERY` | Shelter availability queried |
| `PROTECTION_REFERRAL_SUBMITTED` | Shelter referral submitted |
| `TELE_MANAS_QUEUE_QUERY` | Counsellor queue queried |
| `TELE_MANAS_REFERRAL_SUBMITTED` | Counselling referral submitted |
| `IDENTITY_VERIFICATION_QUERY` | Identity adapter queried |
| `SYSTEM_STATUS_QUERY` | Admin status accessed |
| `DEMO_RESET_INITIATED` | Demo reset started |
| `DEMO_RESET_COMPLETED` | Demo reset finished |
| `INTEGRATION_HEALTH_CHECK` | Adapter health checked |

### Retention
Audit logs are retained for **10 years** per legal record-keeping requirements.
In production, the `saarthi.audit` log stream should be directed to an immutable append-only sink (AWS CloudWatch Logs, Loki, or a certified SIEM).

---

## 6. Data Protection & Anonymization

- **Anonymization**: Victims referenced via pseudonyms (`Complainant Anonymized D`) and hashed contact tokens in all shared views
- **Phone hashing**: SHA-256 hash only — raw phone number never stored
- **Aadhaar / PAN**: Raw government IDs never stored — identity reconciliation returns status only
- **Audio retention**: Raw audio retained ≤ 48 hours; only extracted feature vectors and transcripts stored
- **Narrative isolation**: Raw trauma narratives accessible only to assigned counsellors under COUNSELLOR role

---

## 7. Data Classification Matrix

| Data Type | Classification | Stored In | Access |
|---|---|---|---|
| Victim name (real) | PII — Restricted | NOT STORED | N/A |
| Anonymized pseudonym | PII — Internal | `victims.anonymized_name` | COUNSELLOR+ |
| Phone hash | PII — Internal | `victims.phone_hash` | DISTRICT_OFFICER+ |
| SVI score | Sensitive — Internal | `risk_scores` | COUNSELLOR+ |
| Aggregated SVI by district | Public Aggregate | Analytics endpoints | STATE_OFFICER+ |
| Raw audio | Sensitive | Temp storage (48h TTL) | SYSTEM only |
| Audit logs | Compliance | `audit_logs` | ADMIN only |

---

## 8. Incident Response Outline

1. **Detection**: Anomalous 403/401 spike → alert on-call security team
2. **Containment**: Rotate `JWT_SECRET` to invalidate all active sessions
3. **Investigation**: Review `saarthi.audit` log stream for the affected window
4. **Remediation**: Patch, redeploy, re-seed if demo data affected
5. **Notification**: Notify Data Protection Officer within 72 hours per DPDP Act 2023
