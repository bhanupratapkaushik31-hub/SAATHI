# SAATHI (साथी)
### AI-Powered Real-Time Stress Assessment, Dynamic Mental Health Monitoring & Distress Prediction Platform for Victims of Atrocities

> **Primary SIH Problem Statement**: **26093** — *Real-Time / First-Contact Stress & Trauma Assessment & Immediate Triage*  
> **Longitudinal Continuous Core**: **26094** — *Continuous Longitudinal Mental Health Monitoring & Distress Prediction*  
> **Target Beneficiaries**: Complainants and victims under the SC/ST (Prevention of Atrocities) Act, 1989 and allied statutory protection frameworks.

---

## 1. Executive Summary & Superset Architecture

Victims of atrocities face severe acute trauma during first contact and prolonged psychological distress throughout legal proceedings. Conventional grievance portals focus purely on complaint registration, leaving an urgent gap in **immediate first-contact triage** and **longitudinal post-incident well-being tracking**.

**SAATHI (साथी)** resolves both challenges in a unified, trauma-informed superset platform:

```
                  ┌─────────────────────────────────────────────────────────────┐
                  │          PS 26093: REAL-TIME FIRST-CONTACT TRIAGE           │
                  └──────────────────────────────┬──────────────────────────────┘
                                                 │
      ┌──────────────────────────────────────────┴──────────────────────────────┐
      │ Channels: NHAA (14566), Voice Portal, IVRS, Web Chat, Mobile App        │
      │ Multimodal Inputs: Acoustic Prosody + Semantic Narrative + Disclosures  │
      │ Sub-Second Evaluation: SVI Score (0–100) + 4 Dimension Sub-Scores       │
      │ Deterministic Crisis Override: Immediate 112/14416/14566 Safety Lock    │
      │ Explainability: 4-Quadrant Causal Tree (Heard / Changed / Why / Unknown)│
      │ Immediate Response: Police Escort, Tele-MANAS PFA, DLSA Legal Aid (1h)  │
      └──────────────────────────────────────────┬──────────────────────────────┘
                                                 │ Day 0 Baseline Handoff
                                                 ▼
                  ┌─────────────────────────────────────────────────────────────┐
                  │       PS 26094: DYNAMIC LONGITUDINAL MONITORING             │
                  └──────────────────────────────┬──────────────────────────────┘
                                                 │
      ┌──────────────────────────────────────────┴──────────────────────────────┐
      │ Continuous Check-ins (Day 1 → Day 14 → Day 30 → Day 90)                 │
      │ Differential Delta Analysis vs Personal Baseline SVI                    │
      │ Early Warning Score (EWS) & Distress Velocity Escalation Watch          │
      │ Multi-Tier Dashboards: Counsellor Desk, District, State (UP), National  │
      │ Closed-Loop Interventions & Institutional Resource Forecasting          │
      └─────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Problem Statement Coverage Matrix

| Capability Area | PS 26093 (First Contact) | PS 26094 (Longitudinal) | Implementation in SAATHI |
|---|:---:|:---:|---|
| **Intake Channels** | Primary First-Contact | Multi-Session Monitoring | 8 Channels (`NHAA`, `PORTAL`, `IVRS`, `VOICE`, `CHATBOT`, `MOBILE_APP`, `COUNSELLOR_KIOSK`, `OFFLINE_SYNC`) |
| **Acoustic Analytics** | Pitch, jitter, shimmer, pause ratio | Trajectory velocity shift | Behavioral indicators strictly framed as contextual, never standalone medical diagnoses |
| **SVI Engine (0–100)** | Instant baseline score | Ongoing trend delta | Distress (30%), Safety (30%), Intimidation (25%), Vulnerability (15%) |
| **Crisis Override** | Bypasses questioning | Escalates to tier-1 alert | Deterministic bypass on suicide or acute armed peril $\rightarrow$ 112/14416/14566 |
| **Explainability** | 4-Quadrant Causal Tree | Provenance Graph + Timeline | Full audit trail: *What Was Heard?*, *What Changed?*, *Why Now?*, *What Is Unknown?* |
| **Interventions** | 1h–4h SLA Emergency Triage | Closed-loop tracking | Multi-agency dispatch: Police Station, Tele-MANAS, DLSA Legal Aid, DMHP |
| **Command Portals** | Counsellor Intake Desk | Multi-Tier Analytics | Filter by First-Contact queue vs Priority queue with live SLA timers |

---

## 3. Ethical & Public Health Safeguards

1. **Contextual Decision Support Only**: SAATHI is an authorized decision-support tool. It **never** issues automated psychiatric or clinical diagnoses. Licensed human psychologists, counsellors, and magistrates retain sole intervention authority.
2. **Contextual Behavioral Indicators**: Voice and acoustic cues (tremors, pauses, pitch variance) are processed strictly as contextual distress indicators to prioritize response queues, never as standalone clinical markers.
3. **Trauma-Informed Interaction**: Questionnaires provide non-judgmental wording with full "Skip" and "Prefer not to answer" options to prevent retraumatization.
4. **Zero-Retention Audio Privacy**: Audio streams are processed in memory and discarded immediately unless explicit, revocable complainant consent is granted.
5. **Deterministic Crisis Override**: Detection of self-harm ideation or imminent lethal peril immediately halts non-critical questioning and connects callers to 112 (Police), 14416 (Tele-MANAS), and 14566 (NHAA).

---

## 4. Technology Stack

- **Backend**: Python 3.11, FastAPI, SQLAlchemy ORM, Pydantic v2, Python-Jose (JWT), SQLite (zero-dependency development) / PostgreSQL (production).
- **AI & NLP**: Multilingual semantic extraction (Hindi, Hinglish, English), local rule-based regex pipelines, and provider abstraction supporting Ollama/Qwen, AI4Bharat (IndicConformer, IndicLID, IndicTrans2), and HuggingFace Whisper.
- **Voice Signal Extraction**: Acoustic prosody feature extractor (speech rate WPM, pause ratio, response latency, pitch variance proxy, energy variance).
- **Frontend**: React 18, TypeScript (strict compilation), Tailwind CSS, Lucide Icons, Recharts.
- **Testing**: Pytest (140+ unit and integration tests), Vite TypeScript production bundle check.

---

## 5. Quick Start (Local Development)

### Prerequisites:
- Python 3.11+
- Node.js 18+ and npm

### 1. Backend Setup:
```powershell
cd backend
pip install -r requirements.txt
```

**Run Backend API:**
```powershell
$env:PYTHONPATH="."
python -m uvicorn app.main:app --reload --port 8000
```
- Swagger API Docs: `http://localhost:8000/docs`
- Redoc Documentation: `http://localhost:8000/redoc`

