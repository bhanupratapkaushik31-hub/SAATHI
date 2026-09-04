import pytest
import datetime
from app.services.escalation_engine import escalation_engine
from app.services.predictive_models import RuleBasedEscalationModel, LogisticRegressionModel
from app.services.synthetic_trajectory_generator import synthetic_trajectory_generator
from app.services.monitoring_service import monitoring_service

def test_velocity_calculation_short_vs_long():
    """Test velocity differs between 5 pts over 30 days vs 14 pts in 24 hours."""
    vel_slow, p_slow = escalation_engine.calculate_velocity(5.0, 30.0)
    assert vel_slow in ["LOW", "MODERATE"]
    assert p_slow < 1.0

    vel_rapid, p_rapid = escalation_engine.calculate_velocity(14.0, 1.0)
    assert vel_rapid == "RAPID"
    assert p_rapid >= 10.0

def test_persistent_high_distress():
    """Test detection of sustained high distress over consecutive sessions."""
    scores_persistent = [65.0, 68.0, 72.0]
    assert escalation_engine.detect_persistent_distress(scores_persistent, cutoff=60.0, min_sessions=3) is True

    scores_fluctuating = [65.0, 45.0, 70.0]
    assert escalation_engine.detect_persistent_distress(scores_fluctuating, cutoff=60.0, min_sessions=3) is False

def test_dimension_escalation_single_spike():
    """Test that a single dimension spiking triggers a dimension spike even if overall SVI is moderate."""
    current_dims = {"IMMEDIATE_SAFETY": 75.0, "EMOTIONAL_DISTRESS": 40.0}
    prev_dims = {"IMMEDIATE_SAFETY": 20.0, "EMOTIONAL_DISTRESS": 38.0}
    spikes = escalation_engine.detect_dimension_spikes(current_dims, prev_dims, threshold=20.0)
    assert len(spikes) >= 1
    assert spikes[0][0] == "IMMEDIATE_SAFETY"
    assert spikes[0][1] >= 50.0

def test_hard_safety_override_on_ews():
    """Test that active danger enforces URGENT early warning category and minimum EWS score."""
    features = {
        "current_svi": 40.0,
        "previous_svi": 35.0,
        "svi_delta": 5.0,
        "velocity": "LOW",
        "persistent_high_distress": False,
        "dimension_spikes": [],
        "missed_checkins": 0,
        "safety_override": True
    }
    model = RuleBasedEscalationModel()
    pred = model.predict(features)
    assert pred["category"] == "URGENT"
    assert pred["early_warning_score"] >= 80.0
    assert pred["human_review_required"] is True

def test_logistic_regression_prediction():
    """Test interpretable statistical logistic regression model output."""
    model = LogisticRegressionModel()
    features = {
        "current_svi": 72.0,
        "svi_delta": 15.0,
        "persistent_high_distress": True,
        "dimension_spikes": ["THREAT_INTIMIDATION", "IMMEDIATE_SAFETY"],
        "missed_checkins": 2,
        "safety_override": False
    }
    pred = model.predict(features)
    assert pred["category"] in ["ELEVATED", "URGENT"]
    assert pred["early_warning_score"] > 60.0
    assert pred["model_name"] == "LogisticRegressionModel"

def test_what_changed_and_attention_items():
    """Test synthesis of What-Changed diff and Top 3 Attention Items."""
    res = escalation_engine.compute_what_changed(
        case_id=1,
        current_svi=68.0,
        previous_svi=52.0,
        current_dims={"THREAT_INTIMIDATION": 85.0, "IMMEDIATE_SAFETY": 72.0, "SUPPORT_AVAILABILITY": 30.0},
        previous_dims={"THREAT_INTIMIDATION": 50.0, "IMMEDIATE_SAFETY": 40.0, "SUPPORT_AVAILABILITY": 60.0},
        days_interval=2.0
    )
    assert res.svi_delta == 16.0
    assert res.velocity in ["HIGH", "RAPID"]
    assert len(res.top_3_attention_items) > 0
    assert any(item.severity == "RED" for item in res.top_3_attention_items)

def test_alert_deduplication(db):
    """Test that repeated alert creation within deduplication window updates existing record."""
    a1 = monitoring_service.create_alert_with_deduplication(
        db=db,
        case_id=1,
        alert_type="RAPID_ESCALATION",
        severity="ORANGE",
        priority="P2_URGENT",
        title="Distress Escalation Detected",
        description="SVI increased +15 points.",
        reason="Witness threat reported."
    )
    assert a1.id is not None

    # Immediate second call with updated description
    a2 = monitoring_service.create_alert_with_deduplication(
        db=db,
        case_id=1,
        alert_type="RAPID_ESCALATION",
        severity="RED",
        priority="P1_CRITICAL",
        title="Distress Escalation Detected",
        description="SVI increased +18 points now.",
        reason="Witness threat intensified."
    )
    # Deduplication should update existing record, NOT create a duplicate ID
    assert a1.id == a2.id
    assert a2.severity == "RED"
    assert "18 points" in a2.description

def test_synthetic_trajectory_generator_100_cases():
    """Test synthetic generator creates 100+ cases across required archetypes."""
    cases = synthetic_trajectory_generator.generate_100_synthetic_cases()
    assert len(cases) >= 100
    archetypes = set(c["archetype"] for c in cases)
    assert "STABLE_BASELINE" in archetypes
    assert "RAPID_ESCALATION_THREAT" in archetypes
    assert "POST_INTERVENTION_IMPROVING" in archetypes
    assert all(c["is_synthetic"] is True for c in cases)

def test_monitoring_api_endpoints(client):
    """Test GET /monitoring/{case_id}, timeline, trend, changes, early-warning, checkin."""
    # 1. Profile
    p_res = client.get("/api/v1/monitoring/1")
    assert p_res.status_code == 200
    assert "baseline_svi" in p_res.json()

    # 2. Timeline
    t_res = client.get("/api/v1/monitoring/1/timeline")
    assert t_res.status_code == 200
    assert len(t_res.json()) >= 1

    # 3. Trend
    tr_res = client.get("/api/v1/monitoring/1/trend")
    assert tr_res.status_code == 200
    assert "velocity" in tr_res.json()

    # 4. Dimensions
    d_res = client.get("/api/v1/monitoring/1/dimensions")
    assert d_res.status_code == 200
    assert len(d_res.json()) >= 5

    # 5. Changes
    c_res = client.get("/api/v1/monitoring/1/changes")
    assert c_res.status_code == 200
    assert "top_3_attention_items" in c_res.json()

    # 6. Early-warning
    ew_res = client.get("/api/v1/monitoring/1/early-warning")
    assert ew_res.status_code == 200
    assert "early_warning_score" in ew_res.json()

    # 7. Check-in
    ci_res = client.post("/api/v1/monitoring/1/checkin", json={
        "case_id": 1,
        "channel": "WEB",
        "responses": [{"q": "safety", "a": "safe"}],
        "notes": "Follow-up phone check-in"
    })
    assert ci_res.status_code == 200
    assert ci_res.json()["status"] == "COMPLETED"

    # 8. Dynamic Simulation
    sim_res = client.post("/api/v1/monitoring/simulate-trajectory?scenario_id=DEMO_14_DAYS")
    assert sim_res.status_code == 200
    s_data = sim_res.json()
    assert s_data["total_days"] == 14
    assert len(s_data["days_progression"]) == 5
