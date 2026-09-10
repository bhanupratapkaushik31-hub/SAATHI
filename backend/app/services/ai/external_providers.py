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
    Production-grade LLM integration supporting:
    - Groq (ultra-fast, free tier: llama-3.3-70b-versatile, llama-3.1-8b-instant)
    - Google Gemini (gemini-1.5-flash, gemini-2.0-flash via OpenAI endpoint)
    - OpenAI (gpt-4o-mini, gpt-4o, gpt-3.5-turbo)
    - OpenRouter (meta-llama/llama-3.3-70b-instruct:free, mistral, etc.)
    - Custom / Ollama (http://localhost:11434/v1/chat/completions)
    Always falls back gracefully to smart local QA engine on network errors or timeouts.
    """
    def __init__(self):
        self.fallback = LocalRuleLLMProvider()

    def _resolve_config(self) -> Optional[Dict[str, str]]:
        # 1. Groq (Free, ultra-fast)
        groq_key = getattr(settings, "GROQ_API_KEY", "").strip()
        if groq_key:
            return {
                "name": "Groq",
                "endpoint": getattr(settings, "EXTERNAL_LLM_ENDPOINT", "").strip() or "https://api.groq.com/openai/v1/chat/completions",
                "api_key": groq_key,
                "model": getattr(settings, "LLM_MODEL", "").strip() or "llama-3.3-70b-versatile"
            }

        # 2. Google Gemini (Free tier with generous rate limits)
        gemini_key = getattr(settings, "GEMINI_API_KEY", "").strip()
        if gemini_key:
            return {
                "name": "Gemini",
                "endpoint": getattr(settings, "EXTERNAL_LLM_ENDPOINT", "").strip() or "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
                "api_key": gemini_key,
                "model": getattr(settings, "LLM_MODEL", "").strip() or "gemini-1.5-flash"
            }

        # 3. OpenAI
        openai_key = getattr(settings, "OPENAI_API_KEY", "").strip()
        if openai_key:
            return {
                "name": "OpenAI",
                "endpoint": getattr(settings, "EXTERNAL_LLM_ENDPOINT", "").strip() or "https://api.openai.com/v1/chat/completions",
                "api_key": openai_key,
                "model": getattr(settings, "LLM_MODEL", "").strip() or "gpt-4o-mini"
            }

        # 4. OpenRouter
        openrouter_key = getattr(settings, "OPENROUTER_API_KEY", "").strip()
        if openrouter_key:
            return {
                "name": "OpenRouter",
                "endpoint": getattr(settings, "EXTERNAL_LLM_ENDPOINT", "").strip() or "https://openrouter.ai/api/v1/chat/completions",
                "api_key": openrouter_key,
                "model": getattr(settings, "LLM_MODEL", "").strip() or "meta-llama/llama-3.3-70b-instruct:free"
            }

        # 5. Generic / Custom Endpoint (Ollama, Together, vLLM, custom)
        ext_endpoint = getattr(settings, "EXTERNAL_LLM_ENDPOINT", "").strip()
        ext_key = getattr(settings, "LLM_API_KEY", "").strip()
        if ext_endpoint or ext_key:
            return {
                "name": "Custom",
                "endpoint": ext_endpoint or "https://api.openai.com/v1/chat/completions",
                "api_key": ext_key,
                "model": getattr(settings, "LLM_MODEL", "").strip() or "gpt-4o-mini"
            }

        return None

    def extract_semantic_indicators(self, utterance: str, language: str) -> Dict[str, Any]:
        return self.fallback.extract_semantic_indicators(utterance, language)

    def analyze_chat_turn(self, message: str, language: str = "en", conversation_history: Optional[List[Dict[str, Any]]] = None) -> Dict[str, Any]:
        conf = self._resolve_config()
        if not conf:
            return self.fallback.analyze_chat_turn(message, language, conversation_history)

        try:
            res = self.generate_conversation_response(
                user_message=message,
                language=language,
                stage="PRESENTING_CONCERN",
                conversation_context={"recent_messages": conversation_history or []}
            )

            from app.services.ai.factory import get_safety_classifier
            safety = get_safety_classifier().classify(message)

            is_danger = "IMMEDIATE_DANGER" in safety.indicators
            is_self_harm = "SELF_HARM" in safety.indicators
            is_threat = "THREAT" in safety.indicators or "INTIMIDATION" in safety.indicators or "intimidation" in res.indicators

            distress = 90 if (is_danger or is_self_harm) else (65 if is_threat else 30)
            svi = 85 if (is_danger or is_self_harm) else (60 if is_threat else 30)
            risk = "CRITICAL" if (is_danger or is_self_harm) else ("HIGH" if is_threat else "MODERATE")

            return {
                "reply": res.response,
                "analysis": {
                    "distress": distress,
                    "fear": 80 if is_threat else 20,
                    "anxiety": 65 if is_threat else 30,
                    "trauma": 70 if is_threat else 25,
                    "depression_indicator": 80 if is_self_harm else 20,
                    "suicidal_ideation": is_self_harm,
                    "intimidation": is_threat,
                    "social_isolation": "SOCIAL_ISOLATION" in safety.indicators,
                    "immediate_danger": is_danger
                },
                "svi": svi,
                "risk_level": risk,
                "recommended_action": safety.action_required or "SUPPORTIVE_MONITORING",
                "requires_human": safety.requires_human_review or res.requires_human_review
            }
        except Exception as e:
            logger.warning(f"External analyze_chat_turn failed ({e}), using local fallback.")
            return self.fallback.analyze_chat_turn(message, language, conversation_history)

    def generate_conversation_response(
        self,
        user_message: str,
        language: str,
        stage: str,
        conversation_context: Dict[str, Any]
    ) -> AIConversationResult:
        conf = self._resolve_config()
        if not conf:
            return self.fallback.generate_conversation_response(
                user_message, language, stage, conversation_context
            )

        try:
            system_prompt = (
                "You are SAATHI (साथी), an empathetic, trauma-informed digital assistant supporting citizens and victims "
                "under the Scheduled Castes and Scheduled Tribes (Prevention of Atrocities) Act in India.\n\n"
                "CRITICAL INSTRUCTIONS:\n"
                f"1. Respond directly, specifically, and helpfully to the user's actual question or concern in their language ({language}: Hindi, Hinglish, or English).\n"
                "2. NEVER repeat the same generic script or ignore the user's question.\n"
                "3. If they ask about legal rights, explain: immediate non-bailable FIR registration, DSP-level 60-day investigation, "
                "free legal aid via District Legal Services Authority (DLSA), Witness and Victim Protection under Section 15A, and statutory compensation under Rule 12.\n"
                "4. If they ask about helplines, provide: NHAA (14566), Tele-MANAS mental health support (14416), Emergency Police (112), Women Helpline (181).\n"
                "5. Never give clinical psychiatric diagnoses. Provide warm, validating, supportive, actionable guidance.\n"
                "6. Prefer returning a JSON object with keys: 'response', 'intent', 'indicators', 'requires_human_review', 'support_options'. "
                "If JSON is not supported, return your clear conversational answer directly."
            )

            messages = [{"role": "system", "content": system_prompt}]

            # Add recent conversation turns for contextual memory
            recent = conversation_context.get("recent_messages", [])
            for m in recent[-6:]:
                sender = m.get("sender", "user")
                role = "user" if sender == "user" else "assistant"
                text = m.get("text", "")
                if text:
                    messages.append({"role": role, "content": text})

            messages.append({"role": "user", "content": user_message})

            headers = {"Content-Type": "application/json"}
            if conf["api_key"]:
                headers["Authorization"] = f"Bearer {conf['api_key']}"

            payload = {
                "model": conf["model"],
                "messages": messages,
                "temperature": float(getattr(settings, "LLM_TEMPERATURE", 0.3)),
                "max_tokens": int(getattr(settings, "LLM_MAX_TOKENS", 800))
            }

            timeout_secs = float(getattr(settings, "LLM_TIMEOUT_SECONDS", 25))

            with httpx.Client(timeout=timeout_secs) as client:
                resp = client.post(conf["endpoint"], json=payload, headers=headers)
                if resp.status_code == 200:
                    data = resp.json()
                    raw_content = data["choices"][0]["message"]["content"]
                    
                    # Try to parse JSON from content
                    clean_text = raw_content.strip()
                    if clean_text.startswith("```"):
                        lines = clean_text.splitlines()
                        if lines[0].startswith("```"):
                            lines = lines[1:]
                        if lines and lines[-1].strip() == "```":
                            lines = lines[:-1]
                        clean_text = "\n".join(lines).strip()

                    parsed = None
                    try:
                        parsed = json.loads(clean_text)
                    except Exception:
                        start = clean_text.find("{")
                        end = clean_text.rfind("}")
                        if start != -1 and end != -1 and end > start:
                            try:
                                parsed = json.loads(clean_text[start:end+1])
                            except Exception:
                                pass

                    if isinstance(parsed, dict) and "response" in parsed:
                        return AIConversationResult(
                            response=str(parsed.get("response", "")),
                            language=language,
                            stage=str(parsed.get("stage", stage or "PRESENTING_CONCERN")),
                            intent=str(parsed.get("intent", "CONVERSATIONAL_SUPPORT")),
                            indicators=list(parsed.get("indicators", [])),
                            follow_up_question=parsed.get("follow_up_question"),
                            risk_signals=list(parsed.get("risk_signals", [])),
                            requires_human_review=bool(parsed.get("requires_human_review", False)),
                            support_options=list(parsed.get("support_options", ["Talk to Human Counsellor", "Free Legal Aid (DLSA)", "Helpline 14566"])),
                            confidence=0.96,
                            response_mode="SUPPORTIVE"
                        )
                    else:
                        # Raw text response from LLM
                        return AIConversationResult(
                            response=raw_content.strip(),
                            language=language,
                            stage=stage or "PRESENTING_CONCERN",
                            intent="CONVERSATIONAL_SUPPORT",
                            indicators=[],
                            follow_up_question=None,
                            risk_signals=[],
                            requires_human_review=False,
                            support_options=["Talk to Human Counsellor", "Free Legal Aid (DLSA)", "Helpline 14566"],
                            confidence=0.95,
                            response_mode="SUPPORTIVE"
                        )
                else:
                    logger.warning(
                        f"External LLM ({conf['name']}) returned HTTP {resp.status_code}: {resp.text[:200]}. Falling back to smart local QA."
                    )
                    return self.fallback.generate_conversation_response(
                        user_message, language, stage, conversation_context
                    )
        except Exception as e:
            logger.warning(f"External LLM invocation failed ({e}), using smart local QA fallback.")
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
