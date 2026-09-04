# API Reference: SAATHI REST Gateway

Base URL: `http://localhost:8000/api`  
Interactive OpenAPI / Swagger UI: `http://localhost:8000/docs`

---

## 1. Authentication (`/auth`)

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/auth/login` | Authenticate system user (Counsellor, District Officer, Admin); returns JWT token. |
| `GET` | `/auth/me` | Fetch active user profile and jurisdictional metadata. |

---

## 2. Cases & Longitudinal Trajectory (`/cases`)

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/cases` | List monitored cases with latest SVI score, risk tier, and trajectory flags. |
| `GET` | `/cases/{id}` | Retrieve comprehensive case profile, active interventions, and timeline events. |
| `GET` | `/cases/{id}/trajectory` | Fetch historical longitudinal data points across weeks and months. |
| `GET` | `/cases/{id}/explanation` | Fetch signature explainability payload (What Changed, Why Now, What Was Heard, What Is Unknown, Provenance Graph). |

---

## 3. Assessments (`/assessments`)

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/assessments/questions` | Retrieve controlled, trauma-informed question catalog in Hindi & English. |
| `POST` | `/assessments/start` | Initialize check-in session and verify victim consent. |
| `POST` | `/assessments/{session_id}/answer` | Submit voice/text response, extract structured indicators, trigger safety filters. |
| `POST` | `/assessments/{session_id}/complete` | Finalize session, calculate SVI score, generate explainability artifacts, dispatch alerts. |

---

## 4. Voice Assistant & Multilingual (`/voice`)

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/voice/transcribe` | Transcribe speech audio with language identification. |
| `POST` | `/voice/analyze-features` | Extract prosodic voice features (speech rate, pause ratio, pitch variance). |
| `POST` | `/voice/nlp-extract` | Extract structured trauma-informed indicators from raw utterance. |
| `POST` | `/voice/translate` | Translate text between Indian languages and English. |

---

## 5. Alerts & Interventions (`/alerts`, `/interventions`)

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/alerts` | List unacknowledged priority alerts. |
| `POST` | `/alerts/{id}/acknowledge` | Acknowledge alert, logging SLA response timestamp. |
| `GET` | `/interventions` | List active support interventions across departments. |
| `PATCH` | `/interventions/{id}` | Update intervention status (`NEW` $\rightarrow$ `ASSIGNED` $\rightarrow$ `RESOLVED`). |
| `POST` | `/interventions/{id}/reassess` | Execute post-support reassessment demonstrating score reduction. |

---

## 6. Dashboards & Analytics (`/dashboard`)

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/dashboard/counsellor` | Fetch real-time triage metrics for counsellor desk. |
| `GET` | `/dashboard/authority` | Fetch aggregated district/state intelligence and Support Demand Forecast. |

---

## 7. Multi-Channel Simulators (`/simulator`)

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/simulator/scenarios/{id}` | Run one of 4 curated SIH demonstration benchmark scenarios. |
| `POST` | `/simulator/ivrs/keypad` | Process telephone keypad entries (1-4) through common risk engine. |
| `POST` | `/simulator/sms/simulate` | Simulate automated SMS check-in dispatch. |
