from abc import ABC, abstractmethod
from typing import Dict, Any, List, Optional
from app.config import settings

class ASRProvider(ABC):
    @abstractmethod
    def transcribe(self, audio_data: bytes, language_hint: str = "hi") -> Dict[str, Any]:
        """Returns dict with transcript, language, confidence, duration_seconds."""
        pass

class TTSProvider(ABC):
    @abstractmethod
    def synthesize(self, text: str, language: str = "hi") -> Dict[str, Any]:
        """Returns dict with audio_url or base64 audio, format, duration."""
        pass

class TranslationProvider(ABC):
    @abstractmethod
    def translate(self, text: str, source_lang: str, target_lang: str) -> str:
        """Translates text between Indian languages and English."""
        pass

class LLMProvider(ABC):
    @abstractmethod
    def extract_semantic_indicators(self, utterance: str, language: str) -> Dict[str, Any]:
        """Extracts trauma-informed structured indicators without making clinical diagnoses."""
        pass

    @abstractmethod
    def generate_supportive_followup(self, domain: str, previous_answer: str, language: str) -> str:
        """Generates a gentle, trauma-informed question according to strict guidelines."""
        pass

# ----------------- MOCK IMPLEMENTATIONS (Zero-Dependency SIH Demo) -----------------

class MockASRProvider(ASRProvider):
    def transcribe(self, audio_data: bytes = b"", audio_bytes: bytes = b"", language_hint: str = "hi", **kwargs) -> Dict[str, Any]:
        # Intelligent mock that handles demonstration statements
        return {
            "transcript": "Mujhe abhi bhi bahut darr lagta hai aur kal mujhe phir se threaten kiya gaya.",
            "language": language_hint,
            "confidence": 0.94,
            "duration_seconds": 4.8,
            "provider": "Mock-IndicConformer-Fallback"
        }

class MockTTSProvider(TTSProvider):
    def synthesize(self, text: str, language: str = "hi") -> Dict[str, Any]:
        return {
            "audio_url": "/api/voice/sample-cue.mp3",
            "format": "audio/mp3",
            "duration": 3.2,
            "provider": "Mock-IndicTTS-Fallback"
        }

class MockTranslationProvider(TranslationProvider):
    def translate(self, text: str, source_lang: str, target_lang: str) -> str:
        translations = {
            "Mujhe abhi bhi bahut darr lagta hai aur kal mujhe phir se threaten kiya gaya.": 
                "I still feel very afraid and yesterday I was threatened again.",
            "Humare parivar ke log mere saath hain aur woh meri madad kar rahe hain.":
                "My family members are with me and they are supporting me.",
            "Raat ko neend nahi aati, baar baar daravne khayal aate hain.":
                "I cannot sleep at night, frightening thoughts keep coming repeatedly.",
            "Mujhe lagta hai ab koi rasta nahi bacha hai, sab bekaar hai.":
                "I feel like there is no way left, everything feels hopeless."
        }
        return translations.get(text, f"[Translated to {target_lang}]: {text}")

class MockLLMProvider(LLMProvider):
    def extract_semantic_indicators(self, utterance: str, language: str) -> Dict[str, Any]:
        # Semantic rules + keyword understanding for Hindi, Hinglish & English
        u = utterance.lower()
        
        fear = any(w in u for w in ["darr", "fear", "scared", "khauf", "daravne", "afraid", "panic", "ghabrahat"])
        intimidation = any(w in u for w in ["threat", "threaten", "dhamki", "dhamkaya", "pressure", "warning", "rok"])
        recent_threat = any(w in u for w in ["kal", "yesterday", "recently", "phir se", "aaj", "today", "threatened again"])
        sleep_issues = any(w in u for w in ["neend", "sleep", "insomnia", "khayal", "nightmare", "jaagna"])
        isolation = any(w in u for w in ["akela", "alone", "koi nahi", "isolated", "shunned", "bahishkar", "chhod"])
        hopelessness = any(w in u for w in ["koi rasta nahi", "hopeless", "sab bekaar", "nothing left", "give up"])
        self_harm = any(w in u for w in ["marne", "suicide", "jeena nahi", "end my life", "khudkushi", "jaan"])
        protective_family = any(w in u for w in ["parivar", "family", "madad", "support", "saath", "dost", "trusted"])
        
        return {
            "fear": fear,
            "intimidation": intimidation,
            "recent_threat": recent_threat,
            "safety_concern": fear or intimidation or recent_threat,
            "sleep_disturbance": sleep_issues,
            "social_isolation": isolation,
            "hopelessness": hopelessness,
            "self_harm_indicator": self_harm,
            "protective_factors": ["family_support"] if protective_family else [],
            "source_quote": utterance,
            "extracted_via": "Semantic-Trauma-NLP-Engine"
        }

    def generate_supportive_followup(self, domain: str, previous_answer: str, language: str) -> str:
        if "darr" in previous_answer.lower() or "threat" in previous_answer.lower():
            if language == "hi":
                return "Hum aapki suraksha ko samajh sakte hain. Kya abhi is waqt aap kisi surakshit sthan par hain?"
            return "We understand your safety concerns. Do you currently feel safe in your present location?"
        
        if language == "hi":
            return "Kripya batayein, kya aapke paas koi vishwaspatra vyakti hai jisse aap baat kar sakein?"
        return "Please tell me, do you have a trusted person nearby whom you can lean on for support?"

    def analyze_chat_turn(self, message: str, language: str = "en", conversation_history: Optional[List[Dict[str, Any]]] = None) -> Dict[str, Any]:
        from app.services.ai.local_providers import LocalRuleLLMProvider
        local_engine = LocalRuleLLMProvider()
        return local_engine.analyze_chat_turn(message, language, conversation_history)

