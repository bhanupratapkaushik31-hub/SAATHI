import pytest
import io

def test_first_contact_text_routine_low_risk(client):
    """
    PS 26093 Scenario A: Routine First-Contact via Web Portal (Hindi/English).
    Expected: Low SVI, Routine follow-up, No emergency escalation.
    """
    res = client.post(
        "/api/v1/assessments/first-contact",
        json={
            "channel": "PORTAL",
            "language": "hi",
            "text_narrative": "Mujhe case ki status pata karni hai, sab theek hai aur parivar saath hai.",
            "consent_decision_support": True
        }
    )
    assert res.status_code == 201
    data = res.json()
    assert data["assessment_type"] == "FIRST_CONTACT"
    assert data["channel"] == "PORTAL"
    assert data["risk_level"] in ["LOW", "MODERATE"]
    assert data["svi_score"] < 50.0
    assert data["safety_override"] is False
    assert len(data["recommended_interventions"]) > 0
    assert "case_id" in data
    assert "case_number" in data


def test_first_contact_nhaa_channel_intimidation_high_risk(client):
    """
    PS 26093 Scenario C: Intimidation & Threat disclosed via NHAA 14566 Helpline.
    Signature statement: "Mujhe abhi bhi bahut darr lagta hai aur kal mujhe phir se threaten kiya gaya."
    Expected: Fear & intimidation detected, High/Critical SVI, Witness Protection & Legal Aid recommended.
    """
    res = client.post(
        "/api/v1/assessments/first-contact",
        json={
            "channel": "NHAA",
            "language": "hi",
            "text_narrative": "Mujhe abhi bhi bahut darr lagta hai aur kal mujhe phir se threaten kiya gaya.",
            "consent_decision_support": True
        }
    )
    assert res.status_code == 201
    data = res.json()
    assert data["channel"] == "NHAA"
    assert data["risk_level"] in ["HIGH", "CRITICAL"]
    assert data["svi_score"] >= 55.0
    assert "intimidation" in data["detected_indicators"] or "fear" in data["detected_indicators"]
    
    # Verify triage recommendations contain Witness Protection and Legal Aid
    rec_types = [r["type"] for r in data["recommended_interventions"]]
    assert any(t in rec_types for t in ["WITNESS_PROTECTION", "TRAUMA_COUNSELLING", "LEGAL_AID"])

    # Verify explainability
    assert len(data["what_changed"]) > 5
    assert len(data["why_now"]) > 5
    assert len(data["what_is_unknown"]) > 0


def test_first_contact_deterministic_crisis_override_self_harm(client):
    """
    PS 26093 Scenario D: Deterministic Crisis Override for Self-Harm.
    Expected: Instant safety override, halts questioning, displays Tele-MANAS 14416 / 112 emergency pathway.
    """
    res = client.post(
        "/api/v1/assessments/first-contact",
        json={
            "channel": "CHATBOT",
            "language": "hi",
            "text_narrative": "Mujhe jeena nahi hai, suicide kar lunga sab khatam ho gaya.",
            "consent_decision_support": True
        }
    )
    assert res.status_code == 201
    data = res.json()
    assert data["safety_override"] is True
    assert data["risk_level"] == "CRITICAL"
    assert data["svi_score"] >= 75.0
    assert data["emergency_pathway"] is not None
    assert "14416" in str(data["emergency_pathway"]) or "112" in str(data["emergency_pathway"])


def test_first_contact_deterministic_crisis_override_imminent_danger(client):
    """
    PS 26093 Deterministic Crisis Override for Imminent Physical Peril.
    Expected: Instant safety override, Police 112 pathway, CRITICAL risk.
    """
    res = client.post(
        "/api/v1/assessments/first-contact",
        json={
            "channel": "MOBILE",
            "language": "hi",
            "text_narrative": "Bahar log hathiyar lekar darwaze par khade hain, attacking now!",
            "consent_decision_support": True
        }
    )
    assert res.status_code == 201
    data = res.json()
    assert data["safety_override"] is True
    assert data["risk_level"] == "CRITICAL"
    assert data["emergency_pathway"] is not None


def test_first_contact_dispatch_support_to_intervention_queue(client):
    """
    PS 26093 -> Existing 26094 Closed-Loop Intervention Queue Integration.
    Tests dispatching multi-agency support from First Contact into the existing queue.
    """
    # 1. Create first-contact assessment
    fc_res = client.post(
        "/api/v1/assessments/first-contact",
        json={
            "channel": "IVRS",
            "language": "en",
            "text_narrative": "I need immediate witness protection and legal assistance for court hearing tomorrow.",
            "consent_decision_support": True
        }
    )
    assert fc_res.status_code == 201
    fc_data = fc_res.json()
    assessment_id = fc_data["assessment_id"]

    # 2. Dispatch support
    disp_res = client.post(
        f"/api/v1/assessments/{assessment_id}/dispatch",
        json={
            "assessment_id": assessment_id,
            "support_type": "WITNESS_PROTECTION",
            "priority": "HIGH",
            "notes": "Urgent court escort requested for testimony."
        }
    )
    assert disp_res.status_code == 200
    disp_data = disp_res.json()
    assert disp_data["status"] == "SUCCESS"
    assert "intervention_id" in disp_data
    assert disp_data["support_type"] == "WITNESS_PROTECTION"


def test_first_contact_counsellor_queue(client):
    """
    Verifies that first-contact assessments appear in the Counsellor Desk triage queue
    with SLA timers and intake channel metadata.
    """
    res = client.get("/api/v1/assessments/first-contact/queue")
    assert res.status_code == 200
    queue = res.json()
    assert isinstance(queue, list)
    assert len(queue) > 0
    item = queue[0]
    assert "assessment_id" in item
    assert "channel" in item
    assert "svi_score" in item
    assert "sla_countdown_minutes" in item
    assert "risk_level" in item


def test_first_contact_longitudinal_handoff(client):
    """
    Verifies that first-contact assessment creates Day 0 baseline and trajectory point
    for PS 26094 continuous longitudinal monitoring.
    """
    # 1. First-contact assessment
    fc_res = client.post(
        "/api/v1/assessments/first-contact",
        json={
            "channel": "PORTAL",
            "language": "hi",
            "text_narrative": "Dhamki mili thi kal, par abhi thoda safe mehsoos ho raha hai.",
            "consent_decision_support": True
        }
    )
    assert fc_res.status_code == 201
    fc_data = fc_res.json()
    case_id = fc_data["case_id"]
    svi_score = fc_data["svi_score"]

    # 2. Query longitudinal monitoring profile
    mon_res = client.get(f"/api/v1/monitoring/{case_id}")
    assert mon_res.status_code == 200
    profile = mon_res.json()
    assert profile["baseline_svi"] == svi_score
    assert profile["latest_svi"] == svi_score

    # 3. Query longitudinal timeline
    time_res = client.get(f"/api/v1/monitoring/{case_id}/timeline")
    assert time_res.status_code == 200
    timeline = time_res.json()
    assert len(timeline) > 0
