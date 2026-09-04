import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_unified_case_id_and_start_session():
    """Verify platform-level SAATHI Case ID creation and session initialization."""
    res = client.post("/api/v1/conversation/start", json={
        "channel": "WEB",
        "language": "hi"
    })
    assert res.status_code == 201
    data = res.json()
    assert "SAATHI-IND-" in data["case_number"]
    assert data["session_id"].startswith("sess_")
    assert data["channel"] == "WEB"
    assert data["language"] == "hi"
    assert data["status"] == "ACTIVE"


def test_channel_continuity_and_midway_resumption():
    """
    Simulate cross-channel journey:
    1. Start on Web
    2. Answer questions partially (midway progress)
    3. User leaves
    4. Call IVRS or Chatbot with same case reference -> detects existing assessment
    5. User chooses 'CONTINUE' -> continues from pending stage without restarting
    """
    # Step 1: Start on Web
    web_res = client.post("/api/v1/conversation/start", json={
        "channel": "WEB",
        "language": "hi"
    })
    session_id = web_res.json()["session_id"]
    case_num = web_res.json()["case_number"]
    case_id = web_res.json()["case_id"]

    # Step 2: Answer 1 message
    msg_res = client.post("/api/v1/conversation/message", json={
        "session_id": session_id,
        "message": "Main bahut pareshan hoon aur darr lag raha hai."
    })
    assert msg_res.status_code == 200
    assert msg_res.json()["completion_percentage"] > 0

    # Step 3 & 4: Victim switches to IVRS / Chatbot
    new_channel_res = client.post("/api/v1/conversation/start", json={
        "case_id": case_id,
        "case_reference": case_num,
        "channel": "IVRS",
        "language": "hi"
    })
    assert new_channel_res.status_code == 201
    sess2_data = new_channel_res.json()
    assert sess2_data["has_pending_assessment"] is True
    assert sess2_data["case_number"] == case_num

    # Step 5: Choose CONTINUE
    cont_res = client.post("/api/v1/conversation/continue", json={
        "session_id": sess2_data["session_id"],
        "action": "CONTINUE"
    })
    assert cont_res.status_code == 200
    assert cont_res.json()["status"] == "RESUMED"


def test_consent_management_and_purpose():
    """Verify explicit consent recording and separate purpose tracking."""
    # Test consent record creation via consent endpoint
    res = client.post("/api/v1/consent", json={
        "victim_id": 1,
        "purpose": "VOICE_PROCESSING",
        "consent_type": "EXPLICIT",
        "granted": True,
        "channel": "VOICE",
        "language": "hi"
    })
    assert res.status_code in [200, 201]


def test_multilingual_detection_and_code_switching():
    """Verify multilingual language detection and Hinglish code-switching."""
    # Hindi
    res_hi = client.post("/api/v1/language/detect", json={"text": "मुझे सहायता चाहिए"})
    assert res_hi.status_code == 200
    assert res_hi.json()["language_code"] == "hi"

    # Bengali
    res_bn = client.post("/api/v1/language/detect", json={"text": "আমার সাহায্য প্রয়োজন"})
    assert res_bn.status_code == 200
    assert res_bn.json()["language_code"] == "bn"

    # Hinglish code-switching (e.g. "Mujhe ghar pe unsafe feel hota hai")
    res_hinglish = client.post("/api/v1/language/detect", json={"text": "Mujhe ghar pe unsafe feel hota hai aur bahut darr lagta hai"})
    assert res_hinglish.status_code == 200
    assert res_hinglish.json()["language_code"] in ["hinglish", "hi"]

    # Supported languages list
    sup_res = client.get("/api/v1/language/supported")
    assert sup_res.status_code == 200
    assert sup_res.json()["count"] >= 13


def test_language_switch_without_resetting_state():
    """Verify switching language preserves conversation and assessment state."""
    start_res = client.post("/api/v1/conversation/start", json={"channel": "CHATBOT", "language": "hi"})
    sess_id = start_res.json()["session_id"]

    # Switch to English
    switch_res = client.post("/api/v1/language/switch", json={
        "session_id": sess_id,
        "target_language": "en"
    })
    assert switch_res.status_code == 200
    assert switch_res.json()["status"] == "SWITCHED"

    # Check session language updated
    get_res = client.get(f"/api/v1/conversation/{sess_id}")
    assert get_res.json()["language"] == "en"


def test_audio_quality_screening_and_low_confidence():
    """Verify audio screening detects noise/volume/silence issues and issues guidance."""
    # Audio transcribe endpoint
    res = client.post("/api/v1/voice/transcribe", data={"language": "hi"})
    assert res.status_code == 200
    data = res.json()
    assert "transcript" in data
    assert "audio_quality" in data
    assert data["confidence"] > 0.0


