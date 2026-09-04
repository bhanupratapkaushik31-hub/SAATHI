# SAATHI (सारथी)
### AI-Powered Dynamic Mental Health Monitoring and Distress Prediction System for Victims of Atrocities
**SIH Problem Statement**: 26094 | **Category**: Software SIH Prototype

---

## 1. Project Overview & Core Positioning

Victims and complainants of atrocities often experience prolonged psychological distress arising from intimidation, fear of testifying, social ostracization, legal delays, and rehabilitation challenges. Conventional grievance mechanisms (such as helpline portals) focus primarily on initial complaint registration and legal milestone tracking, leaving a critical gap in the **continuous, longitudinal monitoring of victim psychological well-being and physical safety**.

**SAATHI** bridges this institutional gap by providing an AI-enabled, multilingual, trauma-informed, longitudinal victim well-being intelligence and early-warning platform.

### Ethical & Public Health Safeguards:
- **Decision-Support Only**: SAATHI is **not** an AI therapist or medical diagnostic tool. Human psychologists, trauma counsellors, and administrative authorities remain strictly responsible for assessment and intervention.
- **No Standalone Audio Diagnosis**: The system never claims to diagnose PTSD, major depression, or suicide risk from voice alone. Prosodic signals (speech rate, pitch variance, pause ratio) serve strictly as supporting behavioral context.
- **Trauma-Informed Questioning**: Short, supportive, non-blaming prompts with full "skip" and "prefer not to answer" options, avoiding repeated retraumatizing narrations.
- **Deterministic Crisis Protocol**: Any acute self-harm or imminent physical peril triggers an immediate safety hold, bypassing repetitive questioning and surfacing national emergency pathways (Tele-MANAS **14416**, NHAA **14566**, Emergency Police **112**).

---

## 2. The 9-Stage Central Technical Workflow

$$\text{ASSESS} \longrightarrow \text{MONITOR} \longrightarrow \text{COMPARE} \longrightarrow \text{PREDICT} \longrightarrow \text{EXPLAIN} \longrightarrow \text{PRIORITIZE} \longrightarrow \text{INTERVENE} \longrightarrow \text{TRACK} \longrightarrow \text{REASSESS}$$

1. **ASSESS**: Multimodal periodic interaction (Voice Assistant, Secure Text, or Phone IVRS keypad).
2. **MONITOR**: Ongoing well-being index calculation across consecutive check-ins.
3. **COMPARE**: Differential delta analysis against the victim's individual historical baseline.
4. **PREDICT**: Early Escalation Watch flags accelerating distress velocity prior to acute crisis.
5. **EXPLAIN**: Transparent causal attribution (**WHAT CHANGED?**, **WHY NOW?**, **WHAT WAS HEARD?**, **WHAT IS UNKNOWN?**, and **PROVENANCE GRAPH**).
6. **PRIORITIZE**: Risk categorization (**LOW**, **MODERATE**, **HIGH**, **CRITICAL**) with 4h–48h SLA response timers.
7. **INTERVENE**: Multi-agency support dispatch (Trauma Counselling, Witness Protection, DLSA Legal Aid, Welfare Compensation).
8. **TRACK**: Closed-loop operational workflow: `NEW` $\rightarrow$ `ASSIGNED` $\rightarrow$ `ACKNOWLEDGED` $\rightarrow$ `IN_PROGRESS` $\rightarrow$ `RESOLVED`.
9. **REASSESS**: Scheduled post-support check-in measuring real-world well-being stabilization.

---

## 3. Technology Stack

- **Backend**: Python 3.11, FastAPI, SQLAlchemy, Pydantic v2, Python-Jose (JWT), SQLite (zero-dependency local) / PostgreSQL (production container).
- **AI & NLP Engine**: Multilingual extraction (Hindi, Hinglish, English), regex semantic parsers, provider abstraction supporting local Ollama/Qwen, AI4Bharat (IndicConformer, IndicLID, IndicTrans2), and Cloud APIs.
- **Voice Analytics**: Prosodic & acoustic feature extraction (speech rate wpm, pause ratio, response latency, pitch variance proxy, energy variance).
- **Frontend**: React 18, TypeScript, Tailwind CSS, Lucide Icons, Recharts.
- **Containerization**: Multi-stage Dockerfiles and `docker-compose.yml`.

