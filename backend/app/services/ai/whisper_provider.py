from __future__ import annotations

import logging
from typing import Dict, Any, Optional
from io import BytesIO

from app.services.ai.interfaces import SpeechToTextProvider
from app.core.config import settings

logger = logging.getLogger(__name__)


class WhisperSTTProvider(SpeechToTextProvider):
    """
    Real Speech-to-Text provider using OpenAI Whisper API (or any OpenAI-compatible endpoint).

    Configuration via env vars:
      WHISPER_API_KEY       — Bearer token for the API
      WHISPER_API_BASE      — Base URL (default: https://api.openai.com/v1)
      WHISPER_MODEL         — Model id (default: whisper-1)
      WHISPER_TIMEOUT_SECONDS — Request timeout (default: 15)

    Falls back to MockSTTProvider when:
      - WHISPER_API_KEY is not set
      - Network/API errors occur
      - Audio transcription returns empty result
    """

    def __init__(self, fallback: Optional[SpeechToTextProvider] = None):
        self.api_key = settings.WHISPER_API_KEY or settings.STT_API_KEY
        self.api_base = (settings.WHISPER_API_BASE or "https://api.openai.com/v1").rstrip("/")
        self.model = settings.WHISPER_MODEL or "whisper-1"
        self.timeout = settings.WHISPER_TIMEOUT_SECONDS or 15
        self.enabled = bool(self.api_key)

        if fallback is None:
            from app.services.ai.mock_providers import MockSTTProvider
            fallback = MockSTTProvider()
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
                logger.warning("Whisper client initialization failed: %s", exc)
                self.enabled = False
        return self._client

    def transcribe(
        self,
        audio_bytes: bytes,
        mime_type: str = "audio/webm",
        language_hint: str = "hi"
    ) -> Dict[str, Any]:
        if not self.enabled or not audio_bytes:
            return self.fallback.transcribe(audio_bytes, mime_type=mime_type, language_hint=language_hint)

        client = self._get_client()
        if client is None:
            return self.fallback.transcribe(audio_bytes, mime_type=mime_type, language_hint=language_hint)

        try:
            # Map common MIME types to extensions Whisper accepts
            ext_map = {
                "audio/webm": ".webm",
                "audio/ogg": ".ogg",
                "audio/mp4": ".mp4",
                "audio/mpeg": ".mp3",
                "audio/mp3": ".mp3",
                "audio/wav": ".wav",
                "audio/x-wav": ".wav",
                "audio/wave": ".wav",
                "audio/x-m4a": ".m4a",
                "audio/m4a": ".m4a",
            }
            ext = ext_map.get((mime_type or "").lower(), ".webm")
            filename = f"audio{ext}"

            audio_file = BytesIO(audio_bytes)
            audio_file.name = filename

            response = client.audio.transcriptions.create(
                model=self.model,
                file=audio_file,
                language=language_hint if language_hint != "hinglish" else "hi",
                response_format="json",
            )

            text = (getattr(response, "text", "") or "").strip()
            if not text:
                logger.warning("Whisper returned empty transcription, falling back.")
                return self.fallback.transcribe(audio_bytes, mime_type=mime_type, language_hint=language_hint)

            return {
                "transcript": text,
                "language": language_hint,
                "confidence": float(getattr(response, "confidence", 0.92)),
                "duration_seconds": float(getattr(response, "duration", 4.0)),
                "provider": "OpenAI-Whisper",
            }
        except Exception as exc:
            logger.warning("Whisper transcription failed (%s), falling back to mock provider.", exc)
            try:
                return self.fallback.transcribe(audio_bytes, mime_type=mime_type, language_hint=language_hint)
            except Exception as fallback_exc:
                logger.error("Fallback STT also failed: %s", fallback_exc)
                raise RuntimeError(f"Speech transcription failed: Whisper error={exc}; fallback error={fallback_exc}") from exc

    def detect_language_from_audio(self, audio_bytes: bytes) -> Dict[str, Any]:
        if not self.enabled:
            if self.fallback:
                return self.fallback.detect_language_from_audio(audio_bytes)
            return {
                "language_code": "hi",
                "language_name": "Hindi",
                "confidence": 0.90,
            }

        client = self._get_client()
        if client is None:
            if self.fallback:
                return self.fallback.detect_language_from_audio(audio_bytes)
            return {
                "language_code": "hi",
                "language_name": "Hindi",
                "confidence": 0.90,
            }

        try:
            audio_file = BytesIO(audio_bytes)
            audio_file.name = "audio.webm"
            response = client.audio.transcriptions.create(
                model=self.model,
                file=audio_file,
                response_format="json",
            )
            lang = getattr(response, "language", "hi") or "hi"
            return {
                "language_code": lang,
                "language_name": lang,
                "confidence": float(getattr(response, "confidence", 0.90)),
            }
        except Exception as exc:
            logger.warning("Whisper language detection failed (%s), falling back.", exc)
            if self.fallback:
                return self.fallback.detect_language_from_audio(audio_bytes)
            return {
                "language_code": "hi",
                "language_name": "Hindi",
                "confidence": 0.90,
            }

    def get_supported_languages(self) -> list[str]:
        # Whisper supports these Indian languages natively
        return [
            "hi", "en", "bn", "mr", "ta", "te", "gu", "kn", "ml", "pa", "or", "as", "ur",
            "hinglish"
        ]
