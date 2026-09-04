# Counsellor / Officer Command Center + Intelligent Prioritisation + Intervention Orchestration
**Technical Specification & Architecture Reference (Part 6)**

> **Statutory Notice & Ethical Disclaimer:**  
> Operational priorities ($P1 \text{ to } P4$) are administrative triage dispatches designed to prioritize human review, multi-agency legal aid, and protective services. **They do NOT constitute medical diagnoses or psychiatric assessments.** All recommendations are decision-support aids; authorized human officers remain solely responsible for statutory actions, protective orders, and resource allocations.

---

## 1. System Architecture & Information Flow

While Parts 4 and 5 quantify vulnerability ($SVI$) and early escalation momentum ($EWS$), Part 6 provides the operational hub that converts detection signals into closed-loop human workflows:

```mermaid
flowchart TD
    subgraph IntelligenceFeed [Detection & Early Warning]
        SVI[SVI 0-100 (Part 4)]
        EWS[EWS 0-100 (Part 5)]
        Velocity[Velocity: RAPID / HIGH]
        Overrides[Hard Safety Override]
    end

    subgraph PriorityEngine [Priority & Routing Engine]
        Prioritizer[Case Priority Engine: P1 to P4]
        Explainer[Transparent Rule Explanations]
        Assigner[Workload & Language Matcher]
    end

    subgraph OperationsHub [Command Center Workspace]
        Queue[Smart Priority Queue]
        Brief[One-Screen Case Briefing]
        PreCall[Before-You-Call Checklist]
        Intervention[Intervention Dispatch & SLAs]
        Handoff[Inter-Agency Departmental Handoff]
    end

    subgraph ClosedLoop [Reassessment & Outcomes]
        Followup[Scheduled Follow-Up Interaction]
        Reassess[Post-Intervention SVI Delta]
        Outcome[Outcome: IMPROVED / STABLE / WORSENED]
        Closure[Formal Closure & Audit Log]
    end

    IntelligenceFeed --> Prioritizer
    Prioritizer --> Explainer
    Prioritizer --> Assigner
    Assigner --> Queue
    Queue --> Brief
    Brief --> PreCall
    PreCall --> Intervention
    Intervention --> Handoff
    Intervention --> Followup
    Followup --> Reassess
    Reassess --> Outcome
    Outcome --> Closure
```

---

## 2. Operational Priority Engine ($P1 \text{ to } P4$)

Priority levels govern triage dispatch windows and SLA countdowns:
- **`P1 — CRITICAL` (SLA: 4 Hours)**: Immediate physical peril, weapon threat, active violence, or rapid velocity with high vulnerability ($SVI \ge 60$). Triggers immediate notification to supervisor desk.
- **`P2 — URGENT` (SLA: 24 Hours)**: Elevated EWS ($\ge 60$), chronic persistent distress ($\ge 3$ consecutive sessions $\ge 60$), or acute single-dimension surge ($\ge 20$ pts).
- **`P3 — HIGH PRIORITY` (SLA: 48 Hours)**: Moderate baseline vulnerability ($SVI > 25$) requiring scheduled counseling or legal aid follow-up.
- **`P4 — ROUTINE` (SLA: 72 Hours)**: Stable indicators within expected longitudinal monitoring baseline.

### Rule-Grounded Explanations
Rather than displaying opaque statements such as *"AI decided this case is critical"*, the system outputs transparent, audit-grounded reasons:
- *"Priority P1 generated from configured safety rule: Immediate danger disclosed & rapid escalation."*
- *"Priority P2 generated from configured rule: Acute subdimension surge (Witness Intimidation +27.0 pts)."*

---

## 3. Workload Balancing & Language Routing

Staff assignment balances caseload and linguistic accessibility:
1. **Linguistic Matching**: Matches complainant's interaction language (e.g. Hindi, Hinglish, English) to caseworker profiles.
2. **Workload Balancing**: Automatically queries active cases assigned to each district officer ($N \le 15$ capacity), assigning new cases to the least-burdened qualified caseworker.
3. **Specialization Routing**: Directs atrocity and coercion cases to DLSA legal aid specialists, and trauma distress cases to clinical psychologists.

---

## 4. Multi-Agency Intervention Lifecycle & SLA Response Timers

Interventions are managed as structured domain entities:
- **Categories**: `COUNSELLING`, `LEGAL_AID`, `MEDICAL_SUPPORT`, `PROTECTION_ASSESSMENT`, `RELOCATION_SUPPORT`, `FINANCIAL_ASSISTANCE`, `REHABILITATION`, `EMERGENCY_SUPPORT`, `FOLLOW_UP`.
- **Statuses**: `PENDING`, `ASSIGNED`, `IN_PROGRESS`, `COMPLETED`, `ESCALATED`, `CANCELLED`, `OVERDUE`.
- **SLA Breach Monitoring**: Background monitors trigger `SLA_BREACH` supervisor alerts if priority cases remain unreviewed past the configured response window.

---

## 5. Closed-Loop Follow-Up & Non-Causal Outcome Measurement

To verify if supportive actions improve complainant well-being:
1. Caseworkers schedule follow-ups across channels (`PHONE`, `CHATBOT`, `VOICE`, `IVRS`, `WEB`).
2. Post-call assessments capture observed change in SVI ($SVI_{\text{pre}} \rightarrow SVI_{\text{post}}$).
3. **Non-Causal Language**: Outputs explicitly report *"Observed change following intervention"* rather than claiming the intervention was the sole cause of recovery.
4. **Outcome Classifications**: `IMPROVED`, `STABLE`, `WORSENED`, `NO_FOLLOWUP_DATA`, `REFERRED`.

---

## 6. Strict RBAC Enforcement & Data Privacy

Security rules are enforced on all backend API routes:
- **District Boundary Check**: Caseworkers assigned to a specific district (e.g. Varanasi) attempting to query case records in another district (e.g. Lucknow) receive **`HTTP 403 Forbidden`**.
- **Role Hierarchy**: `SUPER_ADMIN` and `NATIONAL_ADMIN` view macro-level statistics; caseworkers view actionable dossiers only for authorized assignments.
- **Privacy First**: Traumatic verbatim transcripts are masked by default; officers view AI-synthesized case briefs with explicit, authorized "View Source" toggles.

---

## 7. Verified REST API Endpoints (`/api/v1/operations/...`)

| Endpoint | Method | Purpose |
|---|---|---|
| `/analytics` | `GET` | 7 Top Command Center KPI metrics |
| `/queue` | `GET` | Smart prioritized queue with filters (P1–P4, trend, SLA) |
| `/cases/{id}` | `GET` | Complete case dossier workspace with district RBAC check |
| `/cases/{id}/assign` | `POST` | Assign case with workload balancing |
| `/cases/{id}/handoff` | `POST` | Inter-agency departmental handoff |
| `/cases/{id}/priority` | `POST` | Caseworker human override with audit reasoning |
| `/cases/{id}/interventions` | `POST` | Dispatch structured intervention |
| `/cases/{id}/interventions` | `GET` | List case interventions with SLA countdowns |
| `/interventions/{id}` | `PATCH` | Update intervention status and notes |
| `/cases/{id}/followup` | `POST` | Schedule and record follow-up outcomes |
| `/cases/{id}/close` | `POST` | Formal case closure with required justification |
| `/cases/{id}/reopen` | `POST` | Authorized reopening preserving complete history |
| `/alerts` | `GET` | Operational priority alerts |
| `/workload` | `GET` | District capacity limits and resource pressure alerts |
| `/cases/{id}/notes` | `POST` | Append-only secure case notes |
