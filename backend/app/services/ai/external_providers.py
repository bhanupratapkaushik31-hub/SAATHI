import json
import logging
from typing import Dict, Any, List, Optional
import httpx
from app.services.ai.interfaces import (
    LLMProvider,
    SpeechToTextProvider,
    TextToSpeechProvider
)
from app.services.ai.local_providers import LocalRuleLLMProvider, LocalSpeechFeatureExtractor
from app.services.ai.mock_providers import MockSTTProvider, MockTTSProvider
from app.schemas.schemas import AIConversationResult
from app.core.config import settings

logger = logging.getLogger(__name__)

class ConfigurableExternalLLMProvider(LLMProvider):
    """
    External LLM integration supporting OpenAI-compatible or custom REST endpoints.
    Always falls back to LocalRuleLLMProvider on network errors, timeouts, or invalid schemas.
    """
    def __init__(self):
        self.fallback = LocalRuleLLMProvider()
        self.endpoint = settings.EXTERNAL_LLM_ENDPOINT
        self.api_key = settings.LLM_API_KEY
        self.enabled = settings.EXTERNAL_AI_ENABLED and bool(self.endpoint)

    def extract_semantic_indicators(self, utterance: str, language: str) -> Dict[str, Any]:
        return self.fallback.extract_semantic_indicators(utterance, language)

    def analyze_chat_turn(self, message: str, language: str = "en", conversation_history: Optional[List[Dict[str, Any]]] = None) -> Dict[str, Any]:
        return self.fallback.analyze_chat_turn(message, language, conversation_history)

    def generate_conversation_response(
        self,
        user_message: str,
        language: str,
        stage: str,
        conversation_context: Dict[str, Any]
    ) -> AIConversationResult:
        if not self.enabled:
            return self.fallback.generate_conversation_response(
                user_message, language, stage, conversation_context
            )

        try:
            prompt = (
                f"You are SAATHI, an empathetic trauma-informed assistant for victims of atrocities in India. "
                f"Strict instructions: Never diagnose psychiatric disorders. Never make legal conclusions. "
                f"Use simple language. Respect 'prefer not to answer'. Current stage: {stage}. Language: {language}. "
                f"User message: {user_message}. Output JSON with keys: response, language, stage, intent, "
                f"indicators, follow_up_question, risk_signals, requires_human_review, support_options, confidence, response_mode."
            )

            headers = {"Authorization": f"Bearer {self.api_key}"} if self.api_key else {}
            payload = {
                "model": "saathi-trauma-assistant",
                "messages": [{"role": "user", "content": prompt}],
                "temperature": 0.3
            }

            with httpx.Client(timeout=4.0) as client:
                resp = client.post(self.endpoint, json=payload, headers=headers)
                if resp.status_code == 200:
                    data = resp.json()
                    content = data["choices"][0]["message"]["content"]
                    parsed = json.loads(content)
                    return AIConversationResult.model_validate(parsed)
                else:
                    logger.warning(f"External LLM error {resp.status_code}, activating graceful fallback.")
                    return self.fallback.generate_conversation_response(
                        user_message, language, stage, conversation_context
                    )
        except Exception as e:
            logger.warning(f"External LLM invocation failed ({e}), using deterministic fallback.")
            return self.fallback.generate_conversation_response(
                user_message, language, stage, conversation_context
            )


class ConfigurableExternalSTTProvider(SpeechToTextProvider):
    """
    External Speech-to-Text provider (e.g. Bhashini / Whisper) with fallback to mock.
    Never pretends a failed transcription succeeded.
    """
    def __init__(self):
        self.fallback = MockSTTProvider()
        self.endpoint = settings.EXTERNAL_STT_ENDPOINT
        self.api_key = settings.STT_API_KEY
        self.enabled = settings.EXTERNAL_AI_ENABLED and bool(self.endpoint)

    def transcribe(self, audio_bytes: bytes, mime_type: str = "audio/webm", language_hint: str = "hi") -> Dict[str, Any]:
        if not self.enabled:
            return self.fallback.transcribe(audio_bytes, mime_type=mime_type, language_hint=language_hint)

        try:
            files = {"file": ("audio.webm", audio_bytes, mime_type)}
            data = {"language": language_hint}
            headers = {"Authorization": f"Bearer {self.api_key}"} if self.api_key else {}

            with httpx.Client(timeout=6.0) as client:
                resp = client.post(self.endpoint, files=files, data=data, headers=headers)
                if resp.status_code == 200:
                    res_json = resp.json()
                    return {
                        "transcript": res_json.get("text") or res_json.get("transcript", ""),
                        "language": res_json.get("language", language_hint),
                        "confidence": float(res_json.get("confidence", 0.90)),
                        "duration_seconds": float(res_json.get("duration", 4.0)),
                        "provider": "ConfiguredExternal-ASR"
                    }
                else:
                    raise RuntimeError(f"External ASR endpoint returned HTTP {resp.status_code}")
        except Exception as e:
            logger.error(f"External STT failed: {e}")
            raise RuntimeError(f"External speech transcription failed: {e}")

    def detect_language_from_audio(self, audio_bytes: bytes) -> Dict[str, Any]:
        return self.fallback.detect_language_from_audio(audio_bytes)

    def get_supported_languages(self) -> List[str]:
        return self.fallback.get_supported_languages()