class LanguageDetectionProvider(ABC):
    @abstractmethod
    def detect_language(self, text: str) -> Dict[str, Any]:
        """Detects language code, language name, and confidence."""
        pass

class MockLanguageDetectionProvider(LanguageDetectionProvider):
    def detect_language(self, text: str) -> Dict[str, Any]:
        t = text.strip()
        # Devanagari range
        if any('\u0900' <= char <= '\u097F' for char in t):
            return {"language_code": "hi", "language_name": "Hindi", "confidence": 0.98, "is_indic": True}
        # Bengali range
        elif any('\u0980' <= char <= '\u09FF' for char in t):
            return {"language_code": "bn", "language_name": "Bengali", "confidence": 0.97, "is_indic": True}
        # Tamil range
        elif any('\u0B80' <= char <= '\u0BFF' for char in t):
            return {"language_code": "ta", "language_name": "Tamil", "confidence": 0.97, "is_indic": True}
        # Telugu range
        elif any('\u0C00' <= char <= '\u0C7F' for char in t):
            return {"language_code": "te", "language_name": "Telugu", "confidence": 0.97, "is_indic": True}
        # Kannada range
        elif any('\u0C80' <= char <= '\u0CFF' for char in t):
            return {"language_code": "kn", "language_name": "Kannada", "confidence": 0.96, "is_indic": True}
        # Gujarati range
        elif any('\u0A80' <= char <= '\u0AFF' for char in t):
            return {"language_code": "gu", "language_name": "Gujarati", "confidence": 0.96, "is_indic": True}
        # Malayalam range
        elif any('\u0D00' <= char <= '\u0D7F' for char in t):
            return {"language_code": "ml", "language_name": "Malayalam", "confidence": 0.96, "is_indic": True}
        # Punjabi (Gurmukhi) range
        elif any('\u0A00' <= char <= '\u0A7F' for char in t):
            return {"language_code": "pa", "language_name": "Punjabi", "confidence": 0.96, "is_indic": True}
        # Odia range
        elif any('\u0B00' <= char <= '\u0B7F' for char in t):
            return {"language_code": "or", "language_name": "Odia", "confidence": 0.95, "is_indic": True}
        # Urdu (Arabic script) range
        elif any('\u0600' <= char <= '\u06FF' for char in t):
            return {"language_code": "ur", "language_name": "Urdu", "confidence": 0.97, "is_indic": True}
        
        # Roman script Hinglish detection
        t_lower = t.lower()
        hinglish_keywords = ["kya", "hai", "mujhe", "mera", "nahi", "aap", "darr", "madad", "bhai", "shukriya"]
        if any(w in t_lower.split() for w in hinglish_keywords):
            return {"language_code": "hinglish", "language_name": "Hinglish", "confidence": 0.91, "is_indic": True}

        # Default to English
        return {"language_code": "en", "language_name": "English", "confidence": 0.95, "is_indic": False}


# ----------------- AUDIO QUALITY & ACOUSTIC SCREENING -----------------

