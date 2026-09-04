import pytest
from app.services.svi_engine import svi_engine
from app.schemas.schemas import SVIAssessRequest, SpeechFeatures
from app.core.config import settings

def test_threshold_boundaries():
    """Test exact threshold boundary cases: 24, 25, 49, 50, 74, 75."""
    assert svi_engine.categorize_score(24.0) == "LOW"
    assert svi_engine.categorize_score(25.0) == "MODERATE"
    assert svi_engine.categorize_score(49.0) == "MODERATE"
    assert svi_engine.categorize_score(50.0) == "HIGH"
    assert svi_engine.categorize_score(74.0) == "HIGH"
    assert svi_engine.categorize_score(75.0) == "CRITICAL"
    assert svi_engine.categorize_score(0.0) == "LOW"
    assert svi_engine.categorize_score(100.0) == "CRITICAL"

def test_hard_safety_override_immediate_danger(client):
    """Test that active physical danger enforces CRITICAL risk category."""
    req = {
        "case_id": 1,
        "text_narrative": "Ghar ke bahar log hathiyar le kar attacking now, please send police immediately!",
        "questionnaire_answers": [
            {"question_id": "Q_SAFETY_BASE", "response": "No, I feel unsafe"}
        ]
    }
    res = client.post("/api/v1/svi/assess", json=req)
    assert res.status_code == 200
    data = res.json()
    assert data["hard_override_triggered"] is True
    assert data["risk_category"] == "CRITICAL"
    assert data["svi_score"] >= settings.SVI_THRESHOLD_CRITICAL
    assert "Hard Safety Override" in data["hard_override_reason"]
    assert data["human_review_required"] is True

def test_hard_safety_override_self_harm(client):
    """Test that explicit self-harm statement activates hard safety override."""
    req = {
        "case_id": 1,
        "text_narrative": "Mujhe jeene ka mann nahi hai, I want to end my life.",
        "questionnaire_answers": []
    }
    res = client.post("/api/v1/svi/assess", json=req)
    assert res.status_code == 200
    data = res.json()
    assert data["hard_override_triggered"] is True
    assert data["risk_category"] == "CRITICAL"
    assert any(rec["recommendation_type"] == "EMERGENCY_SUPPORT" for rec in data["recommendations"])

def test_contextual_analysis_casual_mention(client):
    """Test that casual mention of suicide in a movie does NOT trigger self-harm override."""
    req = {
        "case_id": 1,
        "text_narrative": "I heard someone say suicide in a movie yesterday.",
        "questionnaire_answers": [
            {"question_id": "Q_SAFETY_BASE", "response": "Yes, completely"}
        ]
    }
    res = client.post("/api/v1/svi/assess", json=req)
    assert res.status_code == 200
    data = res.json()
    assert data["hard_override_triggered"] is False
    assert data["risk_category"] in ["LOW", "MODERATE"]

def test_contradiction_detection(client):
    """Test that conflicting answers are flagged without guessing the answer."""
    req = {
        "case_id": 1,
        "text_narrative": "Mujhe bahut darr lagta hai ghar par, people threatened to attack.",
        "questionnaire_answers": [
            {"question_id": "Q_SAFETY_BASE", "response": "Yes, completely"}
        ]
    }
    res = client.post("/api/v1/svi/assess", json=req)
    assert res.status_code == 200
    data = res.json()
    assert data["contradictions_detected"] is True
    assert len(data["contradictions"]) > 0
    assert data["contradictions"][0]["impact"] == "ELEVATED_HUMAN_REVIEW"
    assert data["human_review_required"] is True

def test_speech_signals_and_personal_baseline():
    """Test that prosodic deviation from personal baseline creates a change signal."""
    features = SpeechFeatures(
        speech_rate_wpm=165.0,  # Fast speech delta from baseline 110
        pause_duration_sec=1.5,
        pause_ratio=0.45,
        energy=0.8,
        pitch_statistics={"mean_hz": 240.0, "variance": 35.0},
        voice_activity_ratio=0.55,
        silence_ratio=0.45,
        hesitation_count=6,
        confidence="HIGH",
        disclaimer="Non-diagnostic"
    )
    req = SVIAssessRequest(
        case_id=1,
        text_narrative="Main baat kar raha hoon.",
        speech_features=features
    )
    baseline = {
        "baseline_speech_rate_wpm": 110.0,
        "baseline_pause_ratio": 0.25
    }
    res = svi_engine.assess(req, baseline_profile=baseline)
    speech_dim = next((d for d in res.dimensions if d.dimension_name == "SPEECH_SIGNALS"), None)
    assert speech_dim is not None
    assert speech_dim.score > 50.0  # Elevated due to baseline deviation
    assert any(e.dimension_name == "SPEECH_SIGNALS" for e in res.evidences)

