from typing import Dict, Any, List, Optional
from fastapi import APIRouter, Depends, UploadFile, File, Form, HTTPException, status
from pydantic import BaseModel
from app.schemas.schemas import (
    AIStatusOutput,
    SpeechFeatures,
    SafetyClassificationResult
)
from app.services.ai.factory import (
    get_ai_status,
    get_safety_classifier,
    get_speech_feature_provider,
    get_llm_provider,
    get_language_provider
)
from app.core.config import settings

router = APIRouter(prefix="/ai", tags=["AI & Voice Intelligence"])

class TextAnalysisRequest(BaseModel):
    text: str
    language: str = "hi"

class TextAnalysisResponse(BaseModel):
    text: str
    language: str
    detected_language: str
    indicators: Dict[str, Any]
    safety_classification: SafetyClassificationResult
    confidence: float
    requires_human_review: bool

class VoiceFeatureRequest(BaseModel):
    transcript_text: Optional[str] = None
    duration_seconds: float = 4.5

class AIChatRequest(BaseModel):
    session_id: Optional[str] = "session-default"
    language: str = "en"
    message: str
    conversation_history: Optional[List[Dict[str, Any]]] = []

class AIAnalysisDetail(BaseModel):
    distress: int
    fear: int
    anxiety: int
    trauma: int
    depression_indicator: int
    suicidal_ideation: bool
    intimidation: bool
    social_isolation: bool
    immediate_danger: bool

class AIChatResponse(BaseModel):
    reply: str
    analysis: AIAnalysisDetail
    svi: int
    risk_level: str
    recommended_action: str
    requires_human: bool
    demo_mode: bool = True

@router.get("/status", response_model=AIStatusOutput, summary="Get AI Provider Health & Status")
def get_status():
    """
    Returns operational health and provider configuration for:
    LLM, STT, TTS, Language detection, and Mock/Production mode.
    """
    return get_ai_status()

@router.get("/health", summary="Get AI Service Health & Configuration")
def get_ai_health():
    """
    Health check endpoint for AI provider configuration.
    """
    llm = get_llm_provider()
    return {
        "status": "OPERATIONAL",
        "ai_provider": settings.AI_PROVIDER,
        "external_enabled": settings.EXTERNAL_AI_ENABLED,
        "demo_mode": settings.AI_MOCK_MODE,
        "model": getattr(settings, "AI_MODEL", "saathi-indic-trauma-nlp-v2"),
        "llm_class": llm.__class__.__name__
    }

@router.post("/chat", response_model=AIChatResponse, summary="Process Conversational Chat Turn with Dynamic AI Analysis")
def ai_chat_endpoint(payload: AIChatRequest):
    """
    Core dynamic AI chat endpoint.
    Performs NLP distress analysis, SVI risk calculation, safety classification,
    and returns a contextually aware supportive reply without static hardcoded phrases.
    """
    if not payload.message or not payload.message.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Message field cannot be empty."
        )

    llm = get_llm_provider()

    # Check if external AI configured but unavailable without fallback
    if settings.AI_PROVIDER == "external" and settings.EXTERNAL_AI_ENABLED and not settings.EXTERNAL_LLM_ENDPOINT:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="AI service is not configured."
        )

    # Use LLM / Local NLP Reasoning Engine
    if hasattr(llm, "analyze_chat_turn"):
        result = llm.analyze_chat_turn(
            message=payload.message,
            language=payload.language,
            conversation_history=payload.conversation_history
        )
    else:
        # Fallback for external or custom LLM instance
        conv_res = llm.generate_conversation_response(
            user_message=payload.message,
            language=payload.language,
            stage="PRESENTING_CONCERN",
            conversation_context={"session_id": payload.session_id}
        )
        classifier = get_safety_classifier()
        safety = classifier.classify(payload.message)
        
        is_danger = "IMMEDIATE_DANGER" in safety.indicators
        is_self_harm = "SELF_HARM" in safety.indicators
        is_threat = "THREAT" in safety.indicators or "INTIMIDATION" in safety.indicators

        distress = 90 if (is_danger or is_self_harm) else (65 if is_threat else 30)
        svi = 85 if (is_danger or is_self_harm) else (60 if is_threat else 25)
        risk = "CRITICAL" if (is_danger or is_self_harm) else ("HIGH" if is_threat else "MODERATE")

        result = {
            "reply": conv_res.response,
            "analysis": {
                "distress": distress,
                "fear": 80 if is_threat else 20,
                "anxiety": 60 if is_threat else 30,
                "trauma": 70 if is_threat else 20,
                "depression_indicator": 80 if is_self_harm else 20,
                "suicidal_ideation": is_self_harm,
                "intimidation": is_threat,
                "social_isolation": "SOCIAL_ISOLATION" in safety.indicators,
                "immediate_danger": is_danger
            },
            "svi": svi,
            "risk_level": risk,
            "recommended_action": safety.action_required or "ROUTINE_MONITORING",
            "requires_human": safety.requires_human_review
        }

    return AIChatResponse(
        reply=result["reply"],
        analysis=AIAnalysisDetail(**result["analysis"]),
        svi=result["svi"],
        risk_level=result["risk_level"],
        recommended_action=result["recommended_action"],
        requires_human=result["requires_human"],
        demo_mode=settings.AI_MOCK_MODE
    )

@router.post("/analyze-text", response_model=TextAnalysisResponse, summary="Analyze Text for Distress & Safety Indicators")
def analyze_text(payload: TextAnalysisRequest):
    """
    NLP extraction endpoint identifying fear, intimidation, sleep disturbance,
    social isolation, and red-flag safety signals without psychiatric diagnosis.
    """
    lang_provider = get_language_provider()
    lang_info = lang_provider.detect_language(payload.text)
    detected_lang = lang_info.get("language_code", payload.language)

    llm = get_llm_provider()
    semantics = llm.extract_semantic_indicators(payload.text, detected_lang)

    classifier = get_safety_classifier()
    safety = classifier.classify(payload.text)

    requires_human = safety.requires_human_review or (lang_info.get("confidence", 1.0) < 0.70)

    return TextAnalysisResponse(
        text=payload.text,
        language=payload.language,
        detected_language=lang_info.get("language_name", "Hindi"),
        indicators=semantics,
        safety_classification=safety,
        confidence=lang_info.get("confidence", 0.95),
        requires_human_review=requires_human
    )

@router.post("/analyze-voice", response_model=SpeechFeatures, summary="Extract Acoustic Prosodic Features")
def analyze_voice_features(payload: VoiceFeatureRequest):
    """
    Extracts numerical speech measurements (speech rate, pause ratio, energy, pitch variance proxy).
    Used as behavioral decision support; strictly non-diagnostic.
    """
    provider = get_speech_feature_provider()
    return provider.extract_features(
        audio_bytes=None,
        duration_seconds=payload.duration_seconds,
        transcript_text=payload.transcript_text or ""
    )
