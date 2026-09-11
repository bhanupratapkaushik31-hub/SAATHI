import datetime
from typing import Dict, Any
from app.core.config import settings
from app.services.ai.interfaces import (
    LLMProvider,
    SpeechToTextProvider,
    TextToSpeechProvider,
    LanguageDetectionProvider,
    SafetyClassifier,
    EmotionFeatureProvider,
    EmotionClassifierProvider
)
from app.services.ai.mock_providers import MockSTTProvider, MockTTSProvider, MockLLMProvider
from app.services.ai.local_providers import (
    LocalRuleLLMProvider,
    LocalLanguageProvider,
    LocalSafetyClassifier,
    LocalSpeechFeatureExtractor,
    LocalEmotionClassifier
)
from app.services.ai.external_providers import (
    ConfigurableExternalLLMProvider,
    ConfigurableExternalSTTProvider,
    HuggingFaceEmotionClassifier
)
from app.services.ai.tts_provider import OpenAITTSProvider
from app.services.ai.whisper_provider import WhisperSTTProvider
from app.services.ai.huggingface_provider import HuggingFaceSTTProvider

_llm_instance = None
_stt_instance = None
_tts_instance = None
_lang_instance = None
_safety_instance = None
_emotion_instance = None
_emotion_classifier_instance = None

def get_llm_provider() -> LLMProvider:
    global _llm_instance
    if _llm_instance is None:
        has_real_key = bool(
            getattr(settings, "GROQ_API_KEY", "")
            or getattr(settings, "GEMINI_API_KEY", "")
            or getattr(settings, "OPENAI_API_KEY", "")
            or getattr(settings, "OPENROUTER_API_KEY", "")
            or getattr(settings, "LLM_API_KEY", "")
            or getattr(settings, "EXTERNAL_LLM_ENDPOINT", "")
        )
        provider_mode = (getattr(settings, "LLM_PROVIDER", "") or getattr(settings, "AI_PROVIDER", "") or "mock").lower()

        if has_real_key or provider_mode in ["external", "groq", "gemini", "openai", "openrouter"]:
            _llm_instance = ConfigurableExternalLLMProvider()
        elif provider_mode == "local":
            _llm_instance = LocalRuleLLMProvider()
        else:
            _llm_instance = MockLLMProvider()
    return _llm_instance

def get_stt_provider() -> SpeechToTextProvider:
    global _stt_instance
    if _stt_instance is None:
        mode = (getattr(settings, "STT_PROVIDER", "") or getattr(settings, "ASR_PROVIDER", "") or "mock").lower()
        has_hf_key = bool(getattr(settings, "HUGGINGFACE_API_KEY", ""))
        if mode == "huggingface" or (has_hf_key and mode not in ["mock", "whisper"]):
            _stt_instance = HuggingFaceSTTProvider()
        elif mode == "whisper":
            _stt_instance = WhisperSTTProvider()
        elif mode == "external" and settings.EXTERNAL_AI_ENABLED:
            _stt_instance = ConfigurableExternalSTTProvider()
        else:
            _stt_instance = MockSTTProvider()
    return _stt_instance

def get_tts_provider() -> TextToSpeechProvider:
    global _tts_instance
    if _tts_instance is None:
        mode = (settings.TTS_PROVIDER or "mock").lower()
        if mode == "external":
            _tts_instance = OpenAITTSProvider()
        else:
            _tts_instance = MockTTSProvider()
    return _tts_instance

def get_language_provider() -> LanguageDetectionProvider:
    global _lang_instance
    if _lang_instance is None:
        _lang_instance = LocalLanguageProvider()
    return _lang_instance

def get_safety_classifier() -> SafetyClassifier:
    global _safety_instance
    if _safety_instance is None:
        _safety_instance = LocalSafetyClassifier()
    return _safety_instance

def get_speech_feature_provider() -> EmotionFeatureProvider:
    global _emotion_instance
    if _emotion_instance is None:
        _emotion_instance = LocalSpeechFeatureExtractor()
    return _emotion_instance

def get_emotion_classifier_provider() -> EmotionClassifierProvider:
    global _emotion_classifier_instance
    if _emotion_classifier_instance is None:
        if settings.HUGGINGFACE_EMOTION_ENABLED and settings.EXTERNAL_AI_ENABLED:
            _emotion_classifier_instance = HuggingFaceEmotionClassifier()
        else:
            _emotion_classifier_instance = LocalEmotionClassifier()
    return _emotion_classifier_instance

def get_ai_status() -> Dict[str, Any]:
    stt = get_stt_provider()
    return {
        "status": "OPERATIONAL",
        "ai_provider": settings.AI_PROVIDER,
        "stt_provider": settings.STT_PROVIDER,
        "tts_provider": settings.TTS_PROVIDER,
        "language_provider": settings.LANGUAGE_PROVIDER,
        "mock_mode": settings.AI_MOCK_MODE,
        "external_enabled": settings.EXTERNAL_AI_ENABLED,
        "supported_languages": stt.get_supported_languages(),
        "stt_class": stt.__class__.__name__,
        "timestamp": datetime.datetime.utcnow()
    }