class AudioQualityValidator:
    """
    Screens audio quality before ASR and NLP reasoning to avoid generating
    confident conclusions from poor or degraded audio.
    """
    @staticmethod
    def evaluate_audio_quality(audio_bytes: Optional[bytes], duration_seconds: float = 0.0, raw_confidence: float = 0.95) -> Dict[str, Any]:
        if not audio_bytes or len(audio_bytes) < 100:
            return {
                "quality": "SILENCE",
                "is_poor_quality": True,
                "confidence_penalty": 0.5,
                "adjusted_confidence": max(0.2, raw_confidence - 0.5),
                "guidance_message": "Audio is difficult to understand. You can repeat or use text/touch."
            }

        byte_len = len(audio_bytes)
        # Check for simulated very low volume or noise
        if byte_len < 500 and duration_seconds > 2.0:
            return {
                "quality": "POOR_VOLUME",
                "is_poor_quality": True,
                "confidence_penalty": 0.3,
                "adjusted_confidence": max(0.3, raw_confidence - 0.3),
                "guidance_message": "Voice volume is very low. Please speak closer to the microphone or use text input."
            }

        if duration_seconds > 0 and duration_seconds < 0.8:
            return {
                "quality": "INCOMPLETE_SPEECH",
                "is_poor_quality": True,
                "confidence_penalty": 0.25,
                "adjusted_confidence": max(0.4, raw_confidence - 0.25),
                "guidance_message": "Incomplete speech detected. Please repeat your response or use touch options."
            }

        return {
            "quality": "EXCELLENT",
            "is_poor_quality": False,
            "confidence_penalty": 0.0,
            "adjusted_confidence": raw_confidence,
            "guidance_message": None
        }


# ----------------- TELEPHONY & IVRS PROVIDER ABSTRACTION -----------------

class TelephonyProvider(ABC):
    @abstractmethod
    def interpret_input(self, digits: Optional[str] = None, speech_text: Optional[str] = None) -> Dict[str, Any]:
        """Interprets either DTMF keypad digits or spoken Indian vernacular phrases."""
        pass

    @abstractmethod
    def verify_webhook_signature(self, payload: Dict[str, Any], signature: Optional[str]) -> bool:
        """Verifies HMAC signature from telephony carrier."""
        pass


class MockIVRSProvider(TelephonyProvider):
    """
    Interactive Voice Response System provider supporting both DTMF Keypad
    and Speech-First Vernacular NLP interpretation for SIH demonstrations.
    """
    INTENT_MAP = {
        "1": "CONTINUE_CASE",
        "2": "REPORT_CONCERN",
        "3": "SAFETY_ASSISTANCE",
        "4": "TALK_TO_HUMAN",
        "5": "CHANGE_LANGUAGE",
        "9": "REPEAT_MENU",
        "0": "EXIT_CALL"
    }

    SPEECH_KEYWORDS = {
        "CONTINUE_CASE": ["continue", "aage", "pichla", "resume", "carry on", "purana", "wahi", "shuru", "apna case", "continue karna"],
        "REPORT_CONCERN": ["concern", "shikayat", "report", "problem", "takleef", "ghatna", "atyaachaar", "darj"],
        "SAFETY_ASSISTANCE": ["safety", "suraksha", "khatra", "darr", "emergency", "danger", "bachao", "threat", "police"],
        "TALK_TO_HUMAN": ["human", "person", "officer", "counsellor", "baat", "vyakti", "sahayak", "talk to human", "insan"],
        "CHANGE_LANGUAGE": ["language", "bhasha", "english", "hindi", "change language", "badlo"],
        "REPEAT_MENU": ["repeat", "phir se", "dobara", "sunao", "kya tha"],
        "EXIT_CALL": ["exit", "bye", "khatam", "band", "ruk jao", "rakh raha"]
    }

    def interpret_input(self, digits: Optional[str] = None, speech_text: Optional[str] = None) -> Dict[str, Any]:
        # 1. Primary: Spoken choice interpretation
        if speech_text and speech_text.strip():
            s_lower = speech_text.strip().lower()
            for intent, keywords in self.SPEECH_KEYWORDS.items():
                if any(kw in s_lower for kw in keywords):
                    return {
                        "mode": "SPEECH",
                        "intent": intent,
                        "raw_input": speech_text,
                        "confidence": 0.94,
                        "is_emergency": intent == "SAFETY_ASSISTANCE"
                    }

        # 2. Fallback: DTMF Keypad Digits
        if digits and str(digits).strip() in self.INTENT_MAP:
            intent = self.INTENT_MAP[str(digits).strip()]
            return {
                "mode": "DTMF",
                "intent": intent,
                "raw_input": str(digits).strip(),
                "confidence": 1.0,
                "is_emergency": intent == "SAFETY_ASSISTANCE"
            }

        return {
            "mode": "UNKNOWN",
            "intent": "INVALID_CHOICE",
            "raw_input": digits or speech_text or "",
            "confidence": 0.0,
            "is_emergency": False
        }

    def verify_webhook_signature(self, payload: Dict[str, Any], signature: Optional[str]) -> bool:
        # In prototype/dev mock mode, allow test calls or validate mock signature token
        if not signature or signature == "MOCK-DEV-SIGNATURE-OK":
            return True
        return len(signature) > 10


