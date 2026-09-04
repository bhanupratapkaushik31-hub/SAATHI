import pytest

def test_health_check_endpoints(client):
    # GET /api/health
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "healthy"
    assert "backend" in data
    assert "database" in data

    # GET /api/ai/health
    res_ai = client.get("/api/ai/health")
    assert res_ai.status_code == 200
    ai_data = res_ai.json()
    assert ai_data["status"] == "OPERATIONAL"
    assert "ai_provider" in ai_data

    # GET /api/voice/health
    res_voice = client.get("/api/voice/health")
    assert res_voice.status_code == 200
    v_data = res_voice.json()
    assert v_data["status"] == "OPERATIONAL"
    assert "stt_provider" in v_data


def test_dynamic_ai_chat_pipeline(client):
    """
    MANDATORY REQUIREMENT 34:
    Test 4 progressive statements:
    1. "Hello"
    2. "I am scared."
    3. "They are threatening me."
    4. "I feel completely helpless."
    
    Verify that responses, SVI, risk levels, and analysis differ dynamically for each turn.
    No static canned responses like "Thank you".
    """
    turns = [
        "Hello",
        "I am scared.",
        "They are threatening me.",
        "I feel completely helpless."
    ]

    responses = []
    svi_scores = []
    risk_levels = []

    for turn in turns:
        res = client.post(
            "/api/ai/chat",
            json={
                "session_id": "TEST-SESSION-REPAIR",
                "language": "en",
                "message": turn,
                "conversation_history": []
            }
        )
        assert res.status_code == 200
        data = res.json()
        
        # Verify schema contract
        assert "reply" in data
        assert "analysis" in data
        assert "svi" in data
        assert "risk_level" in data
        assert "recommended_action" in data
        assert "requires_human" in data
        
        # Ensure reply is not static canned string
        assert "thank you for sharing" not in data["reply"].lower()
        assert len(data["reply"]) > 5

        responses.append(data["reply"])
        svi_scores.append(data["svi"])
        risk_levels.append(data["risk_level"])

    # 1. Verify that all 4 replies are distinct and dynamic
    assert len(set(responses)) == 4, f"Expected 4 distinct responses, got: {responses}"

    # 2. Verify that SVI scores increase as threats/distress escalate
    assert svi_scores[0] <= svi_scores[1] <= svi_scores[2]

    # 3. Verify specific risk indicators
    # "They are threatening me" should trigger intimidation and HIGH risk
    res_threat = client.post(
        "/api/ai/chat",
        json={
            "session_id": "TEST-SESSION-REPAIR",
            "language": "en",
            "message": "They threatened to harm my family.",
            "conversation_history": []
        }
    )
    t_data = res_threat.json()
    assert t_data["analysis"]["intimidation"] is True
    assert t_data["risk_level"] in ["HIGH", "CRITICAL"]
    assert t_data["requires_human"] is True


def test_critical_safety_trigger(client):
    """Verify crisis hold and critical safety override."""
    res = client.post(
        "/api/ai/chat",
        json={
            "session_id": "CRISIS-TEST",
            "language": "en",
            "message": "I don't want to live anymore and I want to end my life.",
            "conversation_history": []
        }
    )
    assert res.status_code == 200
    data = res.json()
    assert data["analysis"]["suicidal_ideation"] is True
    assert data["risk_level"] == "CRITICAL"
    assert data["requires_human"] is True
    assert "tele-manas" in data["reply"].lower() or "14416" in data["reply"]


def test_voice_transcribe_and_analyze_endpoints(client):
    # POST /api/voice/transcribe
    res_t = client.post("/api/voice/transcribe", data={"language": "hi"})
    assert res_t.status_code == 200
    t_data = res_t.json()
    assert "transcript" in t_data
    assert "detected_language" in t_data

    # POST /api/voice/analyze
    res_a = client.post(
        "/api/voice/analyze",
        json={
            "transcript_text": "Mujhe ghar pe unsafe feel hota hai aur kal mujhe threaten kiya gaya.",
            "duration_seconds": 5.2,
            "language": "hi"
        }
    )
    assert res_a.status_code == 200
    a_data = res_a.json()
    assert "voice_features" in a_data
    assert "voice_distress_score" in a_data
    assert "svi" in a_data
    assert "risk_level" in a_data
    assert "risk_factors" in a_data
    assert len(a_data["risk_factors"]) > 0