---

## 4. Quick Start (Local Development)

### Prerequisites:
- Python 3.11+
- Node.js 18+ and npm

### 1. Backend Setup:
```powershell
cd backend
pip install -r requirements.txt
```

**Configure environment:**
```powershell
# Copy the example env file
Copy-Item ..\.env.example .env

# Edit .env and add your HuggingFace API key for real voice transcription:
# HUGGINGFACE_API_KEY=hf_your_token_here
# STT_PROVIDER=huggingface
```

> **Get a free HuggingFace API key:** https://huggingface.co/settings/tokens  
> Select "Read" role, generate token, and paste into `backend/.env`

```powershell
$env:PYTHONPATH="."
python -m uvicorn app.main:app --reload --port 8000
```
*The database automatically creates tables and seeds 10 benchmark cases on first boot!*  
*Swagger API Documentation: http://localhost:8000/docs*

### 2. Frontend Setup:
```powershell
cd frontend
npm install
npm run dev
```
*Frontend runs at: http://localhost:5173*

### 3. Running Backend Tests:
```powershell
$env:PYTHONPATH="backend"
python -m pytest tests/ -v
```

---

## 5. Environment Configuration

### Backend (`backend/.env`)

| Variable | Purpose | Default |
|----------|---------|---------|
| `STT_PROVIDER` | Speech-to-text provider | `mock` |
| `HUGGINGFACE_API_KEY` | Free HF token for real transcription | empty |
| `HUGGINGFACE_STT_MODEL` | HF model to use | `openai/whisper-large-v3-turbo` |
| `TTS_PROVIDER` | Text-to-speech provider | `browser` |
| `AI_MOCK_MODE` | Use mock AI when `true` | `true` |
| `DATABASE_URL` | Database connection | `sqlite:///./saathi.db` |
| `INTEGRATION_MODE` | Government adapter mode | `demo` |

**For real voice transcription:**
1. Get free token from https://huggingface.co/settings/tokens
2. Set `STT_PROVIDER=huggingface`
3. Set `HUGGINGFACE_API_KEY=hf_your_token_here`
4. Restart backend

### Frontend (`frontend/.env`)

| Variable | Purpose | Default |
|----------|---------|---------|
| `VITE_API_URL` | Backend API base URL | `http://localhost:8000/api` |
| `VITE_USE_MOCK` | Use frontend mock data | `false` |

---

## 6. Docker Deployment (One-Command Startup)

```bash
docker compose up --build
```
- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:8000`

---

## 7. Live SIH Demonstration (5-Minute Walkthrough)

Open the **Judge Demo Center** (`/demo`) in the portal to run the curated scenarios:
1. **Scenario 1**: Routine Check-in (Hindi audio $\rightarrow$ SVI 22.0 [LOW] • Stable).
2. **Scenario 2 (Signature)**: Intimidation Escalation in `CASE-20481` (Utterance: *"Mujhe abhi bhi bahut darr lagta hai aur kal mujhe phir se threaten kiya gaya."* $\rightarrow$ SVI 78.5 [CRITICAL] $\rightarrow$ Escalating Watch $\rightarrow$ Priority RED Alert).
3. **Counsellor Deep-Dive**: Inspect the 4 explainability pillars (**WHAT CHANGED?**, **WHY NOW?**, **WHAT WAS HEARD?**, **WHAT IS UNKNOWN?**) and the Provenance Graph.
4. **Closed-Loop Resolution**: Acknowledge SLA, record counselling notes, run reassessment $\rightarrow$ Observe SVI drop to 48.0 (Stabilizing).
5. **Authority Intelligence**: Review regional Support Demand Forecasting for institutional resource planning.