### 2. Frontend Setup:
```powershell
cd frontend
npm install
npm run dev
```
- Live Web Application: `http://localhost:5173`

### 3. Run Test Suite:
```powershell
# Backend Test Suite (140+ Tests Passing)
$env:PYTHONPATH="backend"
python -m pytest tests/ -v

# Frontend Production Verification
cd frontend
npm run build
```

---

## 6. Live Evaluator Demo Scenarios (Demo Center)

Access the **SIH Evaluator Demo Center** via the portal navigation:

### PS 26093 First-Contact Benchmarks:
1. **Scenario A (Routine Portal Intake)**: Complainant reports feeling safe and supported. SVI: ~20.0 (Low). Scheduled counsellor follow-up.
2. **Scenario B (High Distress Voice Intake)**: Acoustic tremors, sobbing tone, and insomnia reported via phone helpline. SVI: ~68.0 (High). Tele-MANAS PFA dispatched (1h SLA).
3. **Scenario C (Witness Intimidation & Coercion)**: Accused affiliates visited residence demanding FIR withdrawal (*"Mujhe abhi bhi bahut darr lagta hai..."*). SVI: ~82.0 (Critical). Witness Protection and Police Escort dispatched.
4. **Scenario D (Acute Crisis Safety Override)**: Explicit self-harm declaration. Diagnostic questioning bypasses immediately. Deterministic safety lock surfaces 112, 14416, and 14566 emergency dispatch.

### PS 26094 Longitudinal Trajectory Demo:
- **14-Day Trajectory Escalation**: Follow `CASE-20481` (Sunita Devi) as social boycott triggers acute distress velocity spikes (+27.5 pts), Early Warning alerts, counsellor SLA tracking, and post-intervention stabilization.

