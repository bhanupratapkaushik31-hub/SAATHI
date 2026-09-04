def test_consent_lifecycle(client):
    # Record consent
    res = client.post("/api/v1/consent", json={
        "victim_id": 1,
        "purpose": "AI_ASSESSMENT",
        "granted": True,
        "channel": "WEB",
        "language": "hi"
    })
    assert res.status_code == 201
    cid = res.json()["id"]

    # Withdraw consent
    w_res = client.post(f"/api/v1/consent/{cid}/withdraw")
    assert w_res.status_code == 200
    assert w_res.json()["status"] == "WITHDRAWN"

def test_alerts_stream_and_acknowledge(client):
    res = client.get("/api/v1/alerts")
    assert res.status_code == 200
    alerts = res.json()
    assert len(alerts) > 0

    first_alert = alerts[0]
    ack_res = client.post(f"/api/v1/alerts/{first_alert['id']}/acknowledge", json={
        "acknowledged_by": "Duty Officer Test",
        "notes": "Logged into statutory registry"
    })
    assert ack_res.status_code == 200
    assert ack_res.json()["is_acknowledged"] is True