# ----------------- OTP PROVIDER ABSTRACTION -----------------

class OTPProvider(ABC):
    @abstractmethod
    def generate_challenge(self, phone_or_ref: str) -> Dict[str, Any]:
        """Generates a secure verification challenge without logging real OTP values."""
        pass

    @abstractmethod
    def verify_token(self, challenge_id: str, submitted_code: str) -> bool:
        """Verifies submitted token securely."""
        pass


class MockOTPProvider(OTPProvider):
    """
    Time-bounded OTP verification provider for prototype case continuation.
    Never exposes or logs real plaintext OTP values.
    """
    def __init__(self):
        self._challenges = {}

    def generate_challenge(self, phone_or_ref: str) -> Dict[str, Any]:
        import uuid, time
        challenge_id = f"otp_{uuid.uuid4().hex[:12]}"
        # Demo master OTP for authorized SIH evaluation: 14566
        self._challenges[challenge_id] = {
            "target": phone_or_ref,
            "expected_code": "14566",
            "expires_at": time.time() + 600
        }
        return {
            "challenge_id": challenge_id,
            "expires_in_seconds": 600,
            "delivery_channel": "SMS_DEMO",
            "hint": "Enter 5-digit verification code sent to registered number (Demo: 14566)"
        }

    def verify_token(self, challenge_id: str, submitted_code: str) -> bool:
        import time
        record = self._challenges.get(challenge_id)
        if not record:
            # Fallback check for demonstration code
            return submitted_code == "14566"
        if time.time() > record["expires_at"]:
            return False
        return submitted_code.strip() == record["expected_code"]


# Unified Provider Factory delegations
from app.services.ai.factory import (
    get_llm_provider as get_new_llm_provider,
    get_stt_provider as get_new_stt_provider,
    get_tts_provider as get_new_tts_provider,
    get_language_provider as get_new_language_provider
)

class STTASRAdapter(ASRProvider):
    """
    Adapts unified SpeechToTextProvider (HuggingFaceSTTProvider, WhisperSTTProvider, etc.)
    into the legacy ASRProvider interface.
    """
    def __init__(self, stt_provider=None):
        self._stt = stt_provider

    @property
    def stt(self):
        if self._stt is None:
            self._stt = get_new_stt_provider()
        return self._stt

    def transcribe(
        self,
        audio_data: bytes = b"",
        audio_bytes: bytes = b"",
        language_hint: str = "hi",
        **kwargs
    ) -> Dict[str, Any]:
        data = audio_bytes or audio_data or kwargs.get("audio", b"")
        mime = kwargs.get("mime_type") or kwargs.get("content_type") or "audio/webm"
        return self.stt.transcribe(audio_bytes=data, mime_type=mime, language_hint=language_hint)

_asr_adapter_instance = None

def get_asr_provider() -> ASRProvider:
    global _asr_adapter_instance
    if _asr_adapter_instance is None:
        _asr_adapter_instance = STTASRAdapter(get_new_stt_provider())
    return _asr_adapter_instance

def get_tts_provider() -> TTSProvider:
    return MockTTSProvider()

def get_translation_provider() -> TranslationProvider:
    return MockTranslationProvider()

def get_llm_provider() -> LLMProvider:
    return get_new_llm_provider()

def get_language_detection_provider() -> LanguageDetectionProvider:
    return MockLanguageDetectionProvider()

_ivrs_provider_instance = MockIVRSProvider()
_otp_provider_instance = MockOTPProvider()

def get_telephony_provider() -> TelephonyProvider:
    return _ivrs_provider_instance

def get_otp_provider() -> OTPProvider:
    return _otp_provider_instance


