from abc import ABC, abstractmethod
from typing import Dict, Any, List, Optional
from app.schemas.schemas import (
    AIConversationResult,
    SafetyClassificationResult,
    SpeechFeatures
)

class LLMProvider(ABC):
    """
    Provider interface for conversational reasoning, trauma-informed response generation,
    and semantic indicator extraction.
    """
    @abstractmethod
    def generate_conversation_response(
        self,
        user_message: str,
        language: str,
        stage: str,
        conversation_context: Dict[str, Any]
    ) -> AIConversationResult:
        """Generates a trauma-informed, controlled stage response validated against Pydantic schema."""
        pass

    @abstractmethod
    def extract_semantic_indicators(self, utterance: str, language: str) -> Dict[str, Any]:
        """Extracts structured distress/threat indicators from text without clinical diagnosis."""
        pass


class SpeechToTextProvider(ABC):
    """
    Provider interface for speech recognition (STT/ASR) with audio validation and language hint.
    """
    @abstractmethod
    def transcribe(self, audio_bytes: bytes, mime_type: str = "audio/webm", language_hint: str = "hi") -> Dict[str, Any]:
        """
        Transcribes audio data.
        Returns dict with: transcript (str), language (str), confidence (float), duration_seconds (float), provider (str).
        Must raise an exception or return failure status if transcription could not be completed.
        """
        pass

    @abstractmethod
    def detect_language_from_audio(self, audio_bytes: bytes) -> Dict[str, Any]:
        """Detects spoken language directly from audio stream if supported."""
        pass

    @abstractmethod
    def get_supported_languages(self) -> List[str]:
        """Returns list of supported language codes."""
        pass


class TextToSpeechProvider(ABC):
    """
    Provider interface for text-to-speech synthesis (TTS).
    """
    @abstractmethod
    def synthesize(self, text: str, language: str = "hi") -> Dict[str, Any]:
        """Returns dict with audio_url / base64 audio, format, duration, provider."""
        pass


class LanguageDetectionProvider(ABC):
    """
    Provider interface for text/transcription language and code-switching detection.
    """
    @abstractmethod
    def detect_language(self, text: str) -> Dict[str, Any]:
        """
        Detects language code, language name, confidence, and code-switching flag.
        Supports 13 Indian languages + Hinglish.
        """
        pass


class SafetyClassifier(ABC):
    """
    Independent safety screening layer executed before LLM processing.
    """
    @abstractmethod
    def classify(self, text: str, conversation_context: Optional[Dict[str, Any]] = None) -> SafetyClassificationResult:
        """
        Screens for red flags:
        IMMEDIATE_DANGER, SELF_HARM, SUICIDAL_IDEATION, THREAT, RETALIATION_FEAR,
        SEVERE_DISTRESS, PANIC, SOCIAL_ISOLATION, INTIMIDATION, HOME_UNSAFE, CHILD_SAFETY_CONCERN.
        """
        pass


class EmotionFeatureProvider(ABC):
    """
    Acoustic prosodic feature extraction provider.
    Calculates numerical measurements (speech rate, pause ratio, energy, pitch variance proxy).
    Strictly non-diagnostic.
    """
    @abstractmethod
    def extract_features(
        self,
        audio_bytes: Optional[bytes] = None,
        duration_seconds: float = 0.0,
        transcript_text: str = ""
    ) -> SpeechFeatures:
        """Extracts numerical acoustic features."""
        pass


class EmotionClassifierProvider(ABC):
    """
    Lightweight emotion inference provider.
    Combines lexical text cues with acoustic proxies to produce coarse emotion labels.
    Strictly non-diagnostic and intended as a supporting signal only.
    """
    @abstractmethod
    def classify(
        self,
        transcript_text: str,
        acoustic_features: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        """
        Returns dict with:
          primary_emotion, secondary_emotion, emotion_scores, confidence
        """
        pass