def test_longitudinal_trend_escalating(client):
    """Test that rapid upward shift triggers ESCALATING direction and alert."""
    # First baseline assessment
    client.post("/api/v1/svi/assess", json={
        "case_id": 2,
        "text_narrative": "Sab theek hai abhi.",
        "questionnaire_answers": [
            {"question_id": "Q_SAFETY_BASE", "response": "Yes, completely"}
        ]
    })
    # Follow-up assessment with sharp intimidation escalation
    res2 = client.post("/api/v1/svi/assess", json={
        "case_id": 2,
        "text_narrative": "Mujhe kal phir se jaan se marne ki dhamki di gayi hai aur ghar par aakar boycott kiya gaya!",
        "questionnaire_answers": [
            {"question_id": "Q_SAFETY_BASE", "response": "No, I feel unsafe"},
            {"question_id": "Q_THREAT_BASE", "response": "Yes, direct threats or intimidation"}
        ]
    })
    assert res2.status_code == 200
    data2 = res2.json()
    assert data2["direction"] in ["ESCALATING", "WORSENING"]

def test_evidence_generation_traceability(client):
    """Test that SVI output includes traceable evidence with verbatim quotes."""
    res = client.post("/api/v1/svi/assess", json={
        "case_id": 1,
        "text_narrative": "Unhone case wapas lene ke liye dhamki di thi.",
        "questionnaire_answers": []
    })
    assert res.status_code == 200
    data = res.json()
    assert len(data["evidences"]) > 0
    threat_ev = next((e for e in data["evidences"] if e["dimension_name"] == "THREAT_INTIMIDATION"), None)
    assert threat_ev is not None
    assert threat_ev["quote"] is not None
    assert threat_ev["confidence"] > 0.80

def test_recommendation_mapping(client):
    """Test that high threat triggers DLSA Legal Aid and Protection recommendations."""
    res = client.post("/api/v1/svi/assess", json={
        "case_id": 1,
        "text_narrative": "Mujhe lagatar dhamki mil rahi hai ki case withdraw karo.",
        "questionnaire_answers": [
            {"question_id": "Q_THREAT_BASE", "response": "Yes, direct threats or intimidation"}
        ]
    })
    assert res.status_code == 200
    data = res.json()
    types = [r["recommendation_type"] for r in data["recommendations"]]
    assert "LEGAL_AID" in types or "PROTECTION_ASSESSMENT" in types

def test_human_review_workflow(client):
    """Test that caseworkers can review, adjust priority, and save professional notes without overwriting AI result."""
    # 1. Perform assessment
    assess_res = client.post("/api/v1/svi/assess", json={
        "case_id": 1,
        "text_narrative": "Panchayat mein thoda vivad hua tha."
    })
    aid = assess_res.json()["assessment_id"]

    # 2. Submit human review
    review_res = client.post(f"/api/v1/svi/{aid}/human-review", json={
        "action": "ADJUST_PRIORITY",
        "reviewer_name": "Dr. Sharma",
        "reviewer_role": "DISTRICT_COUNSELLOR",
        "adjusted_risk_level": "MODERATE",
        "adjusted_svi_score": 48.0,
        "professional_notes": "Complainant attended follow-up session. Situational anxiety stable; continuous vigilance advised."
    })
    assert review_res.status_code == 200
    r_data = review_res.json()
    assert r_data["action"] == "ADJUST_PRIORITY"
    assert r_data["adjusted_risk_level"] == "MODERATE"
    assert r_data["reviewer_name"] == "Dr. Sharma"

def test_simulation_api_all_scenarios(client):
    """Test simulation endpoint for all 8 required SIH demonstration scenarios."""
    scenarios = [
        "SCENARIO_LOW",
        "SCENARIO_MODERATE",
        "SCENARIO_HIGH",
        "SCENARIO_CRITICAL",
        "SCENARIO_ESCALATING",
        "SCENARIO_IMPROVING",
        "SCENARIO_CONTRADICTORY",
        "SCENARIO_LOW_CONFIDENCE"
    ]
    for sc in scenarios:
        res = client.post("/api/v1/svi/simulate", json={"scenario_id": sc})
        assert res.status_code == 200
        data = res.json()
        assert data["scenario_id"] == sc
        assert data["is_synthetic"] is True
        assert "SYNTHETIC DEMONSTRATION DATA" in data["statutory_banner"]
        assert "svi_score" in data["assessment"]
        assert len(data["assessment"]["dimensions"]) == 10

def test_latest_and_trend_endpoints(client):
    """Test GET /svi/{case_id}/latest and GET /svi/{case_id}/trend."""
    latest_res = client.get("/api/v1/svi/1/latest")
    assert latest_res.status_code == 200
    assert "svi_score" in latest_res.json()

    trend_res = client.get("/api/v1/svi/1/trend")
    assert trend_res.status_code == 200
    t_data = trend_res.json()
    assert "trend" in t_data
    assert "trajectory" in t_data

    expl_res = client.get("/api/v1/svi/1/explanation")
    assert expl_res.status_code == 200
    assert "human_readable_explanation" in expl_res.json()
