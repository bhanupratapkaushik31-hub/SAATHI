def test_login_success(client):
    res = client.post("/api/v1/auth/login", json={"username": "counsellor", "password": "counsellor123"})
    assert res.status_code == 200
    data = res.json()
    assert "access_token" in data
    assert data["role"] == "COUNSELLOR"

def test_login_invalid_password(client):
    res = client.post("/api/v1/auth/login", json={"username": "counsellor", "password": "wrongpassword"})
    assert res.status_code == 401

def test_register_new_user(client):
    res = client.post("/api/v1/auth/register", json={
        "username": "test_officer_99",
        "password": "securepassword123",
        "role": "DISTRICT_OFFICER",
        "full_name": "Test Officer 99",
        "district": "Varanasi",
        "state": "Uttar Pradesh"
    })
    assert res.status_code == 201
    data = res.json()
    assert data["username"] == "test_officer_99"
    assert data["role"] == "DISTRICT_OFFICER"
