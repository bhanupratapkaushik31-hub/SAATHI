# Stress Vulnerability Index (SVI) — Multimodal Distress Assessment Engine
**Technical Specification & Architecture Reference**

> **Statutory Notice & Ethical Disclaimer:**  
> The SAATHI Stress Vulnerability Index (SVI) is an AI-assisted decision-support screening and resource-prioritization system designed strictly for authorized human caseworkers, protection officers, and legal aid coordinators. **It does NOT perform autonomous medical, psychiatric, or clinical diagnoses (such as PTSD, Major Depressive Disorder, or Anxiety Disorders).** All outputs represent situational distress indicators, vulnerability signals, and statutory support prioritization pathways. The scoring system is a prototype and requires clinical validation by qualified mental-health and legal professionals before real-world operational deployment.

---

## 1. Mathematical Architecture & Formula

The Stress Vulnerability Index ($SVI \in [0, 100]$) is computed through a transparent, deterministic multi-dimensional weighted formulation:

$$SVI_{\text{raw}} = \frac{\sum_{i=1}^{10} w_i \cdot D_i}{\sum_{i=1}^{10} w_i}$$

Where:
- $D_i \in [0, 100]$ is the normalized score for dimension $i$.
- $w_i$ is the configurable dimension weight.

### Configurable Weights (`Settings`):
| Dimension ($D_i$) | Weight ($w_i$) | Primary Input Modalities | Key Indicators |
|---|---|---|---|
| **`IMMEDIATE_SAFETY`** | `0.25` | Narrative, Questionnaire, Alerts | Active danger, armed confrontation, home unsafe, stalking |
| **`CRISIS_INDICATORS`** | `0.20` | Contextual NLP, Questionnaire | Direct self-harm ideation, feeling unable to continue |
| **`EMOTIONAL_DISTRESS`** | `0.15` | Text Sentiment, Prosody, Check-in | Severe anxiety, somatic panic, grief, helplessness |
| **`THREAT_INTIMIDATION`** | `0.15` | Text Narrative, Structured Q | Coercion to withdraw case, retaliation fear, witness threat |
| **`SOCIAL_VULNERABILITY`**| `0.10` | Questionnaire, Demographics | Social isolation, community boycott, absence of trusted peers |
| **`FUNCTIONAL_IMPACT`** | `0.05` | Adaptive Questionnaire | Sleep loss, appetite disruption, inability to attend work/court |
| **`SUPPORT_AVAILABILITY`**| `0.05` | Case Records, Questionnaire | Lack of legal counsel, lack of protection, family deficit |
| **`ENGAGEMENT_CHANGE`** | `0.02` | Interaction Metadata | Participation pacing, response length, refusal frequency |
| **`SPEECH_SIGNALS`** | `0.01` | Audio Prosody Engine | Pacing delta (WPM), pause ratio change vs. personal baseline |
| **`LONGITUDINAL_CHANGE`**| `0.02` | Assessment History | Velocity of score change ($\Delta SVI$) across prior sessions |

---

## 2. Configurable Risk Thresholds

Risk categories are mapped dynamically from the composite score:
$$\text{Category} = \begin{cases} 
\text{CRITICAL} & \text{if } SVI \ge 75.0 \text{ or Hard Safety Override} \\
\text{HIGH} & \text{if } 50.0 \le SVI < 75.0 \\
\text{MODERATE} & \text{if } 25.0 \le SVI < 50.0 \\
\text{LOW} & \text{if } 0.0 \le SVI < 25.0 
\end{cases}$$

Thresholds are decoupled from the code logic and configured in `app/core/config.py`:
- `SVI_THRESHOLD_LOW = 24.0`
- `SVI_THRESHOLD_MODERATE = 25.0`
- `SVI_THRESHOLD_HIGH = 50.0`
- `SVI_THRESHOLD_CRITICAL = 75.0`

---

## 3. Hard Safety Overrides

To prevent dangerous signals from being averaged away by lower subscores, deterministic hard overrides enforce a minimum risk level of `CRITICAL` ($SVI \ge 78.5$):

1. **Acute Self-Harm / Crisis**: Contextual detection of explicit intent to self-harm or end one's life.
2. **Imminent Physical Danger**: Armed confrontation, attack in progress, or immediate peril near residence.
3. **Confinement or Severe Child Peril**: Forced unlawful confinement or child safety risk.

When a hard override triggers:
- `hard_override_triggered = True`
- `hard_override_reason` details the exact statutory cause.
- `human_review_required = True`
- Immediate dispatch recommendations: `EMERGENCY_SUPPORT` and `HUMAN_REVIEW`.

---

## 4. Contradiction Detection

Complainants coping with trauma may provide contradictory statements across modalities (e.g. marking *"Yes, completely safe"* on a structured form while typing *"I am terrified to go home"* in narrative chat).

The Contradiction Engine detects these discrepancies:
- Flags `contradictions_detected = True` with a list of `SVIContradiction` items.
- Decreases confidence score by $0.15$.
- Sets `human_review_required = True`.
- **Ethical Safeguard**: The system **never guesses** which statement is true; it flags the discrepancy for a human caseworker to clarify with empathy.

---

## 5. Personal Baseline vs. Universal Voice Stereotypes

Universal acoustic emotion models often fail or introduce demographic bias when applied to diverse linguistic groups. SAATHI avoids universal acoustic labeling:
- A `BaselineProfile` records the complainant's individual speech baseline (`speech_rate_wpm`, `pause_ratio`, `pitch_variance`).
- Subsequent assessments calculate personal deviations:
  $$\Delta \text{WPM} = |\text{WPM}_{\text{current}} - \text{WPM}_{\text{baseline}}|$$
  $$\Delta \text{Pause} = |\text{Pause}_{\text{current}} - \text{Pause}_{\text{baseline}}|$$
- Labeled strictly as a **"prosodic change signal"** rather than "trauma detected".

---

## 6. Longitudinal Trajectory & Escalation Alerts

Risk is tracked across historical interactions:
- $\Delta SVI = SVI_{\text{current}} - SVI_{\text{previous}}$
- **`ESCALATING`**: $\Delta SVI > 12.0$ points $\longrightarrow$ triggers `RISK_ESCALATION` alert.
- **`WORSENING`**: $4.0 < \Delta SVI \le 12.0$ points.
- **`STABLE`**: $-5.0 \le \Delta SVI \le 4.0$ points.
- **`IMPROVING`**: $\Delta SVI < -5.0$ points (indicates positive intervention response).

---

## 7. Model Versioning & Human Override Audit Trail

- Every assessment persists `model_version`, `rule_version`, and `prompt_version`.
- Authorized caseworkers can review and adjust scores via `POST /api/v1/svi/{assessment_id}/human-review`.
- Overrides never erase the original AI calculation; both original and adjusted scores are preserved with reviewer credentials, timestamps, and professional justification notes.
