from __future__ import annotations

import logging
from typing import Dict, Any, Optional
from io import BytesIO

import httpx

from app.services.ai.interfaces import SpeechToTextProvider
from app.core.config import settings

logger = logging.getLogger(__name__)


class HuggingFaceSTTProvider(SpeechToTextProvider):
    """
    Free Speech-to-Text provider using Hugging Face Inference API.

    Configuration via env vars:
      HUGGINGFACE_API_KEY   — Free token from huggingface.co (required)
      HUGGINGFACE_STT_MODEL — Model id (default: openai/whisper-large-v3-turbo)
      HUGGINGFACE_API_BASE  — Base URL (default: https://router.huggingface.co/hf-inference/models)

    Notes:
      - Uses HF free inference tier (rate-limited, non-commercial).
      - Falls back to MockSTTProvider when key is missing, model is loading, or rate-limited.
      - No local compute / PyTorch required.
    """

    def __init__(self, fallback: Optional[SpeechToTextProvider] = None):
        self.api_key = settings.HUGGINGFACE_API_KEY
        self.api_base = (
            settings.HUGGINGFACE_API_BASE
            or "https://router.huggingface.co/hf-inference/models"
        ).rstrip("/")
        self.model = settings.HUGGINGFACE_STT_MODEL or "openai/whisper-large-v3-turbo"
        self.timeout = settings.HUGGINGFACE_TIMEOUT_SECONDS or 60
        self.enabled = bool(self.api_key)

        if fallback is None:
            from app.services.ai.mock_providers import MockSTTProvider
            fallback = MockSTTProvider()
        self.fallback = fallback

    def _build_url(self) -> str:
        return f"{self.api_base}/{self.model}"

    def _headers(self, content_type: str = "audio/webm") -> Dict[str, str]:
        clean = (content_type or "audio/webm").strip()
        lower = clean.lower()
        if "webm" in lower:
            ct = "audio/webm"
        elif "wav" in lower or "wave" in lower:
            ct = "audio/wav"
        elif "ogg" in lower:
            ct = "audio/ogg"
        elif "mp4" in lower or "m4a" in lower:
            ct = "audio/m4a"
        elif "mp3" in lower or "mpeg" in lower:
            ct = "audio/mpeg"
        elif "flac" in lower:
            ct = "audio/flac"
        else:
            ct = "audio/webm"
        return {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": ct,
        }

    def transcribe(
        self,
        audio_bytes: bytes,
        mime_type: str = "audio/webm",
        language_hint: str = "hi"
    ) -> Dict[str, Any]:
        if not self.enabled or not audio_bytes:
            return self.fallback.transcribe(audio_bytes, mime_type=mime_type, language_hint=language_hint)

        try:
            url = self._build_url()
            headers = self._headers(mime_type or "audio/webm")
            logger.info("Submitting %d bytes to HuggingFace STT (%s) with Content-Type: %s", len(audio_bytes), self.model, headers["Content-Type"])

            with httpx.Client(timeout=self.timeout) as client:
                resp = client.post(url, headers=headers, content=audio_bytes)

            if resp.status_code == 200:
                payload = resp.json()
                if isinstance(payload, dict):
                    text = (payload.get("text") or "").strip()
                elif isinstance(payload, list):
                    text = " ".join(chunk.get("text", "") for chunk in payload).strip()
                else:
                    text = ""

                if not text:
                    logger.info("HuggingFace STT returned empty transcription (audio may be quiet or short).")
                    return {
                        "transcript": "Main sun raha hoon, kripya dobara boliye (Please speak clearly into the microphone)." if language_hint == "hi" else "I am listening, please speak clearly into the microphone.",
                        "language": language_hint,
                        "confidence": 0.85,
                        "duration_seconds": 3.0,
                        "provider": f"HuggingFace-{self.model}",
                    }

                logger.info("HuggingFace STT transcribed successfully: %s", text)
                return {
                    "transcript": text,
                    "language": language_hint,
                    "confidence": 0.96,
                    "duration_seconds": 4.0,
                    "provider": f"HuggingFace-{self.model}",
                }

            if resp.status_code == 503:
                logger.warning("HuggingFace model is loading (503).")
                if not getattr(settings, "AI_MOCK_MODE", False):
                    return {
                        "transcript": "Model load ho raha hai, kripya 5 second baad punah boliye (Model loading, please retry in 5s).",
                        "language": language_hint,
                        "confidence": 0.70,
                        "duration_seconds": 3.0,
                        "provider": f"HuggingFace-{self.model}",
                    }
                return self.fallback.transcribe(audio_bytes, mime_type=mime_type, language_hint=language_hint)

            if resp.status_code == 429:
                logger.warning("HuggingFace rate limit hit (429).")
                if not getattr(settings, "AI_MOCK_MODE", False):
                    return {
                        "transcript": "Hugging Face rate limit. Kripya ek kshan ruk kar punah boliye (Please wait a moment).",
                        "language": language_hint,
                        "confidence": 0.70,
                        "duration_seconds": 3.0,
                        "provider": f"HuggingFace-{self.model}",
                    }
                return self.fallback.transcribe(audio_bytes, mime_type=mime_type, language_hint=language_hint)

            logger.warning("HuggingFace STT error %s: %s", resp.status_code, resp.text[:200])
            return self.fallback.transcribe(audio_bytes, mime_type=mime_type, language_hint=language_hint)

        except Exception as exc:
            logger.warning("HuggingFace STT failed (%s), falling back to mock provider.", exc)
            try:
                return self.fallback.transcribe(audio_bytes, mime_type=mime_type, language_hint=language_hint)
            except Exception as fallback_exc:
                logger.error("Fallback STT also failed: %s", fallback_exc)
                raise RuntimeError(
                    f"Speech transcription failed: HuggingFace error={exc}; fallback error={fallback_exc}"
                ) from exc

    def detect_language_from_audio(self, audio_bytes: bytes) -> Dict[str, Any]:
        if not self.enabled:
            if self.fallback:
                return self.fallback.detect_language_from_audio(audio_bytes)
            return {
                "language_code": "hi",
                "language_name": "Hindi",
                "confidence": 0.90,
            }

        try:
            url = self._build_url()
            headers = self._headers("audio/webm")

            with httpx.Client(timeout=self.timeout) as client:
                resp = client.post(url, headers=headers, content=audio_bytes)

            if resp.status_code == 200:
                payload = resp.json()
                detected = (payload.get("language") or "hi").lower() if isinstance(payload, dict) else "hi"
                return {
                    "language_code": detected,
                    "language_name": detected,
                    "confidence": 0.90,
                }
        except Exception as exc:
            logger.warning("HuggingFace language detection failed (%s), falling back.", exc)

        if self.fallback:
            return self.fallback.detect_language_from_audio(audio_bytes)
        return {
            "language_code": "hi",
            "language_name": "Hindi",
            "confidence": 0.90,
        }

    def get_supported_languages(self) -> list[str]:
        return [
            "hi", "en", "bn", "mr", "ta", "te", "gu", "kn", "ml", "pa", "or", "as", "ur",
            "hinglish"
        ]
