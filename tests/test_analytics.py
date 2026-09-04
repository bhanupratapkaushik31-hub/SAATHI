def test_overview_analytics(client):
    res = client.get("/api/v1/analytics/overview")
    assert res.status_code == 200
    data = res.json()
    assert data["total_monitored_cases"] >= 50
    assert "critical_risk_cases" in data

def test_national_analytics_zero_pii(client):
    res = client.get("/api/v1/analytics/national")
    assert res.status_code == 200
    data = res.json()
    assert "total_cases_pan_india" in data
    assert "Zero PII" in data["privacy_guarantee"]
    # Verify no complainant names or personal fields in response
    text = str(data)
    assert "phone" not in text
    assert "Complainant" not in text
