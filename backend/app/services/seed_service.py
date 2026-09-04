import datetime
import random
from sqlalchemy.orm import Session
from app.models.models import (
    State, District, User, Victim, Case, Consent, AssessmentSession, AssessmentResponse,
    Indicator, VoiceFeature, ProtectiveFactor, RiskScore, RiskHistory,
    RiskExplanation, Alert, Intervention, CaseEvent, Notification, MockNHAACase
)
from app.core.security import get_password_hash

def seed_database(db: Session):
    """
    Seeds database with states, districts, system users, and 50+ realistic
    synthetic cases across multiple districts for SIH Problem Statement 26094.
    """
    # Check if already seeded
    if db.query(State).first() and db.query(Case).count() >= 50:
        return

    now = datetime.datetime.utcnow()

    # 1. Seed States
    states_data = [
        {"name": "Uttar Pradesh", "code": "UP", "active_cases": 486, "critical_cases": 58, "high_cases": 136, "average_svi": 58.6, "sla_compliance_pct": 93.5},
        {"name": "Bihar", "code": "BR", "active_cases": 312, "critical_cases": 42, "high_cases": 94, "average_svi": 59.2, "sla_compliance_pct": 91.2},
        {"name": "Rajasthan", "code": "RJ", "active_cases": 294, "critical_cases": 31, "high_cases": 88, "average_svi": 54.7, "sla_compliance_pct": 94.1},
        {"name": "Madhya Pradesh", "code": "MP", "active_cases": 338, "critical_cases": 39, "high_cases": 102, "average_svi": 56.3, "sla_compliance_pct": 92.8},
        {"name": "Maharashtra", "code": "MH", "active_cases": 265, "critical_cases": 24, "high_cases": 71, "average_svi": 49.5, "sla_compliance_pct": 95.0}
    ]
    state_objs = {}
    for sd in states_data:
        st = db.query(State).filter(State.name == sd["name"]).first()
        if not st:
            st = State(**sd)
            db.add(st)
            db.commit()
            db.refresh(st)
        state_objs[sd["name"]] = st

    # 2. Seed Districts
    districts_data = [
        {"name": "Varanasi", "state": "Uttar Pradesh", "total_cases": 142, "critical_count": 18, "high_count": 38, "avg_svi": 58.2, "mean_response_hours": 3.8},
        {"name": "Lucknow", "state": "Uttar Pradesh", "total_cases": 168, "critical_count": 14, "high_count": 42, "avg_svi": 54.0, "mean_response_hours": 4.1},
        {"name": "Prayagraj", "state": "Uttar Pradesh", "total_cases": 98, "critical_count": 12, "high_count": 24, "avg_svi": 56.1, "mean_response_hours": 3.6},
        {"name": "Patna", "state": "Bihar", "total_cases": 154, "critical_count": 16, "high_count": 36, "avg_svi": 59.4, "mean_response_hours": 4.2},
        {"name": "Jaipur", "state": "Rajasthan", "total_cases": 132, "critical_count": 10, "high_count": 28, "avg_svi": 53.8, "mean_response_hours": 3.5}
    ]
    district_objs = {}
    for dd in districts_data:
        st = state_objs.get(dd["state"])
        dt = db.query(District).filter(District.name == dd["name"]).first()
        if not dt and st:
            dt = District(
                state_id=st.id,
                name=dd["name"],
                total_cases=dd["total_cases"],
                critical_count=dd["critical_count"],
                high_count=dd["high_count"],
                avg_svi=dd["avg_svi"],
                mean_response_hours=dd["mean_response_hours"]
            )
            db.add(dt)
            db.commit()
            db.refresh(dt)
        district_objs[dd["name"]] = dt

    # 3. Seed System Users (with bcrypt hashed passwords)
    users_to_seed = [
        {"username": "counsellor", "role": "COUNSELLOR", "full_name": "Dr. Sunita Sharma", "district": "Varanasi", "state": "Uttar Pradesh"},
        {"username": "district_officer", "role": "DISTRICT_OFFICER", "full_name": "Rajesh Kumar (SDM)", "district": "Varanasi", "state": "Uttar Pradesh"},
        {"username": "state_officer", "role": "STATE_OFFICER", "full_name": "Pooja Verma (Joint Secy)", "district": "Lucknow", "state": "Uttar Pradesh"},
        {"username": "national_admin", "role": "NATIONAL_ADMIN", "full_name": "National Oversight Director", "district": "New Delhi", "state": "Delhi"},
        {"username": "admin", "role": "NATIONAL_ADMIN", "full_name": "Tech Administrator", "district": "New Delhi", "state": "Delhi"},
        {"username": "victim", "role": "VICTIM", "full_name": "Complainant Anonymized", "district": "Varanasi", "state": "Uttar Pradesh"}
    ]
    for u in users_to_seed:
        existing = db.query(User).filter(User.username == u["username"]).first()
        if not existing:
            new_user = User(
                username=u["username"],
                email=f"{u['username']}@saarthi.gov.in",
                hashed_password=get_password_hash(f"{u['username']}123"),
                role=u["role"],
                full_name=u["full_name"],
                district=u["district"],
                state=u["state"],
                is_active=True
            )
            db.add(new_user)
    db.commit()

    # 4. Signature Case: CASE-20481 (Varanasi)
    sig_case = db.query(Case).filter(Case.case_number == "CASE-20481").first()
    if not sig_case:
        varanasi_dist = district_objs.get("Varanasi")
        up_state = state_objs.get("Uttar Pradesh")

        victim_4 = Victim(
            external_ref_id="REF-2024-UP-0881",
            anonymized_name="Complainant Anonymized (Case 4)",
            phone_hash="hash_88921a9f",
            preferred_language="hi",
            district="Varanasi",
            state="Uttar Pradesh",
            consent_status="GRANTED"
        )
        db.add(victim_4)
        db.commit()
        db.refresh(victim_4)

        # Consent
        db.add(Consent(
            consent_id="CNS-2024-001",
            victim_id=victim_4.id,
            purpose="AI_ASSESSMENT",
            granted=True,
            status="GRANTED",
            channel="VOICE",
            language="hi"
        ))

        sig_case = Case(
            case_id="CASE-20481",
            case_number="CASE-20481",
            victim_id=victim_4.id,
            incident_type="Atrocity & Witness Intimidation",
            case_category="Atrocity & Witness Intimidation",
            case_stage="INVESTIGATION",
            status="UNDER_INVESTIGATION",
            priority="CRITICAL",
            source_channel="HELPLINE_14566",
            district_id=varanasi_dist.id if varanasi_dist else None,
            state_id=up_state.id if up_state else None,
            nhaa_reference_id="NHAA-14566-2024-8891",
            police_station="Varanasi Cantt PS",
            fir_number="FIR/402/2024",
            assigned_counsellor="Dr. Sunita Sharma",
            created_at=now - datetime.timedelta(days=28)
        )
        db.add(sig_case)
        db.commit()
        db.refresh(sig_case)

        # Longitudinal Trajectory
        traj_points = [
            ("Day 1", 42.0, "Intake registered via 14566", "MODERATE"),
            ("Day 7", 48.5, "DLSA Advocate Assigned", "MODERATE"),
            ("Day 14", 55.0, "Investigating Officer Visit", "MODERATE"),
            ("Day 21", 74.5, "Threat reported near residence", "HIGH"),
            ("Day 28", 82.0, "Impending witness summons", "CRITICAL")
        ]
        for dt, sc, evt, lvl in traj_points:
            db.add(RiskHistory(case_id=sig_case.id, date=dt, score=sc, risk_level=lvl, notes=evt))

        # Assessment & Score
        sess = AssessmentSession(
            assessment_id="ASM-20481-01",
            case_id=sig_case.id,
            session_number=5,
            channel="VOICE",
            language="hi",
            status="COMPLETED",
            created_at=now - datetime.timedelta(hours=2)
        )
        db.add(sess)
        db.commit()
        db.refresh(sess)

        r_score = RiskScore(
            score_id="SVI-20481-01",
            case_id=sig_case.id,
            session_id=sess.id,
            overall_score=82.0,
            svi_score=82.0,
            risk_category="CRITICAL",
            risk_level="CRITICAL",
            direction="ESCALATING",
            confidence="HIGH",
            completeness_pct=92.0,
            calculated_at=now - datetime.timedelta(hours=2)
        )
        db.add(r_score)
        db.commit()
        db.refresh(r_score)

        # Explanation
        db.add(RiskExplanation(
            risk_score_id=r_score.id,
            what_changed_json=[
                {"domain": "SAFETY", "label": "Recent threat escalation reported", "shift": "+18 pts", "impact": "HIGH"},
                {"domain": "PSYCHOLOGICAL", "label": "Somatic fear and sleep disturbance", "shift": "+12 pts", "impact": "MODERATE"}
            ],
            why_now_json=[
                {"factor": "Impending Court Date", "detail": "Witness cross-examination scheduled within 7 days.", "urgency": "HIGH"},
                {"factor": "Intimidation Wave", "detail": "Two physical visits recorded by accused affiliates in 48 hours.", "urgency": "CRITICAL"}
            ],
            what_was_heard_json=[
                {"quote": "Mujhe abhi bhi bahut darr lagta hai aur kal mujhe phir se threaten kiya gaya.", "indicator": "Intimidation & Fear", "timestamp": "Call 48h ago", "confidence": "HIGH"},
                {"quote": "Raat ko neend nahi aati, baar baar daravne khayal aate hain.", "indicator": "Severe Insomnia", "timestamp": "Call 48h ago", "confidence": "HIGH"}
            ],
            what_is_unknown_json=[
                {"domain": "POLICE_PATROL", "gap": "Confirmation of night PCR patrol log.", "action": "Request SP City duty sheet"}
            ],
            provenance_graph_json=[
                {"step": "Audio Capture", "source": "14566 IVRS Gateway", "timestamp": "2024-04-18 10:14"},
                {"step": "ASR Acoustic Transcription", "source": "Indic Conformer Hindi", "timestamp": "2024-04-18 10:14:05"},
                {"step": "Semantic Indicator Extraction", "source": "Rule Engine", "timestamp": "2024-04-18 10:14:10"},
                {"step": "SVI Calculation (+12.5 pts)", "source": "Deterministic SVI Engine", "timestamp": "2024-04-18 10:14:12"}
            ]
        ))

        # Alert
        db.add(Alert(
            case_id=sig_case.id,
            risk_score_id=r_score.id,
            type="CRITICAL_RISK",
            severity="RED",
            priority="RED",
            title="CRITICAL Escalation: Imminent Witness Coercion Detected",
            description="Longitudinal SVI increased by +12.5 pts over 7 days. Verbatim acoustic transcripts identify explicit death threats prior to trial date.",
            reason="Witness intimidation within 7 days of court appearance.",
            status="ACTIVE",
            is_acknowledged=False,
            created_at=now - datetime.timedelta(hours=2)
        ))

        # Interventions
        db.add(Intervention(
            case_id=sig_case.id,
            support_type="COUNSELLING",
            status="IN_PROGRESS",
            priority="CRITICAL",
            assigned_to="Dr. Sunita Sharma",
            sla_target_hours=4,
            reason="Immediate trauma de-escalation for acute insomnia and panic symptoms."
        ))
        db.add(Intervention(
            case_id=sig_case.id,
            support_type="SAFETY_PROTECTION",
            status="ASSIGNED",
            priority="CRITICAL",
            assigned_to="DySP Cantt Special Cell",
            sla_target_hours=4,
            reason="Physical witness protection detail required ahead of trial appearance."
        ))
        db.add(Intervention(
            case_id=sig_case.id,
            support_type="LEGAL_AID",
            status="ASSIGNED",
            priority="HIGH",
            assigned_to="Adv. Rajesh Mishra (DLSA)",
            sla_target_hours=12,
            reason="Protection petition filing under Section 15A of SC/ST Act."
        ))

        # Timeline
        events = [
            ("CASE_CREATED", "Helpline Intake Registered", "Grievance lodged via NHAA 14566 toll-free line.", "14566 Desk"),
            ("CONSENT_GRANTED", "Informed Consent Recorded", "Complainant consented to voice assessment and welfare monitoring.", "Victim"),
            ("INITIAL_ASSESSMENT", "Baseline SVI Computed", "Initial assessment scored SVI at 42.0 (MODERATE).", "System"),
            ("COUNSELLOR_ASSIGNED", "Trauma Counsellor Assigned", "Dr. Sunita Sharma assigned to case.", "Varanasi Desk"),
            ("ALERT_CREATED", "Critical Risk Alert Triggered", "SVI crossed 80 threshold following threat report.", "AI Early Warning Engine")
        ]
        for et, tit, desc, act in events:
            db.add(CaseEvent(case_id=sig_case.id, event_type=et, title=tit, description=desc, actor=act))

        db.commit()

    # 5. Generate remaining synthetic cases to reach 50+
    current_case_count = db.query(Case).count()
    needed = max(0, 52 - current_case_count)

    dist_names = ["Varanasi", "Lucknow", "Prayagraj", "Patna", "Jaipur"]
    stages = ["INVESTIGATION", "COURT_TRIAL", "COMPENSATION", "REHABILITATION", "CLOSED"]
    categories = [
        "Atrocity & Intimidation", "Land Encroachment & Threats",
        "Public Humiliation & Harassment", "Assault & Bodily Harm",
        "Economic Boycott Threat", "Workplace Harassment & Abusive Slurs"
    ]

    for idx in range(1, needed + 1):
        d_name = random.choice(dist_names)
        dist = district_objs.get(d_name)
        st = dist.state if dist else list(state_objs.values())[0]

        rand_code = 10000 + current_case_count + idx
        case_num = f"CASE-{rand_code}"
        
        victim = Victim(
            external_ref_id=f"REF-2024-SYN-{rand_code}",
            anonymized_name=f"Complainant Anonymized #{rand_code}",
            phone_hash=f"hash_{rand_code}",
            preferred_language=random.choice(["hi", "en", "hinglish"]),
            district=d_name,
            state=st.name,
            consent_status="GRANTED"
        )
        db.add(victim)
        db.commit()
        db.refresh(victim)

        score_val = round(random.uniform(22.0, 88.0), 1)
        if score_val >= 78.0:
            risk_cat = "CRITICAL"
            prio = "CRITICAL"
        elif score_val >= 60.0:
            risk_cat = "HIGH"
            prio = "HIGH"
        elif score_val >= 38.0:
            risk_cat = "MODERATE"
            prio = "MODERATE"
        else:
            risk_cat = "LOW"
            prio = "LOW"

        c_obj = Case(
            case_id=case_num,
            case_number=case_num,
            victim_id=victim.id,
            incident_type=random.choice(categories),
            case_category="Atrocities Incident",
            case_stage=random.choice(stages),
            status="UNDER_INVESTIGATION" if risk_cat in ["CRITICAL", "HIGH"] else "RESOLVED",
            priority=prio,
            source_channel=random.choice(["HELPLINE_14566", "WEB", "CHATBOT", "IVRS"]),
            district_id=dist.id if dist else None,
            state_id=st.id if st else None,
            nhaa_reference_id=f"NHAA-14566-2024-{rand_code}",
            police_station=f"{d_name} Police Desk",
            fir_number=f"FIR/{rand_code}/2024",
            assigned_counsellor="Dr. Sunita Sharma" if d_name == "Varanasi" else "District Counsellor",
            created_at=now - datetime.timedelta(days=random.randint(3, 45))
        )
        db.add(c_obj)
        db.commit()
        db.refresh(c_obj)

        # Baseline Score
        sess = AssessmentSession(
            assessment_id=f"ASM-{rand_code}",
            case_id=c_obj.id,
            session_number=1,
            channel="WEB",
            language="hi",
            status="COMPLETED"
        )
        db.add(sess)
        db.commit()
        db.refresh(sess)

        r_sc = RiskScore(
            score_id=f"SVI-{rand_code}",
            case_id=c_obj.id,
            session_id=sess.id,
            overall_score=score_val,
            svi_score=score_val,
            risk_category=risk_cat,
            risk_level=risk_cat,
            direction=random.choice(["STABLE", "ESCALATING", "IMPROVING"]),
            confidence="HIGH" if score_val > 50 else "MODERATE",
            completeness_pct=round(random.uniform(75.0, 95.0), 1)
        )
        db.add(r_sc)

        # If critical or high, add an alert and an intervention
        if risk_cat in ["CRITICAL", "HIGH"]:
            db.add(Alert(
                case_id=c_obj.id,
                risk_score_id=r_sc.id,
                type="CRITICAL_RISK" if risk_cat == "CRITICAL" else "RISK_ESCALATION",
                severity="RED" if risk_cat == "CRITICAL" else "ORANGE",
                priority=prio,
                title=f"{risk_cat} Risk Alert: {d_name}",
                description=f"Vulnerability index scored {score_val}. High intimidation flags registered.",
                status="ACTIVE",
                is_acknowledged=False
            ))
            db.add(Intervention(
                case_id=c_obj.id,
                support_type="COUNSELLING",
                status="ASSIGNED",
                priority=prio,
                assigned_to="District Trauma Counsellor",
                sla_target_hours=4 if risk_cat == "CRITICAL" else 24,
                reason="Trauma support prioritization."
            ))

        db.commit()

    # 6. Notifications
    if db.query(Notification).count() == 0:
        db.add(Notification(
            title="CRITICAL Escalation: Case 20481 (Varanasi)",
            message="SVI score jumped to 82.0. Threat disclosure prior to witness testimony.",
            type="ALERT",
            is_read=False
        ))
        db.add(Notification(
            title="Intervention SLA Due: Police Cell (Jaipur)",
            message="Witness protection request pending acknowledgment for Case 40621.",
            type="INTERVENTION",
            is_read=False
        ))
        db.commit()
