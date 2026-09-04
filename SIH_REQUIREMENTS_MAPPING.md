# SIH Problem Statement 26094 Requirements Mapping Matrix

| SIH Requirement Clause | Corresponding SAATHI Module / Feature | Implementation Location |
|---|---|---|
| **1. Periodic Interactions with Victims** | Adaptive Well-Being Check-in Wizard | `frontend/src/pages/VictimPortal.tsx`, `backend/app/routers/assessments.py` |
| **2. Support Voice and Text** | Multimodal Interaction (Web Speech API, Mic recorder, silent text input) | `frontend/src/pages/VictimPortal.tsx`, `backend/app/routers/voice_chat.py` |
| **3. Multilingual Indian-Language Interaction** | Hindi, English & Hinglish support with AI4Bharat/IndicTrans2 provider abstraction | `backend/app/services/provider_abstraction.py`, `frontend/src/context/LanguageContext.tsx` |
| **4. Multimodal Signals (Voice, Text, Engagement)** | Acoustic prosody engine (WPM, pause ratio, pitch variance) & NLP indicator extraction | `backend/app/services/voice_engine.py`, `backend/app/services/nlp_engine.py` |
| **5. Identify Fear, Intimidation, Trauma, Distress** | Structured trauma-informed indicator detection with verbatim quote provenance | `backend/app/services/nlp_engine.py`, `backend/app/services/explainability_engine.py` |
| **6. Dynamic Distress / Vulnerability Score** | Transparent 0–100 Saathi Vulnerability Index (SVI) combining multi-dimensional subscores | `backend/app/services/risk_engine.py` |
| **7. Risk Categorization (Low, Moderate, High, Critical)** | Deterministic categorical classification with accessible badges | `backend/app/services/risk_engine.py`, `frontend/src/components/common/RiskBadge.tsx` |
| **8. Longitudinal Trends & Trajectory** | Longitudinal Trajectory Engine tracking velocity across weeks/months | `backend/app/routers/cases.py`, `frontend/src/pages/CounsellorPortal.tsx` |
| **9. Detect Escalation Before Crisis** | Early Escalation Watch trigger based on score acceleration velocity | `backend/app/services/risk_engine.py` |
| **10. Trigger Explainable Alerts** | 4 Explainability Pillars: **WHAT CHANGED?**, **WHY NOW?**, **WHAT WAS HEARD?**, **WHAT IS UNKNOWN?** | `backend/app/services/explainability_engine.py`, `frontend/src/pages/CounsellorPortal.tsx` |
| **11. Recommend Multi-Agency Support** | Multi-department routing (Counselling, Witness Protection, DLSA Legal Aid, Welfare) | `backend/app/services/intervention_engine.py` |
| **12. Counsellor & Authority Dashboards** | Triage queue, case deep-dive, SLA timers, and regional demand forecasting | `frontend/src/pages/CounsellorPortal.tsx`, `frontend/src/pages/AuthorityPortal.tsx` |
| **13. Privacy, Consent & Auditability** | Informed consent, Emergency Safe Exit, role-based data views, tamper-evident audit log | `backend/app/routers/audit.py`, `frontend/src/components/common/SafeExitModal.tsx` |
| **14. Human-in-the-Loop Governance** | All interventions require human counsellor review; AI acts as decision-support | `backend/app/services/safety_engine.py`, `frontend/src/pages/CounsellorPortal.tsx` |
| **15. Integration with NHAA 14566** | Mock National Helpline Against Atrocities (14566) integration adapter | `backend/app/services/mock_nhaa_service.py`, `backend/app/routers/mock_nhaa.py` |
| **16. IVRS & Phone Channels** | Telephone keypad push-button IVRS simulator and automated SMS dispatcher | `frontend/src/pages/IVRSDemoPage.tsx`, `backend/app/routers/simulator.py` |
| **17. Zero External API Dependency Mode** | Out-of-the-box local operation with SQLite, mock providers, and 10 benchmark cases | `backend/app/services/provider_abstraction.py`, `backend/app/services/seed_data.py` |