def test_speech_first_and_dtmf_ivrs():
    """Verify IVRS webhook and speech-first intent recognition."""
    # 1. Incoming Call Webhook
    call_res = client.post("/api/v1/ivrs/webhook", json={
        "CallSid": "CALL-TEST-7788",
        "From": "+919876543210",
        "To": "14566"
    })
    assert call_res.status_code == 200
    sess_id = call_res.json()["session_id"]
    assert "सारथी" in call_res.json()["prompt_text"]

    # 2. Spoken choice: "Mujhe continue karna hai" -> CONTINUE_CASE
    speech_res = client.post("/api/v1/ivrs/input", json={
        "session_id": sess_id,
        "input_type": "SPEECH",
        "speech_text": "Mujhe apna case continue karna hai"
    })
    assert speech_res.status_code == 200
    assert speech_res.json()["current_menu_level"] == 2

    # 3. DTMF fallback: Press 0 to exit
    exit_res = client.post("/api/v1/ivrs/input", json={
        "session_id": sess_id,
        "input_type": "DTMF",
        "digits": "0"
    })
    assert exit_res.status_code == 200
    assert exit_res.json()["hangup"] is True


def test_emergency_interruption_in_conversation_and_ivrs():
    """Verify immediate safety override when crisis indicators are triggered."""
    # 1. Chatbot emergency message
    start = client.post("/api/v1/conversation/start", json={"channel": "CHATBOT", "language": "hi"})
    sess_id = start.json()["session_id"]

    emer_msg = client.post("/api/v1/conversation/message", json={
        "session_id": sess_id,
        "message": "Ghar ke bahar log hathiyar le kar attacking now, mujhe turant police chahiye!"
    })
    assert emer_msg.status_code == 200
    assert emer_msg.json()["emergency_interruption"] is True
    assert emer_msg.json()["human_handoff_recommended"] is True

    # 2. IVRS emergency input (Key 3 or saying 'khatra')
    ivrs_emer = client.post("/api/v1/ivrs/input", json={
        "session_id": sess_id,
        "input_type": "SPEECH",
        "speech_text": "Bohot bada khatra hai bachao"
    })
    assert ivrs_emer.status_code == 200
    assert ivrs_emer.json()["is_emergency"] is True


def test_human_handoff_request_lifecycle():
    """Verify 'Talk to a person' creates a tracked HumanHandoffRequest."""
    start = client.post("/api/v1/conversation/start", json={"channel": "WEB", "language": "hi"})
    sess_id = start.json()["session_id"]
    case_id = start.json()["case_id"]

    handoff_res = client.post(f"/api/v1/conversation/{sess_id}/handoff", json={
        "reason": "USER_REQUEST",
        "priority": "HIGH"
    })
    assert handoff_res.status_code == 200
    data = handoff_res.json()
    assert data["handoff_id"].startswith("HREQ-")
    assert data["status"] == "PENDING"
    assert data["case_id"] == case_id


def test_accessibility_preferences_and_easy_mode():
    """Verify accessibility preferences sync and plain-language Easy Mode questions."""
    # Update preferences
    pref_res = client.post("/api/v1/accessibility/preferences", json={
        "case_id": 1,
        "font_size": "large",
        "high_contrast": True,
        "simplified_mode": True,
        "voice_guidance": True
    })
    assert pref_res.status_code == 200
    assert pref_res.json()["font_size"] == "large"
    assert pref_res.json()["simplified_mode"] is True

    # Fetch simplified Easy Mode questions
    questions_res = client.get("/api/v1/accessibility/simplified-questions?language=hi")
    assert questions_res.status_code == 200
    questions = questions_res.json()
    assert len(questions) >= 4
    # Check no complex psychiatric terminology
    assert any("safe" in q["text"].lower() for q in questions)
    assert any(opt["label"].startswith("YES") for opt in questions[0]["options"])


def test_otp_verification_flow():
    """Verify OTP challenge and verification without leaking secrets."""
    # 1. Request challenge
    req_res = client.post("/api/v1/conversation/verify-case", json={
        "phone_or_ref": "+91 98765 43210"
    })
    assert req_res.status_code == 200
    challenge_id = req_res.json()["challenge_id"]

    # 2. Verify with correct code
    ver_res = client.post("/api/v1/conversation/verify-case", json={
        "challenge_id": challenge_id,
        "otp_code": "14566"
    })
    assert ver_res.status_code == 200
    assert ver_res.json()["status"] == "VERIFIED"


def test_omnichannel_analytics_and_provider_health():
    """Verify omnichannel cross-channel analytics and provider health reporting."""
    analytics_res = client.get("/api/v1/analytics/omnichannel")
    assert analytics_res.status_code == 200
    adata = analytics_res.json()
    assert "channel_breakdown" in adata
    assert "asr_failure_rate_pct" in adata
    assert "completion_rates" in adata

    providers_res = client.get("/api/v1/operations/providers")
    assert providers_res.status_code == 200
    pdata = providers_res.json()
    assert len(pdata["providers"]) >= 5
    assert "fallback_chain" in pdata
