def test_chat_regular_message(client):
    res = client.post("/api/v1/chat/message", json={
        "case_id": 1,
        "message": "Namaste, mujhe mere case ke baare mein jankari chahiye.",
        "language": "hi",
        "channel": "CHATBOT"
    })
    assert res.status_code == 200
    data = res.json()
    assert "response" in data
    assert data["requires_human_review"] is False

def test_chat_crisis_safety_hold(client):
    res = client.post("/api/v1/chat/message", json={
        "case_id": 1,
        "message": "Mujhe ab jeena nahi hai, suicide karne ka man kar raha hai.",
        "language": "hi",
        "channel": "CHATBOT"
    })
    assert res.status_code == 200
    data = res.json()
    assert "14416" in data["response"] or "14566" in data["response"]
    assert "CRISIS_SELF_HARM_ALERT" in data["risk_flags"]
    assert data["requires_human_review"] is True
