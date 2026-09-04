from typing import Dict, Any, List, Optional
from app.services.ai.interfaces import (
    SpeechToTextProvider,
    TextToSpeechProvider,
    LLMProvider
)
from app.services.ai.local_providers import (
    LocalRuleLLMProvider,
    LocalLanguageProvider,
    LocalSafetyClassifier,
    LocalSpeechFeatureExtractor
)
from app.schemas.schemas import AIConversationResult

class MockSTTProvider(SpeechToTextProvider):
    """
    Mock speech-to-text provider for zero-cost SIH evaluation and reliable demo testing.
    Handles known test benchmark phrases and provides realistic transcription metadata.
    """
    def __init__(self):
        self.supported_langs = ["hi", "en", "bn", "mr", "ta", "te", "gu", "kn", "ml", "pa", "or", "as", "ur"]

    def transcribe(self, audio_bytes: bytes, mime_type: str = "audio/webm", language_hint: str = "hi") -> Dict[str, Any]:
        # Validate that if audio_bytes is passed, it is non-empty
        if audio_bytes is not None and len(audio_bytes) > 0 and len(audio_bytes) < 32:
            # Corrupted / tiny audio
            raise ValueError("Audio payload too short or corrupted for transcription.")

        if language_hint == "hi":
            transcript = "Mujhe abhi bhi bahut darr lagta hai aur kal mujhe phir se threaten kiya gaya."
        elif language_hint == "en":
            transcript = "I still feel very afraid and I was threatened again yesterday."
        else:
            transcript = "Mujhe sahayata chahiye aur suraksha ki zaroorat hai."

        return {
            "transcript": transcript,
            "language": language_hint,
            "confidence": 0.95,
            "duration_seconds": 4.6,
            "provider": "Mock-IndicConformer-ZeroCost"
        }

    def detect_language_from_audio(self, audio_bytes: bytes) -> Dict[str, Any]:
        return {
            "language_code": "hi",
            "language_name": "Hindi",
            "confidence": 0.94
        }

    def get_supported_languages(self) -> List[str]:
        return self.supported_langs


class MockTTSProvider(TextToSpeechProvider):
    """
    Mock / Browser TTS provider.
    Instructs the frontend to use the HTML5 Web Speech API (speechSynthesis)
    for zero-cost, natural offline voice playback.
    """
    def synthesize(self, text: str, language: str = "hi") -> Dict[str, Any]:
        return {
            "audio_url": "/api/voice/sample-cue.mp3",
            "format": "audio/mp3",
            "duration": 3.2,
            "browser_tts_recommended": True,
            "text": text,
            "language": language,
            "provider": "Mock-BrowserSynthesis-Fallback"
        }


class MockLLMProvider(LocalRuleLLMProvider):
    """
    Mock LLM provider inheriting all controlled conversational stages and adaptive questioning
    from LocalRuleLLMProvider to guarantee realistic, non-empty, safe responses.
    """
    pass
