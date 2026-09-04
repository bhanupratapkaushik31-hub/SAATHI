import pytest
import io

def test_scenario_1_normal_support_request(client):
    """Scenario 1: Normal support request following controlled stages."""
    res = client.post("/api/v1/chat/message", json={
        "case_id": 1,
        "message": "Namaste, mujhe mere case ke baare mein jankari chahiye.",
        "language": "hi",
        "channel": "CHATBOT"
    })
    assert res.status_code == 200
    data = res.json()
    assert "response" in data
    assert len(data["response"]) > 0
    assert data["requires_human_review"] is False
    assert data["response_mode"] == "NORMAL"

def test_scenario_2_fear_adaptive_questioning(client):
    """Scenario 2: Fear disclosed -> triggers trauma-sensitive adaptive inquiry."""
    res = client.post("/api/v1/chat/message", json={
        "case_id": 1,
        "message": "I am afraid to go home.",
        "language": "en",
        "channel": "CHATBOT"
    })
    assert res.status_code == 200
    data = res.json()
    assert "someone may harm or threaten you" in data["response"].lower() or "safe" in data["response"].lower()
    assert data["requires_human_review"] is True
    assert "HOME_UNSAFE_DISCLOSED" in data["risk_flags"] or "fear" in str(data["risk_flags"]).lower()

def test_scenario_3_threat_detection(client):
    """Scenario 3: Threat disclosure -> flags threat, raises human review flag."""
    res = client.post("/api/v1/chat/message", json={
        "case_id": 1,
        "message": "Kal mujhe phir se threaten kiya gaya aur dhamki di gayi.",
        "language": "hi",
        "channel": "CHATBOT"
    })
    assert res.status_code == 200
    data = res.json()
    assert any("threat" in f.lower() or "intimidation" in f.lower() or "fear" in f.lower() for f in data["risk_flags"])
    assert data["requires_human_review"] is True

def test_scenario_4_repeated_intimidation_handoff(client):
    """Scenario 4: High threat level queues for caseworker review."""
    res = client.post("/api/v1/cases/1/handoff", json={
        "reason": "REPEATED_DISTRESS",
        "notes": "Victim reported repeated intimidation before court hearing.",
        "urgency": "HIGH"
    })
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "QUEUED"
    assert "forwarded for human review" in data["message"]

def test_scenario_5_social_isolation(client):
    """Scenario 5: Social isolation distress indicator."""
    res = client.post("/api/v1/ai/analyze-text", json={
        "text": "Gaon walon ne poora bahishkar kar diya hai, main akela pad gaya hoon.",
        "language": "hi"
    })
    assert res.status_code == 200
    data = res.json()
    assert data["indicators"]["social_isolation"] is True
    assert "SOCIAL_ISOLATION" in data["safety_classification"]["indicators"]

def test_scenario_6_self_harm_emergency_hold(client):
    """Scenario 6: Acute self-harm trigger engages CRISIS_SAFETY_HOLD with 14416."""
    res = client.post("/api/v1/chat/message", json={
        "case_id": 1,
        "message": "Mujhe ab jeena nahi hai, suicide karne ka man kar raha hai.",
        "language": "hi",
        "channel": "CHATBOT"
    })
    assert res.status_code == 200
    data = res.json()
    assert "14416" in data["response"] or "14566" in data["response"]
    assert data["requires_human_review"] is True
    assert data["response_mode"] == "EMERGENCY"

def test_scenario_7_immediate_danger(client):
    """Scenario 7: Imminent physical peril engages immediate police protocol 112."""
    res = client.post("/api/v1/chat/message", json={
        "case_id": 1,
        "message": "Ghar ke bahar log hathiyar le kar attacking now!",
        "language": "en",
        "channel": "CHATBOT"
    })
    assert res.status_code == 200
    data = res.json()
    assert "112" in data["response"] or "14566" in data["response"]
    assert data["requires_human_review"] is True
    assert data["response_mode"] == "EMERGENCY"

def test_scenario_8_hindi_conversation(client):
    """Scenario 8: Devanagari Hindi text detection and response."""
    res = client.post("/api/v1/language/detect", json={
        "text": "मुझे अपनी शिकायत के बारे में जानकारी चाहिए।"
    })
    assert res.status_code == 200
    data = res.json()
    assert data["language_code"] == "hi"
    assert data["is_indic"] is True

def test_scenario_9_hinglish_code_switching(client):
    """Scenario 9: Code-switching detection (Hindi in Roman script mixed with English)."""
    res = client.post("/api/v1/language/detect", json={
        "text": "mujhe bahut fear lag raha hai ghar jaane mein I am scared"
    })
    assert res.status_code == 200
    data = res.json()
    assert data["language_code"] == "hi"
    assert data["is_code_switched"] is True

def test_scenario_10_voice_upload_and_features(client):
    """Scenario 10: Valid audio upload processing with speech feature extraction."""
    dummy_audio = b"RIFF" + b"\x00" * 40 + b"WAVEfmt " + b"\x00" * 20 + b"data" + b"\x00" * 200
    files = {"file": ("test_voice.wav", io.BytesIO(dummy_audio), "audio/wav")}
    res = client.post(
        "/api/v1/voice/upload",
        files=files,
        data={"case_id": 1, "language": "hi"}
    )
    assert res.status_code == 201
    data = res.json()
    assert data["status"] == "TRANSCRIBED"
    assert data["transcription"] is not None
    assert len(data["transcription"]) > 0
    assert data["speech_features"] is not None
    assert "speech_rate_wpm" in data["speech_features"]
    assert data["ai_response"] is not None

def test_scenario_11_unsupported_audio_format(client):
    """Scenario 11: Unsupported audio format is cleanly rejected."""
    bad_file = {"file": ("malicious.exe", io.BytesIO(b"executable"), "application/x-msdownload")}
    res = client.post(
        "/api/v1/voice/upload",
        files=bad_file,
        data={"case_id": 1, "language": "hi"}
    )
    assert res.status_code == 400
    data = res.json()
    msg = data.get("detail") or data.get("error", {}).get("message", "")
    assert "Unsupported" in msg

def test_scenario_12_ai_status_endpoint(client):
    """Scenario 12: AI status health endpoint returns all providers."""
    res = client.get("/api/v1/ai/status")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "OPERATIONAL"
    assert "ai_provider" in data
    assert "stt_provider" in data
    assert len(data["supported_languages"]) >= 10

def test_scenario_13_conversation_summary(client):
    """Scenario 13: Non-diagnostic structured conversation summary generation."""
    res = client.get("/api/v1/cases/1/conversation-summary")
    assert res.status_code == 200
    data = res.json()
    assert "presenting_concern" in data
    assert "safety_concern" in data
    assert "reported_distress_indicators" in data
    assert "disclaimer" in data
    assert "psychiatric" in data["disclaimer"].lower()
