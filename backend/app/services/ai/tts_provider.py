from __future__ import annotations

import logging
from typing import Dict, Any, Optional
from io import BytesIO

from app.services.ai.interfaces import TextToSpeechProvider
from app.core.config import settings

logger = logging.getLogger(__name__)


class OpenAITTSProvider(TextToSpeechProvider):
    """
    Real Text-to-Speech provider using OpenAI TTS API (or compatible endpoint).

    Configuration via env vars:
      TTS_API_KEY             — Bearer token (falls back to WHISPER_API_KEY)
      EXTERNAL_TTS_ENDPOINT   — Base URL (default: https://api.openai.com/v1)
      WHISPER_MODEL           — TTS model id (default: tts-1)

    Falls back to MockTTSProvider when:
      - API key is not set
      - Network/API errors occur
    """

    def __init__(self, fallback: Optional[TextToSpeechProvider] = None):
        self.api_key = settings.TTS_API_KEY or settings.WHISPER_API_KEY
        self.api_base = (settings.EXTERNAL_TTS_ENDPOINT or "https://api.openai.com/v1").rstrip("/")
        self.model = "tts-1"
        self.timeout = 15
        self.enabled = bool(self.api_key)

        if fallback is None:
            from app.services.ai.mock_providers import MockTTSProvider
            fallback = MockTTSProvider()
        self.fallback = fallback

        self._client = None

    def _get_client(self):
        if self._client is None and self.enabled:
            try:
                from openai import OpenAI
                self._client = OpenAI(
                    api_key=self.api_key,
                    base_url=self.api_base,
                    timeout=self.timeout,
                )
            except Exception as exc:
                logger.warning("TTS client initialization failed: %s", exc)
                self.enabled = False
        return self._client

    def synthesize(self, text: str, language: str = "hi") -> Dict[str, Any]:
        if not self.enabled or not text:
            return self.fallback.synthesize(text, language=language)

        client = self._get_client()
        if client is None:
            return self.fallback.synthesize(text, language=language)

        try:
            voice_map = {
                "hi": "alloy",
                "en": "alloy",
                "bn": "alloy",
                "ta": "alloy",
                "te": "alloy",
                "gu": "alloy",
                "kn": "alloy",
                "ml": "alloy",
                "pa": "alloy",
                "or": "alloy",
                "as": "alloy",
                "ur": "alloy",
                "hinglish": "alloy",
            }
            voice = voice_map.get(language, "alloy")

            response = client.audio.speech.create(
                model=self.model,
                input=text,
                voice=voice,
                response_format="mp3",
            )

            audio_bytes = response.content
            if not audio_bytes:
                logger.warning("TTS returned empty audio, falling back.")
                return self.fallback.synthesize(text, language=language)

            return {
                "audio_bytes": audio_bytes,
                "audio_url": None,
                "format": "audio/mp3",
                "duration": max(1.0, len(text.split()) * 0.35),
                "provider": "OpenAI-TTS",
                "language": language,
                "text": text,
            }
        except Exception as exc:
            logger.warning("TTS synthesis failed (%s), falling back to mock provider.", exc)
            return self.fallback.synthesize(text, language=language)
