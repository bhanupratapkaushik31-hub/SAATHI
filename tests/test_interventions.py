def test_interventions_flow(client):
    # List interventions
    res = client.get("/api/v1/interventions")
    assert res.status_code == 200
    ints = res.json()
    assert len(ints) > 0

    first_id = ints[0]["id"]
    # Update intervention status
    patch_res = client.patch(f"/api/v1/interventions/{first_id}", json={
        "status": "COMPLETED",
        "resolution_notes": "Completed telephonic safety verification."
    })
    assert patch_res.status_code == 200
    assert patch_res.json()["status"] == "COMPLETED"
