def test_list_cases(client):
    res = client.get("/api/v1/cases")
    assert res.status_code == 200
    cases = res.json()
    assert len(cases) >= 50
    # Signature case check
    assert any(c["case_number"] == "CASE-20481" for c in cases)

def test_create_case(client):
    res = client.post("/api/v1/cases", json={
        "anonymized_name": "Complainant Test X",
        "district": "Varanasi",
        "state": "Uttar Pradesh",
        "source_channel": "HELPLINE_14566",
        "case_category": "Atrocity Incident",
        "preferred_language": "hi"
    })
    assert res.status_code == 201
    data = res.json()
    assert "case_number" in data
    assert data["district"] == "Varanasi"

def test_case_timeline(client):
    # Fetch case 20481
    res = client.get("/api/v1/cases")
    sig_case = next(c for c in res.json() if c["case_number"] == "CASE-20481")
    
    timeline_res = client.get(f"/api/v1/cases/{sig_case['id']}/timeline")
    assert timeline_res.status_code == 200
    events = timeline_res.json()
    assert len(events) >= 1
    assert any(e["event_type"] == "CASE_CREATED" for e in events)
