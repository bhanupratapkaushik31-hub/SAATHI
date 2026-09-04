# AI Models & Risk Formulation: SAATHI

## 1. Mathematical Risk Formulation (SVI)

The **Saathi Vulnerability Index (SVI)** is a continuous composite metric normalized between $0.0$ and $100.0$:

$$\text{SVI} = \max\left(0, \min\left(100, \sum_{d \in D} w_d \cdot S_d - \Delta_{\text{protective}}\right)\right)$$

Where domain dimensions $D$ and their calibrated weights $w_d$ are:
- **Safety Vulnerability ($S_{\text{safe}}$)**: $w_{\text{safe}} = 0.35$ (Physical threats and intimidation carry highest weight).
- **Psychological Distress ($S_{\text{psy}}$)**: $w_{\text{psy}} = 0.25$ (Sleep disturbance, intrusive memories, cognitive hopelessness).
- **Social Vulnerability ($S_{\text{soc}}$)**: $w_{\text{soc}} = 0.15$ (Community ostracization, isolation).
- **Functional Impairment ($S_{\text{func}}$)**: $w_{\text{func}} = 0.15$ (Inability to work or leave home).
- **Case Stage Context ($S_{\text{ctx}}$)**: $w_{\text{ctx}} = 0.10$ (Active court trial carries higher stress than post-compensation phase).
- **Protective Offset ($\Delta_{\text{protective}}$)**: Up to $-15.0$ points discount when family support or secure shelter is verified.

### Risk Tiers:
- **LOW**: $0.0 \le \text{SVI} < 35.0$ (Routine check-in, 14–30 day interval).
- **MODERATE**: $35.0 \le \text{SVI} < 60.0$ (Active monitoring, 7–10 day interval).
- **HIGH**: $60.0 \le \text{SVI} < 80.0$ (Priority human review, 12h SLA).
- **CRITICAL**: $80.0 \le \text{SVI} \le 100.0$ (Immediate human safety review, 4h SLA).

---

## 2. Trajectory Direction & Escalation Watch

Trajectory direction is computed by measuring the first derivative (velocity) between the current score and the moving historical baseline:

$$\Delta_{\text{velocity}} = \text{SVI}_t - \text{SVI}_{t-1}$$

- **ESCALATING**: $\Delta_{\text{velocity}} > +12.0$ points OR 3 consecutive elevations $\rightarrow$ Triggers **Escalating Watch**.
- **RISING**: $+4.0 < \Delta_{\text{velocity}} \le +12.0$ points.
- **STABLE**: $-5.0 \le \Delta_{\text{velocity}} \le +4.0$ points.
- **IMPROVING**: $\Delta_{\text{velocity}} < -5.0$ points.

---

## 3. Multilingual AI Perception Models

| Capability | Recommended Open-Source Model | Supported Formats | Fallback Strategy |
|---|---|---|---|
| **Speech Recognition (ASR)** | AI4Bharat IndicConformer / Whisper Small | WAV, WebM, PCM Audio | Web Speech API & Mock Fallback |
| **Language Identification** | AI4Bharat IndicLID | Audio / Text Utterance | Lexical Regex Matcher |
| **Translation** | AI4Bharat IndicTrans2 | 22 Scheduled Indian Languages | Bilingual Lexicon Dictionary |
| **Speech Synthesis (TTS)** | AI4Bharat Indic-TTS / eSpeak | Audio MP3 / Streaming | Audio cue fallback |
| **Semantic NLP** | Qwen 2.5 / Llama-3-8B / SentenceTransformers | Multilingual Embeddings | Rule-Based Trauma Pattern Parser |

---

## 4. Voice Feature Prosodic Analysis

Acoustic prosodic features are extracted from audio waveforms:
- **Speech Rate (WPM)**: Normal ranges between 110–140 WPM. Marked slowing or rapid agitation correlates with heightened emotional distress.
- **Pause Duration Ratio**: Ratio of unvoiced silent intervals relative to total utterance duration ($0.0 - 1.0$). Elevated ratios indicate hesitation or anxiety.
- **Pitch Variance Proxy ($F_0$ Variance)**: Vocal frequency tremor proxy ($15–30\text{ Hz}$). Heightened variance correlates with acute fear response.

> **Clinical Disclaimer**: Acoustic signals provide supporting behavioral context regarding emotional arousal. They do not constitute diagnostic medical or psychiatric findings.
