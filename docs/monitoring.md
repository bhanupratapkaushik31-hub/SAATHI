# Dynamic Mental Health Monitoring & Early Distress Escalation Prediction
**Technical Specification & Architecture Reference (Part 5)**

> **Statutory Notice & Ethical Disclaimer:**  
> The SAATHI Dynamic Monitoring & Early Warning System is an AI-assisted decision-support platform designed strictly for authorized caseworkers, protection officers, and legal aid coordinators. **It does NOT perform autonomous psychiatric or clinical predictions (such as forecasting suicide, Major Depressive Disorder, or PTSD).** All scores represent situational vulnerability trajectories, rate of risk change, and administrative support prioritization pathways. The predictive models are prototype tools calibrated on synthetic benchmarking data for SIH evaluation and require clinical domain validation before real-world operational deployment.

---

## 1. Core Architecture & Philosophy

While the Stress Vulnerability Index ($SVI \in [0, 100]$) quantifies a complainant's **current state of vulnerability**, the dynamic monitoring layer answers:
1. *"How is the complainant's condition changing over time?"*
2. *"Is there an early indication that the situation is deteriorating before reaching acute crisis?"*
3. *"What specifically changed since the last interaction?"*
4. *"Does this change require urgent human attention?"*

```mermaid
flowchart TD
    subgraph Inputs [Dynamic Interaction Streams]
        Assess[SVI Assessments]
        Checkins[Periodic Check-ins]
        Prosody[Speech Prosody Deltas]
        Metadata[Interaction & Pacing Metadata]
    end

    subgraph MonitoringEngine [Longitudinal Trajectory Engine]
        VelocityCalc[Velocity Engine (Points/Day)]
        PersistenceCheck[Persistence Detector (>=3 sessions >=60)]
        DimensionSpike[Dimensional Surge Scanner]
        EWS[Early Warning Score Scorer]
        WhatChanged[What-Changed & Top-3 Attention Engine]
    end

    subgraph ActionDispatches [Operational Prioritization]
        P1P4[Unified Priority (P1 to P4)]
        AlertDedup[Alert Deduplication Window (120m)]
        WSPush[Real-Time WebSocket Push Channel]
    end

    Inputs --> VelocityCalc
    Inputs --> PersistenceCheck
    Inputs --> DimensionSpike
    VelocityCalc --> EWS
    PersistenceCheck --> EWS
    DimensionSpike --> EWS
    EWS --> WhatChanged
    EWS --> P1P4
    P1P4 --> AlertDedup
    AlertDedup --> WSPush
```

---

## 2. Early Warning Score (EWS) Formulation

The Early Warning Score ($EWS \in [0, 100]$) quantifies the momentum and probability of concerning escalation:

$$EWS = \min\left(100.0, \, \text{Base}(SVI) + \Delta_{\text{SVI}} \cdot 1.8 + V_{\text{score}} + P_{\text{score}} + D_{\text{spikes}} + M_{\text{score}}\right)$$

### Configurable Weights & Contributions (`Settings`):
| Component | Contribution / Weight | Trigger Condition |
|---|---|---|
| **`Base SVI`** | `0.35 * SVI` | Current baseline vulnerability level |
| **`Velocity (V)`** | `+25` (RAPID), `+15` (HIGH), `+8` (MOD) | $\Delta SVI / \text{days} \ge 3.5$ or $\ge 12$ pts in 72 hours |
| **`Persistence (P)`** | `+22` points | $\ge 3$ consecutive sessions with $SVI \ge 60.0$ |
| **`Dimension Spikes`**| `+12` per dimension (max 25) | Single dimension surges $\ge 20$ pts between sessions |
| **`Missed Check-ins`**| `+5` per missed check-in (max 15) | Scheduled follow-up missed without notification |

### Early Warning Categories:
- **`GREEN` (0–39)**: Stable or improving trajectory; routine periodic check-in.
- **`WATCH` (40–59)**: Mild concerning change; scheduled psychological first-aid follow-up.
- **`ELEVATED` (60–79)**: Clear worsening trend or dimensional spike; priority caseworker review.
- **`URGENT` (80–100)**: Rapid deterioration or hard safety override; immediate multi-agency dispatch.

