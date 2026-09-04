def test_calculate_risk_and_explainability(client):
    # Fetch case 20481
    res = client.get("/api/v1/cases")
    sig_case = next(c for c in res.json() if c["case_number"] == "CASE-20481")

    # Risk calculation
    r_res = client.post(f"/api/v1/risk/calculate/{sig_case['id']}")
    assert r_res.status_code == 200
    r_data = r_res.json()
    assert "svi_score" in r_data
    assert "risk_level" in r_data
    assert "factors" in r_data

    # 4 Explainability Pillars
    exp_res = client.get(f"/api/v1/risk/explain/{sig_case['id']}")
    assert exp_res.status_code == 200
    exp_data = exp_res.json()
    assert "what_changed" in exp_data
    assert "why_now" in exp_data
    assert "what_was_heard" in exp_data
    assert "what_is_unknown" in exp_data
