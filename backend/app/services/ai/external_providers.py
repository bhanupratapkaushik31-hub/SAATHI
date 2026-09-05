import json
import logging
from typing import Dict, Any, List, Optional
import httpx
from app.services.ai.interfaces import (
    LLMProvider,
    SpeechToTextProvider,
    TextToSpeechProvider,
    EmotionClassifierProvider
)
from app.services.ai.local_providers import LocalRuleLLMProvider, LocalSpeechFeatureExtractor, LocalEmotionClassifier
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


class HuggingFaceEmotionClassifier(EmotionClassifierProvider):
    """
    RoBERTa-based sentiment/emotion classifier via Hugging Face Inference API.
    Default model: cardiffnlp/twitter-roberta-base-sentiment
    Falls back to LocalEmotionClassifier on network/API errors.
    """
    def __init__(self):
        self.fallback = LocalEmotionClassifier()
        self.api_key = settings.HUGGINGFACE_API_KEY
        self.api_base = (
            settings.HUGGINGFACE_API_BASE
            or "https://router.huggingface.co/hf-inference/models"
        ).rstrip("/")
        self.model = settings.HUGGINGFACE_EMOTION_MODEL or "cardiffnlp/twitter-roberta-base-sentiment"
        self.timeout = settings.HUGGINGFACE_TIMEOUT_SECONDS or 60
        self.enabled = settings.HUGGINGFACE_EMOTION_ENABLED and bool(self.api_key)

    def _build_url(self) -> str:
        return f"{self.api_base}/{self.model}"

    def _headers(self) -> Dict[str, str]:
        headers = {"Content-Type": "application/json"}
        if self.api_key:
            headers["Authorization"] = f"Bearer {self.api_key}"
        return headers

    def _map_sentiment_to_emotions(self, sentiment_label: str, sentiment_score: float, transcript_text: str) -> Dict[str, Any]:
        t_lower = (transcript_text or "").lower()
        base_scores = {
            "fear": 0.0,
            "sadness": 0.0,
            "anger": 0.0,
            "anxiety": 0.0,
            "hopelessness": 0.0,
            "loneliness": 0.0,
            "shame": 0.0,
            "relief": 0.0
        }

        if sentiment_label == "positive":
            base_scores["relief"] = sentiment_score
            return base_scores

        if sentiment_label == "neutral":
            return base_scores

        # For negative sentiment, use lexical cues to distribute score across emotions
        negative_keywords = {
            "fear": ["scared", "fear", "afraid", "panic", "terrified", "darr", "dar", "daravna", "ghabrahat", "khatra"],
            "sadness": ["sad", "cry", "crying", "hurt", "pain", "grief", "dukhi", "rona", "ro rahi", "dard", "takleef"],
            "anger": ["angry", "furious", "rage", "hate", "unfair", "gussa", "naraz", "bekarar", "anyay"],
            "anxiety": ["anxious", "worry", "worried", "stress", "stressed", "restless", "chinta", "pareshan", "tension", "ghabrana"],
            "hopelessness": ["hopeless", "give up", "no way", "nothing left", "koi rasta nahi", "sab bekaar", "jeena nahi"],
            "loneliness": ["alone", "isolated", "nobody", "no one", "lonely", "akela", "koi nahi", "tanha"],
            "shame": ["ashamed", "embarrassed", "humiliated", "guilt", "guilty", "sharm", "saja", "gunehgaar"]
        }

        matched_emotions = []
        for emotion, keywords in negative_keywords.items():
            if any(word in t_lower for word in keywords):
                matched_emotions.append(emotion)

        if not matched_emotions:
            matched_emotions = ["fear", "anxiety", "sadness"]

        distributed_score = sentiment_score / len(matched_emotions)
        for emotion in matched_emotions:
            base_scores[emotion] = round(distributed_score, 3)

        return base_scores

    def classify(self, transcript_text: str, acoustic_features: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        if not self.enabled:
            return self.fallback.classify(transcript_text, acoustic_features)

        try:
            payload = {"inputs": transcript_text}
            with httpx.Client(timeout=self.timeout) as client:
                resp = client.post(self._build_url(), json=payload, headers=self._headers())

            if resp.status_code != 200:
                raise RuntimeError(f"HuggingFace emotion API returned HTTP {resp.status_code}")

            results = resp.json()
            if not isinstance(results, list) or len(results) == 0:
                raise RuntimeError("Unexpected response format from HuggingFace emotion API")

            sentiment_scores = {item["label"]: item["score"] for item in results[0]}
            dominant_label = max(sentiment_scores, key=sentiment_scores.get)
            dominant_score = float(sentiment_scores[dominant_label])

            emotion_scores = self._map_sentiment_to_emotions(dominant_label, dominant_score, transcript_text)

            # Apply acoustic adjustments from local classifier
            if acoustic_features:
                local_scores = LocalEmotionClassifier()._acoustic_adjustments(
                    emotion_scores.copy(),
                    acoustic_features,
                    transcript_text=transcript_text
                )
                emotion_scores = local_scores

            sorted_emotions = sorted(emotion_scores.items(), key=lambda x: x[1], reverse=True)
            primary = sorted_emotions[0][0] if sorted_emotions else "neutral"
            secondary = sorted_emotions[1][0] if len(sorted_emotions) > 1 and sorted_emotions[1][1] > 0 else None
            confidence = min(0.95, 0.70 + dominant_score * 0.25)

            return {
                "primary_emotion": primary,
                "secondary_emotion": secondary,
                "emotion_scores": dict(sorted_emotions),
                "confidence": round(confidence, 2)
            }

        except Exception as e:
            logger.warning(f"HuggingFace emotion classification failed ({e}), using local fallback.")
            return self.fallback.classify(transcript_text, acoustic_features)