### Hard Safety Override on EWS:
If active physical peril (e.g. armed gathering) or explicit self-harm is detected in the current interaction, EWS is clamped to $\ge 88.0$ (`URGENT`), preventing dangerous acute signals from being masked by a low historical baseline.

---

## 3. Rate of Risk Change (Velocity)

Velocity classifies how quickly distress is accelerating:
$$\text{Points Per Day} = \frac{SVI_{\text{current}} - SVI_{\text{previous}}}{\max(0.1, \, \text{Days})}$$

- **`RAPID`**: Points/day $\ge 3.5$, or $\Delta SVI \ge 12.0$ within 72 hours.
- **`HIGH`**: Points/day $\ge 1.8$, or $\Delta SVI \ge 8.0$.
- **`MODERATE`**: Points/day $\ge 0.6$, or $\Delta SVI \ge 4.0$.
- **`LOW`**: Points/day $< 0.6$.

---

## 4. Dimensional Escalation & Anti-Averaging Protection

A serious vulnerability spike in one dimension can be hidden if other dimensions remain low (e.g., Composite SVI increases from 45 $\rightarrow$ 48, but Immediate Safety surges from 20 $\rightarrow$ 72).

The Dimensional Escalation Engine:
- Scans all 10 subdimensions for $\Delta D_i \ge 20.0$ points.
- Flags `DIMENSION_ESCALATION` alert regardless of composite SVI stability.
- Elevates administrative priority to `P2_URGENT`.

---

## 5. Alert Deduplication Engine

To prevent alert fatigue and notification floods:
- A deduplication key is computed: `CASE-{case_id}:{alert_type}`.
- If an active (unresolved) alert with the same key exists within `ALERT_DEDUPLICATION_WINDOW_MINUTES` (default 120 minutes), the system updates the existing alert's description and severity rather than spawning duplicate database records.

---

## 6. Pluggable Distress Prediction Model Architecture

Implements the `DistressPredictionModel` interface:
1. **`RuleBasedEscalationModel`**: Deterministic, transparent, auditable heuristic model computing EWS directly from velocity, persistence, and dimensional delta.
2. **`LogisticRegressionModel`**: Interpretable statistical classifier calculating near-term escalation probability:
   $$\text{logit}(p) = -2.8 + 0.035 \cdot SVI + 0.085 \cdot \Delta SVI + 0.95 \cdot P + 0.75 \cdot \text{Spikes} + 0.40 \cdot \text{Missed}$$
- Both models output standardized JSON schemas and state clearly:
  *"Validation dataset not available. Calibrated on synthetic benchmarks for SIH demonstration."*

---

## 7. Unified Operational Priority & Smart Follow-Up

Operational priority guides multi-agency resource allocation:
- **`P1 — CRITICAL`**: Immediate danger, hard override, or EWS $\ge 80$. Follow-up: **Within 12–24 hours**.
- **`P2 — URGENT`**: EWS $\ge 60$, high threat, or overdue intervention. Follow-up: **Within 2–3 days**.
- **`P3 — PRIORITY`**: EWS $\ge 40$ or moderate distress. Follow-up: **Within 7 days**.
- **`P4 — ROUTINE`**: Stable baseline. Follow-up: **Within 14–21 days**.

---

## 8. Synthetic Trajectory Generator (100+ Cases)

Located in `app/services/synthetic_trajectory_generator.py`:
- Generates 104 synthetic cases across 7 longitudinal archetypes (`STABLE_BASELINE`, `POST_INTERVENTION_IMPROVING`, `SLOW_WORSENING_DISTRESS`, `RAPID_ESCALATION_THREAT`, `CHRONIC_HIGH_DISTRESS`, `VOLATILE_FLUCTUATING`, `CRITICAL_SAFETY_OVERRIDE`).
- Labeled: **`SYNTHETIC DATA — SIH 2024 BENCHMARKS`**.
