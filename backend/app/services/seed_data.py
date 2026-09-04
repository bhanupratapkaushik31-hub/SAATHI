import datetime
from sqlalchemy.orm import Session
from app.models import (
    User, Victim, Case, Consent, AssessmentSession, AssessmentResponse,
    Indicator, VoiceFeature, ProtectiveFactor, RiskScore, RiskExplanation,
    Alert, Intervention, CaseEvent, MockNHAACase
)
from app.services.explainability_engine import explainability_engine

def seed_database(db: Session):
    """
    Seeds database with 10 realistic fictional benchmark cases representing
    the complete operational spectrum required for SIH Problem Statement 26094.
    """
    from app.database import Base, engine
    Base.metadata.create_all(bind=engine)

    # Check if already seeded
    if db.query(User).first():
        return

    now = datetime.datetime.utcnow()

    # 1. System Users
    users = [
        User(username="counsellor", hashed_password="pbkdf2_sha256$mockhash$counsellor123", role="COUNSELLOR", full_name="Dr. Sunita Sharma", district="Varanasi", state="Uttar Pradesh"),
        User(username="district_officer", hashed_password="pbkdf2_sha256$mockhash$officer123", role="DISTRICT_OFFICER", full_name="Rajesh Kumar (SDM)", district="Varanasi", state="Uttar Pradesh"),
        User(username="state_authority", hashed_password="pbkdf2_sha256$mockhash$state123", role="STATE_AUTHORITY", full_name="Pooja Verma (Joint Secy)", district="Lucknow", state="Uttar Pradesh"),
        User(username="admin", hashed_password="pbkdf2_sha256$mockhash$admin123", role="ADMIN", full_name="National Tech Administrator", district="New Delhi", state="Delhi"),
        User(username="victim", hashed_password="pbkdf2_sha256$mockhash$victim123", role="VICTIM", full_name="Complainant User", district="Varanasi", state="Uttar Pradesh")
    ]
    for u in users:
        db.add(u)
    db.commit()

    # 2. Benchmark Case Definitions
    benchmark_cases = [
        {
            "id": 1,
            "case_number": "CASE-10101",
            "name": "Complainant Anonymized A",
            "incident": "Caste-based verbal abuse & land encroachment",
            "stage": "INVESTIGATION",
            "scores": [22.0, 24.0, 21.0],
            "category": "LOW",
            "direction": "STABLE",
            "quote": "Panchayat mein baat chal rahi hai, abhi koi nayi pareshani nahi hai.",
            "indicators": [("PSYCHOLOGICAL", "mild_worry", 0.3, "LOW")],
            "protective": ["Family residing together", "Village elders mediating"],
            "has_threat": False
        },
        {
            "id": 2,
            "case_number": "CASE-10202",
            "name": "Complainant Anonymized B",
            "incident": "Physical assault & obstruction of public way",
            "stage": "INVESTIGATION",
            "scores": [45.0, 48.0, 46.0],
            "category": "MODERATE",
            "direction": "STABLE",
            "quote": "Thoda darr rehta hai shaam ko, par ghar ke log saath rehte hain.",
            "indicators": [("SAFETY", "fear_reported", 0.6, "MODERATE"), ("PSYCHOLOGICAL", "sleep_disturbance", 0.5, "LOW")],
            "protective": ["Strong family support", "Local legal volunteer assigned"],
            "has_threat": False
        },
        {
            "id": 3,
            "case_number": "CASE-10303",
            "name": "Complainant Anonymized C",
            "incident": "Social boycott & denial of water access",
            "stage": "COURT_TRIAL",
            "scores": [40.0, 52.0, 68.0],
            "category": "HIGH",
            "direction": "RISING",
            "quote": "Gaon wale abhi bhi baat nahi kar rahe, ration lene mein dikkat ho rahi hai.",
            "indicators": [("SOCIAL", "social_isolation", 0.85, "HIGH"), ("PSYCHOLOGICAL", "hopelessness_indicator", 0.7, "MODERATE")],
            "protective": ["District legal aid panel in touch"],
            "has_threat": False
        },
        {
            # Signature SIH Demo Case
            "id": 4,
            "case_number": "CASE-20481",
            "name": "Complainant Anonymized D (R. Kumar)",
            "incident": "Severe physical assault, intimidation & witness coercion",
            "stage": "COURT_TRIAL",
            "scores": [42.0, 51.0, 66.0, 78.5],
            "category": "CRITICAL",
            "direction": "ESCALATING",
            "quote": "Mujhe abhi bhi bahut darr lagta hai aur kal mujhe phir se threaten kiya gaya.",
            "indicators": [
                ("SAFETY", "fear_reported", 0.9, "HIGH"),
                ("SAFETY", "intimidation_disclosure", 0.95, "HIGH"),
                ("SAFETY", "recent_threat_escalation", 1.0, "HIGH"),
                ("PSYCHOLOGICAL", "sleep_disturbance", 0.75, "MODERATE")
            ],
            "protective": ["Eldest brother stays at home at night"],
            "has_threat": True
        },
        {
            "id": 5,
            "case_number": "CASE-10505",
            "name": "Complainant Anonymized E",
            "incident": "Workplace harassment & caste slurs",
            "stage": "COMPLAINT_REGISTERED",
            "scores": [62.0, 65.0],
            "category": "HIGH",
            "direction": "STABLE",
            "quote": "Mujhe baar baar purani ghatna yaad aati hai, bilkul neend nahi aati.",
            "indicators": [("PSYCHOLOGICAL", "sleep_disturbance", 0.85, "HIGH"), ("PSYCHOLOGICAL", "severe_anxiety", 0.8, "HIGH")],
            "protective": ["Safe private rental flat", "Employed elsewhere"],
            "has_threat": False
        },
        {
            "id": 6,
            "case_number": "CASE-10606",
            "name": "Complainant Anonymized F",
            "incident": "Witness in ongoing atrocity trial",
            "stage": "COURT_TRIAL",
            "scores": [48.0, 72.0],
            "category": "HIGH",
            "direction": "RISING",
            "quote": "Court peshi se pehle gaadi se peechha kiya gaya tha.",
            "indicators": [("SAFETY", "intimidation_disclosure", 0.95, "HIGH"), ("SAFETY", "recent_threat_escalation", 0.9, "HIGH")],
            "protective": ["DLSA Advocate connected"],
            "has_threat": True
        },
        {
            "id": 7,
            "case_number": "CASE-10707",
            "name": "Complainant Anonymized G",
            "incident": "Vandalism of home & agricultural damage",
            "stage": "COMPENSATION",
            "scores": [58.0, 54.0],
            "category": "MODERATE",
            "direction": "IMPROVING",
            "quote": "Muawza milne ka prastav aaya hai, padosi bhi ab madad kar rahe hain.",
            "indicators": [("PSYCHOLOGICAL", "mild_worry", 0.5, "MODERATE")],
            "protective": ["Community support intact", "Police patrolling active"],
            "has_threat": False
        },
        {
            "id": 8,
            "case_number": "CASE-10808",
            "name": "Complainant Anonymized H",
            "incident": "Threat of eviction",
            "stage": "INVESTIGATION",
            "scores": [45.0],
            "category": "MODERATE",
            "direction": "STABLE",
            "quote": "Mujhe abhi zyada baat nahi karni.",
            "indicators": [("SAFETY", "hesitation_noted", 0.5, "LOW")],
            "protective": [],
            "has_threat": False
        },
        {
            "id": 9,
            "case_number": "CASE-10909",
            "name": "Complainant Anonymized I",
            "incident": "Displacement from native settlement",
            "stage": "REHABILITATION",
            "scores": [46.0, 58.0, 71.0],
            "category": "HIGH",
            "direction": "ESCALATING",
            "quote": "Koi sarkari sahayata abhi tak nahi mili, aashray sthal bhi chhut gaya.",
            "indicators": [("SOCIAL", "social_isolation", 0.9, "HIGH"), ("PSYCHOLOGICAL", "hopelessness_indicator", 0.85, "HIGH")],
            "protective": [],
            "has_threat": False
        },
        {
            "id": 10,
            "case_number": "CASE-11010",
            "name": "Complainant Anonymized J",
            "incident": "Verbal intimidation & caste harassment",
            "stage": "REHABILITATION",
            "scores": [75.0, 62.0, 48.0, 32.0],
            "category": "LOW",
            "direction": "IMPROVING",
            "quote": "Counsellor mam se baat karne ke baad kafi shanti mili aur police ne bhi security di.",
            "indicators": [("PSYCHOLOGICAL", "mild_worry", 0.3, "LOW")],
            "protective": ["Regular counselling completed", "Police protection order issued"],
            "has_threat": False
        }
    ]

    for case_data in benchmark_cases:
        # Create Victim
        victim = Victim(
            external_ref_id=f"VIC-REF-{case_data['id']:04d}",
            anonymized_name=case_data["name"],
            phone_hash=f"hash_98765432{case_data['id']:02d}",
            preferred_language="hi",
            district="Varanasi",
            state="Uttar Pradesh",
            created_at=now - datetime.timedelta(days=60)
        )
        db.add(victim)
        db.flush()

        # Create Case
        case = Case(
            case_number=case_data["case_number"],
            victim_id=victim.id,
            incident_type=case_data["incident"],
            case_stage=case_data["stage"],
            nhaa_reference_id=f"NHAA-14566-2024-{case_data['id']:04d}",
            police_station="Cantt PS",
            fir_number=f"FIR/{case_data['id']*47}/2024",
            is_active=True,
            created_at=now - datetime.timedelta(days=50)
        )
        db.add(case)
        db.flush()

        # Create Consent
        consent = Consent(
            victim_id=victim.id,
            case_id=case.id,
            purpose="Victim Well-being Monitoring and Support Decision Assistance",
            version="v1.2-trauma-informed",
            status="GRANTED",
            channel="VOICE" if case_data["id"] == 4 else "WEB",
            language="hi",
            granted_at=now - datetime.timedelta(days=48)
        )
        db.add(consent)

        # Mock NHAA Link
        nhaa_entry = MockNHAACase(
            case_id=case.id,
            nhaa_ticket_id=case.nhaa_reference_id,
            caller_category="Victim/Complainant",
            registration_date=now - datetime.timedelta(days=55),
            grievance_summary=f"Grievance regarding {case_data['incident']} filed under PoA Act.",
            status="ACTIVE"
        )
        db.add(nhaa_entry)

        # Create Assessment Sessions (Longitudinal Trajectory)
        session_dates = [
            now - datetime.timedelta(days=45),
            now - datetime.timedelta(days=30),
            now - datetime.timedelta(days=15),
            now - datetime.timedelta(days=1)
        ]

        scores = case_data["scores"]
        for s_idx, score_val in enumerate(scores):
            session_date = session_dates[len(session_dates) - len(scores) + s_idx]
            session = AssessmentSession(
                case_id=case.id,
                session_number=s_idx + 1,
                channel="VOICE" if case_data["id"] == 4 else "WEB",
                language="hi",
                status="COMPLETED",
                started_at=session_date,
                completed_at=session_date + datetime.timedelta(minutes=7)
            )
            db.add(session)
            db.flush()

            # Voice Feature
            vf = VoiceFeature(
                session_id=session.id,
                speech_rate_wpm=108.0 if case_data["has_threat"] else 125.0,
                pause_ratio=0.34 if case_data["has_threat"] else 0.20,
                response_latency_sec=2.2 if case_data["has_threat"] else 1.1,
                pitch_variance=23.4 if case_data["has_threat"] else 14.8,
                energy_variance=0.18,
                hesitation_count=4 if case_data["has_threat"] else 1,
                confidence="HIGH"
            )
            db.add(vf)

            # Indicators (for final session)
            ind_objs = []
            if s_idx == len(scores) - 1:
                for dom, name, val, conf in case_data["indicators"]:
                    ind = Indicator(
                        session_id=session.id,
                        domain=dom,
                        indicator_name=name,
                        value=val,
                        confidence=conf,
                        source_type="VOICE" if case_data["id"] == 4 else "TEXT",
                        quote=case_data["quote"],
                        timestamp=session_date
                    )
                    db.add(ind)
                    ind_objs.append({
                        "domain": dom,
                        "indicator_name": name,
                        "value": val,
                        "confidence": conf,
                        "source_type": "VOICE_TRANSCRIPT",
                        "quote": case_data["quote"],
                        "timestamp": session_date.strftime("%Y-%m-%d %H:%M")
                    })

                # Protective Factors
                for pf_text in case_data["protective"]:
                    pf = ProtectiveFactor(
                        session_id=session.id,
                        factor_name=pf_text.split()[0].lower(),
                        description=pf_text,
                        confidence="HIGH"
                    )
                    db.add(pf)

            # Calculate Subscores
            safety_sub = 85.0 if case_data["has_threat"] else 25.0
            psy_sub = 72.0 if score_val > 60 else 35.0
            soc_sub = 65.0 if "isolation" in str(case_data["indicators"]) else 30.0
            func_sub = 55.0 if score_val > 50 else 25.0

            r_score = RiskScore(
                case_id=case.id,
                session_id=session.id,
                overall_score=score_val,
                risk_category=case_data["category"] if s_idx == len(scores) - 1 else ("MODERATE" if score_val >= 35 else "LOW"),
                direction=case_data["direction"] if s_idx == len(scores) - 1 else "STABLE",
                confidence="HIGH",
                completeness_pct=92.0 if case_data["id"] != 8 else 45.0,
                psychological_subscore=psy_sub,
                safety_subscore=safety_sub,
                social_subscore=soc_sub,
                functional_subscore=func_sub,
                contextual_subscore=70.0,
                protective_subscore=55.0 if case_data["protective"] else 20.0,
                calculated_at=session_date
            )
            db.add(r_score)
            db.flush()

            # Explanation for the latest session
            if s_idx == len(scores) - 1:
                what_changed = explainability_engine.generate_what_changed(
                    ind_objs,
                    [],
                    [{"factor_name": p, "description": p} for p in case_data["protective"]]
                )
                why_now = explainability_engine.generate_why_now(
                    score_val,
                    case_data["category"],
                    ind_objs,
                    case_data["stage"],
                    rate_of_change=score_val - scores[-2] if len(scores) > 1 else 0.0
                )
                what_was_heard = explainability_engine.generate_what_was_heard(ind_objs)
                what_is_unknown = explainability_engine.generate_what_is_unknown(
                    ["SAFETY", "PSYCHOLOGICAL", "SOCIAL"] if case_data["id"] != 8 else ["SAFETY"],
                    [] if case_data["id"] != 8 else ["PSYCHOLOGICAL", "SOCIAL", "SELF_HARM_SCREEN"]
                )
                prov_graph = explainability_engine.generate_provenance_graph(ind_objs, case_data["category"])

                rexp = RiskExplanation(
                    risk_score_id=r_score.id,
                    what_changed_json=what_changed,
                    why_now_json=why_now,
                    what_was_heard_json=what_was_heard,
                    what_is_unknown_json=what_is_unknown,
                    provenance_graph_json=prov_graph
                )
                db.add(rexp)

                # Alert generation for High and Critical cases
                if case_data["category"] in ["HIGH", "CRITICAL"]:
                    priority = "RED" if case_data["category"] == "CRITICAL" else "ORANGE"
                    alert = Alert(
                        case_id=case.id,
                        risk_score_id=r_score.id,
                        priority=priority,
                        title=f"{priority} Priority Alert: Intimidation Escalation in {case.case_number}",
                        description=f"Vulnerability elevated to {score_val:.1f} ({case_data['category']}). Direct intimidation disclosure recorded.",
                        is_escalating=(case_data["direction"] == "ESCALATING"),
                        is_acknowledged=False
                    )
                    db.add(alert)
                    db.flush()

                    # Create Pending Intervention
                    intervention = Intervention(
                        case_id=case.id,
                        alert_id=alert.id,
                        support_type="SAFETY_PROTECTION" if case_data["has_threat"] else "COUNSELLING",
                        status="NEW",
                        sla_target_hours=4 if priority == "RED" else 12,
                        assigned_to="Trauma Counsellor Duty Desk",
                        assigned_at=now - datetime.timedelta(hours=2)
                    )
                    db.add(intervention)

        # Add Timeline Events
        db.add(CaseEvent(case_id=case.id, event_type="COMPLAINT", title="Grievance Registered", description="Filed via NHAA 14566 helpline.", occurred_at=now - datetime.timedelta(days=50)))
        db.add(CaseEvent(case_id=case.id, event_type="INVESTIGATION", title="FIR Lodged", description=f"Registered at Cantt PS under {case.fir_number}.", occurred_at=now - datetime.timedelta(days=44)))
        if case_data["has_threat"]:
            db.add(CaseEvent(case_id=case.id, event_type="THREAT_REPORTED", title="Intimidation Incident", description="Accused associates issued warning against court testimony.", occurred_at=now - datetime.timedelta(days=2)))

    db.commit()
