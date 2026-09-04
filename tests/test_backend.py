import pytest
from app.services.risk_engine import risk_engine
from app.services.safety_engine import safety_engine
from app.services.nlp_engine import nlp_engine
from app.services.explainability_engine import explainability_engine

def test_nlp_indicator_extraction_hindi():
    phrase = "Mujhe abhi bhi bahut darr lagta hai aur kal mujhe phir se threaten kiya gaya."
    res = nlp_engine.analyze_text(phrase, language="hi")
    
    ind_names = [i["indicator_name"] for i in res["indicators"]]
    assert "fear_reported" in ind_names
    assert "intimidation_disclosure" in ind_names
    assert "recent_threat_escalation" in ind_names
    assert res["has_safety_signal"] is True
    assert res["has_self_harm_signal"] is False

def test_safety_engine_self_harm_hold():
    crisis_text = "Mujhe ab jeena nahi hai, suicide karne ka man kar raha hai."
    eval_res = safety_engine.evaluate_safety(crisis_text, [])
    
    assert eval_res["stop_assessment"] is True
    assert eval_res["action_required"] == "CRISIS_SAFETY_HOLD"
    assert eval_res["priority"] == "RED"
    assert "tele_manas" in eval_res["emergency_pathway"]["helpline_name"].lower() or "tele" in eval_res["emergency_pathway"]["helpline_name"].lower()

def test_risk_engine_bounds_and_categories():
    # Low vulnerability case
    subscores_low = {
        "safety": 15.0,
        "psychological": 20.0,
        "social": 20.0,
        "functional": 20.0,
        "contextual": 25.0,
        "protective": 80.0
    }
    risk_low = risk_engine.calculate_risk(subscores_low, completeness_pct=90.0)
    assert risk_low["risk_category"] in ["LOW", "MODERATE"]
    assert risk_low["overall_score"] < 35.0

    # Critical vulnerability case
    subscores_critical = {
        "safety": 95.0,
        "psychological": 85.0,
        "social": 75.0,
        "functional": 80.0,
        "contextual": 80.0,
        "protective": 20.0
    }
    risk_crit = risk_engine.calculate_risk(subscores_critical, completeness_pct=95.0)
    assert risk_crit["risk_category"] == "CRITICAL"
    assert risk_crit["overall_score"] >= 80.0

def test_explainability_what_changed():
    prev_inds = [{"indicator_name": "fear_reported"}]
    curr_inds = [
        {"indicator_name": "fear_reported"},
        {"indicator_name": "intimidation_disclosure"},
        {"indicator_name": "recent_threat_escalation"}
    ]
    changes = explainability_engine.generate_what_changed(curr_inds, prev_inds, [])
    labels = [c["label"] for c in changes]
    assert "intimidation_disclosure" in labels
    assert "recent_threat_escalation" in labels

def test_what_is_unknown_gap_detection():
    assessed = ["SAFETY"]
    skipped = ["Q_PSYCHOLOGICAL_1"]
    gaps = explainability_engine.generate_what_is_unknown(assessed, skipped)
    gap_domains = [g["domain"] for g in gaps]
    assert "PSYCHOLOGICAL" in gap_domains
    assert "SELF_HARM_SCREEN" in gap_domains
