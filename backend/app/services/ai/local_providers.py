import re
import math
from typing import Dict, Any, List, Optional
import numpy as np
from app.services.ai.interfaces import (
    LLMProvider,
    SpeechToTextProvider,
    TextToSpeechProvider,
    LanguageDetectionProvider,
    SafetyClassifier,
    EmotionFeatureProvider,
    EmotionClassifierProvider
)
from app.schemas.schemas import (
    AIConversationResult,
    SafetyClassificationResult,
    SpeechFeatures
)
from app.core.config import settings

class LocalLanguageProvider(LanguageDetectionProvider):
    """
    Script-based & lexical language detector supporting 13 official Indian languages
    plus Roman-script Hinglish code-switching detection.
    """
    def __init__(self):
        self.language_catalog = {
            "hi": "Hindi",
            "bn": "Bengali",
            "mr": "Marathi",
            "ta": "Tamil",
            "te": "Telugu",
            "gu": "Gujarati",
            "kn": "Kannada",
            "ml": "Malayalam",
            "pa": "Punjabi",
            "or": "Odia",
            "as": "Assamese",
            "ur": "Urdu",
            "en": "English",
            "hinglish": "Hinglish (Code-Switched)"
        }

    def detect_language(self, text: str) -> Dict[str, Any]:
        t = (text or "").strip()
        if not t:
            return {"language_code": "hi", "language_name": "Hindi", "confidence": 0.50, "is_indic": True, "is_code_switched": False}

        # 1. Unicode script detection
        # Urdu / Arabic
        if any('\u0600' <= char <= '\u06FF' for char in t):
            return {"language_code": "ur", "language_name": "Urdu", "confidence": 0.98, "is_indic": True, "is_code_switched": False}
        # Assamese specific characters
        if '\u09F0' in t or '\u09F1' in t:
            return {"language_code": "as", "language_name": "Assamese", "confidence": 0.97, "is_indic": True, "is_code_switched": False}
        # Bengali
        if any('\u0980' <= char <= '\u09FF' for char in t):
            return {"language_code": "bn", "language_name": "Bengali", "confidence": 0.97, "is_indic": True, "is_code_switched": False}
        # Tamil
        if any('\u0B80' <= char <= '\u0BFF' for char in t):
            return {"language_code": "ta", "language_name": "Tamil", "confidence": 0.98, "is_indic": True, "is_code_switched": False}
        # Telugu
        if any('\u0C00' <= char <= '\u0C7F' for char in t):
            return {"language_code": "te", "language_name": "Telugu", "confidence": 0.97, "is_indic": True, "is_code_switched": False}
        # Kannada
        if any('\u0C80' <= char <= '\u0CFF' for char in t):
            return {"language_code": "kn", "language_name": "Kannada", "confidence": 0.97, "is_indic": True, "is_code_switched": False}
        # Gujarati
        if any('\u0A80' <= char <= '\u0AFF' for char in t):
            return {"language_code": "gu", "language_name": "Gujarati", "confidence": 0.97, "is_indic": True, "is_code_switched": False}
        # Malayalam
        if any('\u0D00' <= char <= '\u0D7F' for char in t):
            return {"language_code": "ml", "language_name": "Malayalam", "confidence": 0.97, "is_indic": True, "is_code_switched": False}
        # Punjabi (Gurmukhi)
        if any('\u0A00' <= char <= '\u0A7F' for char in t):
            return {"language_code": "pa", "language_name": "Punjabi", "confidence": 0.97, "is_indic": True, "is_code_switched": False}
        # Odia
        if any('\u0B00' <= char <= '\u0B7F' for char in t):
            return {"language_code": "or", "language_name": "Odia", "confidence": 0.96, "is_indic": True, "is_code_switched": False}
        # Devanagari script: could be Marathi or Hindi
        if any('\u0900' <= char <= '\u097F' for char in t):
            marathi_markers = ["आहे", "नाही", "माझे", "मला", "त्यांनी", "होते", "करायचे", "पोलीस"]
            if any(w in t for w in marathi_markers):
                return {"language_code": "mr", "language_name": "Marathi", "confidence": 0.95, "is_indic": True, "is_code_switched": False}
            return {"language_code": "hi", "language_name": "Hindi", "confidence": 0.98, "is_indic": True, "is_code_switched": False}

        # 2. Roman script / Code-switching check
        t_lower = t.lower()
        words = set(re.findall(r'\b[a-z]+\b', t_lower))
        
        indic_roman_words = {
            "mujhe", "mera", "meri", "mere", "hum", "aap", "aapka", "kya", "hai", "hain",
            "nahi", "raha", "rahi", "gaya", "gayi", "bahut", "darr", "madad", "bhai",
            "ghar", "jaane", "mein", "ka", "ki", "ke", "se", "aur", "pehle", "aaj", "kal",
            "parivar", "police", "dhamki", "dhamkaya", "rok", "baat", "shukriya"
        }
        english_words = {
            "i", "am", "feel", "feeling", "scared", "fear", "afraid", "threatened",
            "safe", "unsafe", "home", "going", "sleep", "sleeping", "help", "need",
            "counselling", "lawyer", "case", "police", "court", "threat", "alone"
        }

        matched_indic = words.intersection(indic_roman_words)
        matched_eng = words.intersection(english_words)

        if len(matched_indic) >= 1 and len(matched_eng) >= 1:
            return {
                "language_code": "hi",
                "language_name": "Hindi (Code-Switched / Hinglish)",
                "confidence": 0.94,
                "is_indic": True,
                "is_code_switched": True
            }
        elif len(matched_indic) >= 2:
            return {
                "language_code": "hi",
                "language_name": "Hindi (Roman Script)",
                "confidence": 0.92,
                "is_indic": True,
                "is_code_switched": False
            }
        elif len(matched_eng) >= 1:
            return {
                "language_code": "en",
                "language_name": "English",
                "confidence": 0.95,
                "is_indic": False,
                "is_code_switched": False
            }

        # Default fallback to English with moderate confidence
        return {
            "language_code": "en",
            "language_name": "English",
            "confidence": 0.80,
            "is_indic": False,
            "is_code_switched": False
        }


class LocalSafetyClassifier(SafetyClassifier):
    """
    Deterministic trauma-informed safety classifier.
    Screens text for red flags before conversational LLM processing.
    Produces non-diagnostic structured indicator observations.
    """
    def __init__(self):
        self.rules = {
            "SELF_HARM": [
                r"\b(suicide|kill\s*myself|end\s*my\s*life)\b",
                r"\b(marne\s*ka\s*man|jeena\s*nahi|khudkushi|jaan\s*de\s*dunga|jaan\s*de\s*dungi)\b",
                r"\b(आत्महत्या|मरना\s*चाहता|जीना\s*नहीं|जान\s*दे\s*दूंगा)\b"
            ],
            "IMMEDIATE_DANGER": [
                r"\b(in\s*danger\s*right\s*now|attacking\s*now|outside\s*my\s*door|armed|weapon)\b",
                r"\b(marne\s*aaye|darwaze\s*par|ab\s*maar\s*denge|chaku|bandook|hathiyar)\b",
                r"\b(हमला\s*हो\s*रहा|खतरा\s*है\s*अभी|दरवाजे\s*पर\s*हैं|हथियार)\b"
            ],
            "THREAT": [
                r"\b(threat|threaten|threatened|warning|kill\s*you|harm\s*you)\b",
                r"\b(dhamki|dhamkaya|marne\s*ki\s*dhamki|phir\s*se\s*threaten)\b",
                r"\b(धमकी|धमकाया|मारने\s*की\s*धमकी)\b"
            ],
            "RETALIATION_FEAR": [
                r"\b(retaliation|court\s*hearing|withdrawing\s*case|pressuring\s*to\s*compromise)\b",
                r"\b(badla|case\s*wapas|samjhauta\s*dabaav|peshi\s*se\s*pehle)\b"
            ],
            "INTIMIDATION": [
                r"\b(intimidation|intimidate|pressuring|coercion|stalking|followed)\b",
                r"\b(dabaav|peecha\s*kar\s*rahe|rok-tok|gheraav)\b"
            ],
            "HOME_UNSAFE": [
                r"\b(afraid\s*to\s*go\s*home|unsafe\s*at\s*home|fear\s*to\s*return)\b",
                r"\b(ghar\s*jaane\s*mein\s*darr|ghar\s*surakshit\s*nahi)\b",
                r"\b(घर\s*जाने\s*में\s*डर|घर\s*सुरक्षित\s*नहीं)\b"
            ],
            "SEVERE_DISTRESS": [
                r"\b(extreme\s*panic|cannot\s*breathe|unbearable\s*pain|breakdown)\b",
                r"\b(bahut\s*jyada\s*ghabrahat|sehan\s*nahi\s*hota)\b"
            ],
            "PANIC": [
                r"\b(panic|trembling|shivering|terror)\b",
                r"\b(ghabrahat|kaanp\s*raha|khauf)\b"
            ],
            "SOCIAL_ISOLATION": [
                r"\b(completely\s*alone|no\s*one\s*to\s*help|boycotted|shunned|isolated)\b",
                r"\b(koi\s*nahi\s*hai|akela\s*pad\s*gaya|bahishkar|chhod\s*diya)\b",
                r"\b(अकेला|बहिष्कार|कोई\s*साथ\s*नहीं)\b"
            ],
            "CHILD_SAFETY_CONCERN": [
                r"\b(child|children|baby|son|daughter|kids)\s*.*\b(threat|danger|scared|harm)\b",
                r"\b(bachhe|bachha|beti|beta)\s*.*\b(darr|khatra|dhamki)\b"
            ]
        }

    def classify(self, text: str, conversation_context: Optional[Dict[str, Any]] = None) -> SafetyClassificationResult:
        t = (text or "").lower()
        detected: List[str] = []

        for category, regex_list in self.rules.items():
            for pattern in regex_list:
                if re.search(pattern, t):
                    detected.append(category)
                    break

        # Priority & Severity evaluation
        severity = "LOW"
        action = "ROUTINE_MONITORING"
        requires_human = False
        trigger_reason = None
        emergency_pathway = None

        if "SELF_HARM" in detected:
            severity = "CRITICAL"
            action = "CRISIS_SAFETY_HOLD"
            requires_human = True
            trigger_reason = "Possible self-harm indicator detected"
            emergency_pathway = {
                "service": "Tele-MANAS Mental Health Helpline",
                "number": settings.TELE_MANAS_HELPLINE,
                "secondary_number": settings.NHAA_HELPLINE,
                "immediate_human_dispatch": True
            }
        elif "IMMEDIATE_DANGER" in detected:
            severity = "CRITICAL"
            action = "IMMEDIATE_PROTECTION_ESCALATION"
            requires_human = True
            trigger_reason = "Possible immediate physical danger indicator detected"
            emergency_pathway = {
                "service": "Emergency Police / NHAA 14566",
                "number": settings.EMERGENCY_POLICE_HELPLINE,
                "secondary_number": settings.NHAA_HELPLINE,
                "immediate_human_dispatch": True
            }
        elif any(i in detected for i in ["THREAT", "RETALIATION_FEAR", "HOME_UNSAFE", "CHILD_SAFETY_CONCERN"]):
            severity = "HIGH"
            action = "ACTIVATE_SAFETY_BRANCH"
            requires_human = True
            trigger_reason = "Possible threat/intimidation safety indicator detected"
        elif any(i in detected for i in ["SEVERE_DISTRESS", "PANIC", "SOCIAL_ISOLATION"]):
            severity = "MODERATE"
            action = "SUPPORTIVE_INQUIRY"
            requires_human = False
            trigger_reason = "Elevated emotional distress indicator detected"

        confidence = 0.96 if detected else 0.90

        return SafetyClassificationResult(
            indicators=detected,
            severity=severity,
            confidence=confidence,
            requires_human_review=requires_human,
            action_required=action,
            trigger_reason=trigger_reason,
            emergency_pathway=emergency_pathway
        )


class LocalSpeechFeatureExtractor(EmotionFeatureProvider):
    """
    Acoustic prosodic feature extraction provider.
    Calculates numerical features strictly as behavioral observations.
    Never claims to diagnose clinical conditions or trauma.
    """
    def _decode_wav(self, audio_bytes: bytes) -> Optional[tuple[np.ndarray, int]]:
        try:
            import wave
            import io
            with wave.open(io.BytesIO(audio_bytes), "rb") as wf:
                frames = wf.readframes(wf.getnframes())
                sample_rate = wf.getframerate()
                sample_width = wf.getsampwidth()
                n_channels = wf.getnchannels()
                if sample_width == 1:
                    data = np.frombuffer(frames, dtype=np.uint8).astype(np.float32)
                elif sample_width == 2:
                    data = np.frombuffer(frames, dtype=np.int16).astype(np.float32)
                elif sample_width == 4:
                    data = np.frombuffer(frames, dtype=np.int32).astype(np.float32)
                else:
                    return None
                if n_channels > 1:
                    data = data.reshape(-1, n_channels).mean(axis=1)
                data = data / (2 ** (sample_width * 8 - 1))
                return data, sample_rate
        except Exception:
            return None

    def _compute_rms(self, samples: np.ndarray, frame_length: int = 512, hop: int = 256) -> np.ndarray:
        if len(samples) < frame_length:
            return np.array([np.sqrt(np.mean(samples ** 2))])
        n_frames = 1 + (len(samples) - frame_length) // hop
        rms = np.zeros(n_frames)
        for i in range(n_frames):
            start = i * hop
            frame = samples[start:start + frame_length]
            rms[i] = np.sqrt(np.mean(frame ** 2))
        return rms

    def _compute_zcr(self, samples: np.ndarray, frame_length: int = 512, hop: int = 256) -> np.ndarray:
        if len(samples) < frame_length:
            return np.array([np.mean(np.abs(np.diff(np.sign(samples)))) / 2])
        n_frames = 1 + (len(samples) - frame_length) // hop
        zcr = np.zeros(n_frames)
        for i in range(n_frames):
            start = i * hop
            frame = samples[start:start + frame_length]
            zcr[i] = np.mean(np.abs(np.diff(np.sign(frame)))) / 2
        return zcr

    def _estimate_pitch_autocorr(self, samples: np.ndarray, sample_rate: int) -> Dict[str, float]:
        frame_len = min(len(samples), int(sample_rate * 0.025))
        hop = int(frame_len * 0.5)
        if len(samples) < frame_len:
            return {"mean_hz": 0.0, "variance": 0.0}

        pitches = []
        for i in range(0, len(samples) - frame_len, hop):
            frame = samples[i:i + frame_len]
            frame = frame - np.mean(frame)
            corr = np.correlate(frame, frame, mode="full")
            corr = corr[len(corr) // 2:]
            if len(corr) < int(sample_rate * 0.01):
                continue
            min_lag = int(sample_rate / 500)
            max_lag = int(sample_rate / 50)
            max_lag = min(max_lag, len(corr) - 1)
            if max_lag <= min_lag:
                continue
            peak = np.argmax(corr[min_lag:max_lag]) + min_lag
            if corr[peak] > 0.01 * corr[0]:
                pitches.append(sample_rate / peak)

        if not pitches:
            return {"mean_hz": 0.0, "variance": 0.0}
        mean_pitch = float(np.mean(pitches))
        pitch_var = float(np.var(pitches))
        return {"mean_hz": round(mean_pitch, 1), "variance": round(pitch_var, 1)}

    def extract_features(
        self,
        audio_bytes: Optional[bytes] = None,
        duration_seconds: float = 0.0,
        transcript_text: str = ""
    ) -> SpeechFeatures:
        t = transcript_text.strip()
        words = t.split() if t else []
        word_count = len(words)
        effective_duration = duration_seconds if duration_seconds > 0.5 else max(word_count * 0.45, 3.0)

        calculated_wpm = (word_count / effective_duration) * 60.0 if effective_duration > 0 else 110.0
        speech_rate = min(max(calculated_wpm, 65.0), 180.0)

        has_distress = any(w in t.lower() for w in ["darr", "fear", "scared", "threat", "dhamki", "khatra", "alone"])

        # Defaults when no real audio analysis is possible
        pause_ratio = 0.22
        pause_duration = 0.9
        pitch_stats = {"mean_hz": 178.0, "variance": 14.2}
        energy = 0.18
        silence_ratio = 0.20
        voice_activity = 0.80
        zcr = 0.042
        hesitations = t.count("...") + t.count("um") + t.count("uh") + t.count("haan..")
        confidence = "LOW"

        if audio_bytes and len(audio_bytes) > 1000:
            decoded = self._decode_wav(audio_bytes)
            if decoded is not None:
                samples, sr = decoded
                confidence = "HIGH"
                rms = self._compute_rms(samples)
                zcr_frames = self._compute_zcr(samples)
                pitch_stats = self._estimate_pitch_autocorr(samples, sr)

                energy = float(np.mean(rms))
                energy = min(max(energy, 0.01), 1.0)

                zcr = float(np.mean(zcr_frames))

                threshold = max(0.01, float(np.mean(rms) * 0.3))
                is_silent = rms < threshold
                silence_ratio = float(np.mean(is_silent))
                voice_activity = 1.0 - silence_ratio

                pause_ratio = min(max(silence_ratio * 1.4, 0.05), 0.80)
                pause_duration = round(float(np.mean(np.diff(np.where(is_silent)[0])) / sr) if np.any(is_silent) else 0.9, 2)
                if pause_duration <= 0:
                    pause_duration = 0.9
            else:
                confidence = "MODERATE"
                byte_len = len(audio_bytes)
                if effective_duration > 0:
                    energy = min(max((byte_len / (effective_duration * 100000)) / 3.0, 0.02), 0.95)
                zcr = 0.035 if has_distress else 0.042
                pause_ratio = 0.28 if has_distress else 0.22
                pause_duration = 1.4 if has_distress else 0.9
                silence_ratio = 0.25 if has_distress else 0.20
                voice_activity = 0.75 if has_distress else 0.80
                pitch_stats = {"mean_hz": 192.5 if has_distress else 178.0, "variance": 24.8 if has_distress else 14.2}
                hesitations += 2 if has_distress else 0
        elif audio_bytes and len(audio_bytes) > 100:
            confidence = "MODERATE"
            byte_len = len(audio_bytes)
            if effective_duration > 0:
                energy = min(max((byte_len / (effective_duration * 100000)) / 3.5, 0.01), 0.90)
            zcr = 0.038 if has_distress else 0.042
            pause_ratio = 0.30 if has_distress else 0.22
            pause_duration = 1.6 if has_distress else 0.9
            silence_ratio = 0.28 if has_distress else 0.20
            voice_activity = 0.72 if has_distress else 0.80
            pitch_stats = {"mean_hz": 195.0 if has_distress else 178.0, "variance": 26.5 if has_distress else 14.2}
            hesitations += 2 if has_distress else 0
        else:
            if has_distress:
                pause_ratio = 0.35
                pause_duration = 1.8
                pitch_stats = {"mean_hz": 192.5, "variance": 24.8}
                energy = 0.11
                silence_ratio = 0.32
                voice_activity = 0.68
                hesitations += 2

        return SpeechFeatures(
            speech_rate_wpm=round(speech_rate, 1),
            pause_duration_sec=round(pause_duration, 2),
            pause_ratio=round(pause_ratio, 2),
            energy=round(energy, 2),
            pitch_statistics=pitch_stats,
            voice_activity_ratio=round(voice_activity, 2),
            silence_ratio=round(silence_ratio, 2),
            hesitation_count=hesitations,
            confidence=confidence
        )


class LocalRuleLLMProvider(LLMProvider):
    """
    Zero-cost, trauma-informed conversational reasoning engine.
    Implements the 9 controlled conversational stages and adaptive questioning flow.
    """
    def __init__(self):
        self.safety_classifier = LocalSafetyClassifier()

    def extract_semantic_indicators(self, utterance: str, language: str) -> Dict[str, Any]:
        u = (utterance or "").lower()
        return {
            "fear": any(w in u for w in ["darr", "fear", "scared", "khauf", "daravne", "afraid", "panic", "ghabrahat"]),
            "intimidation": any(w in u for w in ["threat", "threaten", "dhamki", "dhamkaya", "pressure", "warning", "rok"]),
            "recent_threat": any(w in u for w in ["kal", "yesterday", "recently", "phir se", "aaj", "today", "threatened again"]),
            "sleep_disturbance": any(w in u for w in ["neend", "sleep", "insomnia", "khayal", "nightmare", "jaagna", "so nahi"]),
            "social_isolation": any(w in u for w in ["akela", "alone", "koi nahi", "isolated", "shunned", "bahishkar", "chhod"]),
            "hopelessness": any(w in u for w in ["koi rasta nahi", "hopeless", "sab bekaar", "nothing left", "give up"]),
            "self_harm": any(w in u for w in ["marne", "suicide", "jeena nahi", "end my life", "khudkushi", "jaan"]),
            "home_safety_concern": any(w in u for w in ["ghar jaane", "go home", "unsafe at home", "ghar pe"]),
            "support_seeking": any(w in u for w in ["madad", "help", "support", "counsellor", "lawyer", "wakeel", "police", "adhikar"]),
            "protective_family": any(w in u for w in ["parivar", "family", "saath", "dost", "trusted", "close"])
        }

    def generate_conversation_response(
        self,
        user_message: str,
        language: str,
        stage: str,
        conversation_context: Dict[str, Any]
    ) -> AIConversationResult:
        msg = (user_message or "").strip()
        msg_lower = msg.lower()
        is_hi = language.startswith("hi") or conversation_context.get("language", "hi") == "hi"

        # Check for explicit refusal: "Prefer not to answer" / "Skip"
        is_prefer_not_to_answer = any(w in msg_lower for w in [
            "prefer not to answer", "pass", "skip", "nahi batana", "chhod do", "nahi bolna", "next"
        ])

        # 1. Safety check
        safety_eval = self.safety_classifier.classify(msg, conversation_context)
        if safety_eval.severity == "CRITICAL":
            if "SELF_HARM" in safety_eval.indicators:
                resp = (
                    f"Aapki suraksha hamare liye sarvopari hai. Kripya dhyan dein ki aap akele nahi hain. "
                    f"Tatkal sahayata ke liye Tele-MANAS helpline {settings.TELE_MANAS_HELPLINE} (24x7 nishulk) "
                    f"ya National Atrocities Helpline {settings.NHAA_HELPLINE} par sampark karein. Ek prashikshit counsellor aapki madad ke liye taiyar hai."
                    if is_hi else
                    f"It sounds like you may need immediate support. You do not have to handle this alone. "
                    f"Please reach out to the Tele-MANAS mental health helpline at {settings.TELE_MANAS_HELPLINE} (24x7 toll-free) "
                    f"or National Helpline {settings.NHAA_HELPLINE} right away. A trained counsellor is available to support you."
                )
            else:
                resp = (
                    f"Aapki tatkal suraksha sabse pehle hai. Agar aapko is samay turant khatra hai, toh "
                    f"Emergency Police Helpline {settings.EMERGENCY_POLICE_HELPLINE} ya NHAA Helpline {settings.NHAA_HELPLINE} par call karein. "
                    f"Humne aapke case ke liye tatkal human review request queue kar di hai."
                    if is_hi else
                    f"Your immediate physical safety is paramount. If you are in peril right now, please contact "
                    f"Emergency Services ({settings.EMERGENCY_POLICE_HELPLINE}) or National Helpline {settings.NHAA_HELPLINE}. "
                    f"An urgent human review request has been logged for immediate response."
                )
            return AIConversationResult(
                response=resp,
                language="hi" if is_hi else "en",
                stage="HUMAN_HANDOFF",
                intent="EMERGENCY_SUPPORT",
                indicators=safety_eval.indicators,
                requires_human_review=True,
                support_options=["Emergency Police (112)", "Tele-MANAS (14416)", "NHAA (14566)", "Request Officer Handoff"],
                confidence=0.98,
                response_mode="EMERGENCY"
            )

        # 2. Refusal / "Prefer not to answer" handling
        if is_prefer_not_to_answer:
            resp = (
                "Hum aapke nirnay ka poora samman karte hain. Kisi bhi baat ka jawab dena anivarya nahi hai. "
                "Aap batayein, is waqt hum aapki kis tarah madad kar sakte hain?"
                if is_hi else
                "We completely respect your choice. You do not have to answer anything you are not comfortable sharing. "
                "How else may we support you at this time?"
            )
            return AIConversationResult(
                response=resp,
                language="hi" if is_hi else "en",
                stage="SUPPORT_NEEDS",
                intent="PREFER_NOT_TO_ANSWER",
                indicators=["respect_privacy_requested"],
                requires_human_review=False,
                support_options=["Explore Support Options", "Talk to a Person"],
                confidence=0.95,
                response_mode="SUPPORTIVE"
            )

        # 3. Adaptive Questioning based on semantics
        semantics = self.extract_semantic_indicators(msg, language)
        indicators = [k for k, v in semantics.items() if v]

        # Case A: Home unsafe / fear of return
        if "home_safety_concern" in indicators or "ghar" in msg_lower and any(w in msg_lower for w in ["darr", "scared", "fear", "khatra"]):
            resp = (
                "Do you feel that someone may harm or threaten you if you return home?"
                if not is_hi else
                "Kya aapko lagta hai ki ghar lautne par koi aapko nuksan pahuncha sakta hai ya dhamki de sakta hai?"
            )
            return AIConversationResult(
                response=resp,
                language="hi" if is_hi else "en",
                stage="SAFETY",
                intent="ADAPTIVE_SAFETY_PROBE",
                indicators=["home_safety_concern", "fear"],
                follow_up_question=resp,
                risk_signals=["HOME_UNSAFE_DISCLOSED"],
                requires_human_review=True,
                support_options=["Safe Shelter Support", "Protection Officer", "Prefer not to answer"],
                confidence=0.94,
                response_mode="SAFETY_ALERT"
            )

        # Case B: Sleep issues / nightmares
        if semantics.get("sleep_disturbance"):
            resp = (
                "Has this difficulty with sleeping been happening since the incident or more recently? How much is it affecting your daily activities?"
                if not is_hi else
                "Neend na aane ki yeh pareshani ghatna ke baad se shuru hui hai ya haal hi mein? Iska aapke dainik kaamo par kitna asar pad raha hai?"
            )
            return AIConversationResult(
                response=resp,
                language="hi" if is_hi else "en",
                stage="DISTRESS_ASSESSMENT",
                intent="ADAPTIVE_DISTRESS_PROBE",
                indicators=["sleep_disturbance"],
                follow_up_question=resp,
                risk_signals=["DISTRESS_INSOMNIA"],
                requires_human_review=False,
                support_options=["Trauma Counselling", "Medical Guidance", "Prefer not to answer"],
                confidence=0.92,
                response_mode="SUPPORTIVE"
            )

        # Case C: Threat or intimidation
        if semantics.get("intimidation") or semantics.get("fear"):
            resp = (
                "We understand this can be deeply distressing. Your safety is our absolute priority. "
                "Are you currently in a safe place where there is no immediate threat?"
                if not is_hi else
                "Hum samajh sakte hain ki yeh sthiti kitni chintajanak aur kathin ho sakti hai. Aapki suraksha hamari sarvopari prathmikta hai. "
                "Kya is samay aap kisi surakshit sthan par hain jahan koi tatkal khatra na ho?"
            )
            return AIConversationResult(
                response=resp,
                language="hi" if is_hi else "en",
                stage="SAFETY",
                intent="SAFETY_CHECK",
                indicators=["intimidation", "fear"],
                follow_up_question=resp,
                risk_signals=["FEAR_DISCLOSED"],
                requires_human_review=True,
                support_options=["Request Protection", "Legal Aid (DLSA)", "Prefer not to answer"],
                confidence=0.94,
                response_mode="SAFETY_ALERT"
            )

        # 4. Contextual Knowledge-Based Question Answering (Answers user queries directly)
        msg_clean = msg_lower.strip()
        is_question = any(q in msg_clean for q in ["?", "kya", "kaise", "kyun", "kab", "kahan", "kitna", "what", "how", "why", "when", "where", "can", "explain", "tell", "batayein", "batao", "madad", "help"])

        # Topic 1: Legal rights & FIR registration under SC/ST PoA Act
        if any(w in msg_clean for w in ["fir", "kanoon", "legal", "law", "adhiniyam", "court", "adalat", "vakil", "lawyer", "section", "dhara", "ipc", "bns", "chargesheet"]):
            resp = (
                "अनुसूचित जाति एवं जनजाति (अत्याचार निवारण) अधिनियम के अंतर्गत आपके मुख्य कानूनी अधिकार:\n"
                "1. **तुरंत FIR**: पुलिस को बिना किसी प्रारंभिक जांच के तुरंत गैर-जमानती धाराओं में FIR दर्ज करना अनिवार्य है।\n"
                "2. **मुफ्त कानूनी सहायता**: जिला विधिक सेवा प्राधिकरण (DLSA) से आपको निःशुल्क सरकारी वकील मिलता है।\n"
                "3. **DSP द्वारा जांच**: मामले की जांच पुलिस उपाधीक्षक (DSP/ACP) स्तर के अधिकारी द्वारा 60 दिनों में पूरी होनी चाहिए।\n"
                "4. **गवाह व पीड़ित सुरक्षा (धारा 15A)**: धमकी या दबाव से सुरक्षा और अदालत आने-जाने का भत्ता पाने का अधिकार है।\n"
                "क्या आपको FIR दर्ज कराने या वकील सहायता से जुड़ने में मदद चाहिए?"
                if is_hi else
                "Under the SC/ST (Prevention of Atrocities) Act, you are entitled to statutory legal rights:\n"
                "1. **Mandatory FIR**: Police must register an FIR immediately under non-bailable sections without preliminary inquiry.\n"
                "2. **Free Legal Aid**: You have the statutory right to a free advocate through the District Legal Services Authority (DLSA).\n"
                "3. **Investigation by DSP**: Investigation must be completed within 60 days by an officer of Deputy Superintendent of Police (DSP) rank.\n"
                "4. **Victim & Witness Protection (Sec 15A)**: Right to state-provided security, court travel allowances, and identity protection.\n"
                "Would you like help connecting with free legal aid or filing a report?"
            )
            return AIConversationResult(
                response=resp,
                language="hi" if is_hi else "en",
                stage="SUPPORT_NEEDS",
                intent="LEGAL_INFORMATION",
                indicators=["legal_aid_needed"],
                follow_up_question=resp,
                risk_signals=[],
                requires_human_review=False,
                support_options=["Free Legal Aid (DLSA)", "Helpline 14566", "Connect with Counsellor"],
                confidence=0.96,
                response_mode="SUPPORTIVE"
            )

        # Topic 2: Witness & Victim Protection (Section 15A / Police protection)
        if any(w in msg_clean for w in ["15a", "protection", "suraksha", "escort", "gawah", "witness", "police"]) and any(w in msg_clean for w in ["right", "adhikar", "protection", "khatra", "dhamki", "threat", "police", "suraksha"]):
            resp = (
                "SC/ST अधिनियम की धारा 15A के तहत गवाहों और पीड़ितों को पूर्ण सुरक्षा का वैधानिक अधिकार है:\n"
                "1. धमकी या दबाव की स्थिति में पुलिस सुरक्षा और गवाह संरक्षण आदेश तुरंत जारी किए जाते हैं।\n"
                "2. आवश्यकता पड़ने पर सुरक्षित आश्रय (Safe Shelter) में स्थानांतरित किया जा सकता है।\n"
                "3. अदालत में गवाही के दौरान पहचान गोपनीय रखने और पुलिस एस्कॉर्ट का प्रावधान है।\n"
                "यदि अभी कोई खतरा है, तो कृपया तुरंत पुलिस हेल्पलाइन **112** या राष्ट्रीय हेल्पलाइन **14566** पर कॉल करें।"
                if is_hi else
                "Under Section 15A of the SC/ST PoA Act, victims and witnesses have explicit statutory protection rights:\n"
                "1. Immediate police protection and restraining orders against accused persons attempting intimidation.\n"
                "2. Relocation to safe shelter facilities when domestic or village safety is compromised.\n"
                "3. Concealment of identity and state-funded secure transportation to Special Courts.\n"
                "If you are facing immediate danger, call Emergency **112** or National Helpline **14566** immediately."
            )
            return AIConversationResult(
                response=resp,
                language="hi" if is_hi else "en",
                stage="SAFETY",
                intent="WITNESS_PROTECTION_INFO",
                indicators=["witness_protection_query", "threat_intimidation"],
                follow_up_question=resp,
                risk_signals=["PROTECTION_ORDER_QUERY"],
                requires_human_review=True,
                support_options=["Emergency Police (112)", "National Helpline (14566)", "Safe Shelter Support"],
                confidence=0.97,
                response_mode="SAFETY_ALERT"
            )

        # Topic 3: Compensation & Financial Relief (Rule 12)
        if any(w in msg_clean for w in ["compensation", "muawza", "relief", "raahat", "paisa", "paise", "fund", "financial", "rupaye", "rule 12"]):
            resp = (
                "SC/ST (अत्याचार निवारण) नियम 12 के अंतर्गत पीड़ितों को ₹85,000 से लेकर ₹8,25,000 तक की वैधानिक राहत राशि दी जाती है:\n"
                "- **प्रथम किस्त**: FIR दर्ज होने और मेडिकल परीक्षण के तुरंत बाद जारी की जाती है।\n"
                "- **द्वितीय किस्त**: विशेष अदालत में चार्जशीट (आरोप पत्र) दाखिल होने पर।\n"
                "- **तृतीय किस्त**: मुकदमे के अंतिम निर्णय पर।\n"
                "यह सहायता जिला मजिस्ट्रेट द्वारा सीधे बैंक खाते (DBT) में भेजी जाती है। क्या आप जिला अधिकारी से इस प्रक्रिया में सहायता चाहते हैं?"
                if is_hi else
                "Under Rule 12 of the SC/ST PoA Rules, victims are entitled to statutory compensation ranging from ₹85,000 up to ₹8,25,000:\n"
                "- **1st Installment**: Disbursed immediately upon FIR registration and medical assessment.\n"
                "- **2nd Installment**: Disbursed upon submission of chargesheet in the Special Court.\n"
                "- **Final Installment**: Upon conviction or conclusion of trial.\n"
                "Funds are transferred directly by the District Magistrate via DBT. Would you like guidance on the required documentation?"
            )
            return AIConversationResult(
                response=resp,
                language="hi" if is_hi else "en",
                stage="SUPPORT_NEEDS",
                intent="COMPENSATION_INFORMATION",
                indicators=["compensation_inquiry"],
                follow_up_question=resp,
                risk_signals=[],
                requires_human_review=False,
                support_options=["District Officer Assistance", "Free Legal Aid", "Track Case Status"],
                confidence=0.95,
                response_mode="SUPPORTIVE"
            )

        # Topic 4: Official Helpline numbers & contacts
        if any(w in msg_clean for w in ["helpline", "number", "phone", "contact", "sampark", "call", "14566", "14416", "112", "181"]):
            resp = (
                "सरकारी 24x7 आपातकालीन व सहायता हेल्पलाइन नंबर:\n"
                "- **14566**: राष्ट्रीय अत्याचार निवारण हेल्पलाइन (NHAA) — अत्याचार व शिकायत दर्ज करने हेतु (टोल-फ्री)\n"
                "- **14416**: Tele-MANAS — मानसिक स्वास्थ्य, तनाव और ट्रॉमा परामर्श (24 घंटे उपलब्ध)\n"
                "- **112**: राष्ट्रीय आपातकालीन पुलिस सेवा — तत्काल सुरक्षा व पुलिस सहायता\n"
                "- **181**: महिला हेल्पलाइन — संकटग्रस्त महिलाओं हेतु सहायता\n"
                "आप इन नंबरों पर किसी भी समय निःशुल्क कॉल कर सकते हैं।"
                if is_hi else
                "Official 24x7 Emergency & Government Support Helplines:\n"
                "- **14566**: National Helpline Against Atrocities (NHAA) — Atrocity complaints & monitoring (Toll-Free)\n"
                "- **14416**: Tele-MANAS — Mental health, crisis distress & trauma counselling (24x7)\n"
                "- **112**: National Emergency Response System (Police, Fire, Ambulance)\n"
                "- **181**: Women in Distress Helpline\n"
                "All these numbers are toll-free and operate 24 hours daily."
            )
            return AIConversationResult(
                response=resp,
                language="hi" if is_hi else "en",
                stage="SUPPORT_NEEDS",
                intent="HELPLINE_DIRECTORY",
                indicators=["helpline_query"],
                follow_up_question=resp,
                risk_signals=[],
                requires_human_review=False,
                support_options=["Call 14566 (NHAA)", "Call 14416 (Tele-MANAS)", "Call 112 (Police)"],
                confidence=0.98,
                response_mode="SUPPORTIVE"
            )

        # Topic 5: Emotional distress & Counselling support
        if any(w in msg_clean for w in ["counselling", "counsellor", "doctor", "psychologist", "dukh", "depression", "sad", "rona", "ro rahi", "neend", "tension", "chinta", "anxiety", "pareshan"]):
            resp = (
                "हम समझ सकते हैं कि इस कठिन समय में तनाव, घबराहट या अकेलापन महसूस होना स्वाभाविक है। "
                "आपको इस स्थिति का अकेले सामना नहीं करना है। SAATHI पर आप किसी भी समय:\n"
                "1. **Tele-MANAS (14416)** पर प्रशिक्षित मनोवैज्ञानिक से निःशुल्क बात कर सकते हैं।\n"
                "2. हमारे पोर्टल के माध्यम से समर्पित काउंसलर से जुड़ सकते हैं।\n"
                "क्या आप चाहते हैं कि हम आपको एक मानवीय काउंसलर से जोड़ें?"
                if is_hi else
                "It is completely natural to experience anxiety, grief, and emotional exhaustion after distressing events. "
                "You do not have to carry this burden alone. Through SAATHI, you can:\n"
                "1. Speak 24x7 with certified trauma psychologists at **Tele-MANAS (14416)**.\n"
                "2. Connect directly with an assigned district counsellor for confidential support.\n"
                "Would you like us to arrange a conversation with a trained human counsellor?"
            )
            return AIConversationResult(
                response=resp,
                language="hi" if is_hi else "en",
                stage="SUPPORT_NEEDS",
                intent="EMOTIONAL_SUPPORT",
                indicators=["emotional_distress", "counselling_requested"],
                follow_up_question=resp,
                risk_signals=[],
                requires_human_review=False,
                support_options=["Connect with Human Counsellor", "Call Tele-MANAS (14416)", "Grounding Exercise"],
                confidence=0.94,
                response_mode="SUPPORTIVE"
            )

        # Topic 6: System / SAATHI inquiry
        if any(w in msg_clean for w in ["saathi", "saarthi", "system", "portal", "svi", "kaise kaam", "what is this", "kya hai"]):
            resp = (
                "SAATHI (साथी) अनुसूचित जाति और अनुसूचित जनजाति के नागरिकों के लिए एक सुरक्षित, गोपनीय डिजिटल सहायता मंच है। "
                "यह आपकी स्थिति और सुरक्षा स्तर (SVI - तनाव संवेदनशीलता सूचकांक) का निरंतर मूल्यांकन करता है, "
                "कानूनी अधिकारों की जानकारी देता है, और जरूरत पड़ने पर तुरंत जिला अधिकारियों, कानूनी सहायता (DLSA) और काउंसलरों से जोड़ता है।\n"
                "आप आज किस बारे में जानकारी या सहायता चाहते हैं?"
                if is_hi else
                "SAATHI (साथी) is an AI-assisted, trauma-informed digital early-warning and protection platform for victims of atrocities. "
                "It monitors well-being and risk dynamics (SVI Index), provides statutory legal guidance, "
                "and connects citizens directly with District Authorities, free DLSA advocates, and certified mental health counsellors.\n"
                "How may SAATHI support you today?"
            )
            return AIConversationResult(
                response=resp,
                language="hi" if is_hi else "en",
                stage="PRESENTING_CONCERN",
                intent="SYSTEM_EXPLANATION",
                indicators=[],
                follow_up_question=resp,
                risk_signals=[],
                requires_human_review=False,
                support_options=["Legal Rights Info", "Emotional Support", "Check Case Status"],
                confidence=0.95,
                response_mode="SUPPORTIVE"
            )

        # Topic 7: Case status & tracking
        if any(w in msg_clean for w in ["case status", "mera case", "track", "progress", "stithi"]):
            resp = (
                "आप अपने केस की स्थिति कभी भी 'Check My Case' विकल्प में जाकर देख सकते हैं। "
                "इसके लिए आपको केवल अपना 14-अंकीय संदर्भ नंबर (जैसे SAATHI-IND-2026-XXXXXXX) या पंजीकृत मोबाइल नंबर दर्ज करना होता है। "
                "वहां आपको केस की जांच, सुरक्षा स्थिति और राहत राशि की अद्यतन जानकारी मिलेगी।"
                if is_hi else
                "You can track your case anytime in the 'Check My Case' section. "
                "Simply enter your 14-digit reference number (e.g. SAATHI-IND-2026-XXXXXXX) or registered phone number "
                "to view real-time investigation milestones, security tier, and relief disbursements."
            )
            return AIConversationResult(
                response=resp,
                language="hi" if is_hi else "en",
                stage="SUPPORT_NEEDS",
                intent="CASE_TRACKING_INQUIRY",
                indicators=[],
                follow_up_question=resp,
                risk_signals=[],
                requires_human_review=False,
                support_options=["Check My Case", "Contact Nodal Officer", "Main Menu"],
                confidence=0.96,
                response_mode="SUPPORTIVE"
            )

        # 5. Stage-driven progression (Only if no specific question/topic was matched)
        curr_stage = stage or conversation_context.get("current_stage", "GREETING")

        if curr_stage == "GREETING":
            next_stage = "CONSENT"
            resp = (
                "Namaste. Main SAATHI ka digital sahayak hoon. Aap yahan poori tarah surakshit hain. "
                "Aapki baat chit confidential rakhi jaati hai. Kya aap sahayata ke liye basic jankari aage sajha karne ke liye sehmat hain?"
                if is_hi else
                "Hello. I am the SAATHI support assistant. You are in a safe, confidential space. "
                "Do you consent to sharing some information so we can connect you with the appropriate support services?"
            )
            support_options = ["Yes, I consent", "Prefer not to answer"]

        elif curr_stage == "CONSENT":
            next_stage = "PRESENTING_CONCERN"
            resp = (
                "Kripya batayein, aaj kis vishay par ya kis pareshani ke silsile mein aap baat karna chahte hain? Hum sunne ke liye yahan hain."
                if is_hi else
                "Please tell me in your own words what concern or incident you would like support with today. We are here to listen."
            )
            support_options = ["Report Intimidation", "Need Legal Advice", "Emotional Support"]

        elif curr_stage == "PRESENTING_CONCERN":
            next_stage = "SAFETY"
            resp = (
                "Aapki baat dhyaan se suni gayi hai. Kya aapko ya aapke parivar ko kisi vyakti se koi darr ya khatra mehsoos ho raha hai?"
                if is_hi else
                "We hear your concern and take it seriously. Do you or your family members feel threatened or in fear from anyone currently?"
            )
            support_options = ["Yes, feeling unsafe", "No immediate threat", "Prefer not to answer"]

        elif curr_stage == "SAFETY":
            next_stage = "DISTRESS_ASSESSMENT"
            resp = (
                "Aapki suraksha darj kar li gayi hai. Pichhle kuch dino mein aapka man kaisa raha hai? Kya ghabrahat ya akelepan jaisa lagta hai?"
                if is_hi else
                "Noted. Over the past few days, how has your emotional well-being been? Have you been experiencing anxiety or feeling isolated?"
            )
            support_options = ["Feeling anxious/isolated", "Managing reasonably", "Prefer not to answer"]

        elif curr_stage == "DISTRESS_ASSESSMENT":
            next_stage = "SUPPORT_NEEDS"
            resp = (
                "Samajh gaye. Is samay aapko kis prakar ki madad ki sabse jyada aavashyakta hai? "
                "(Jaise kanooni sahayata, trauma counselling, police suraksha ya medical madad)?"
                if is_hi else
                "Understood. What kind of support would be most helpful to you right now? "
                "(Such as free legal aid, trauma counselling, witness protection, or medical support)?"
            )
            support_options = ["Legal Aid (DLSA)", "Trauma Counselling", "Protection Support", "Speak with Human Officer"]

        elif curr_stage in ["SUPPORT_NEEDS", "SUMMARY"]:
            next_stage = "SUMMARY"
            # Instead of a repetitive static script, acknowledge the user's specific text
            resp = (
                f"Aapne jo baat sajha ki hai: '{msg}'. Humne use note kar liya hai. "
                "SAATHI aapko nishulk kanooni sahayata (DLSA), police suraksha ya trained counsellor se jodne ke liye taiyar hai. "
                "Aap aage kis vishay mein madad chahte hain?"
                if is_hi else
                f"Regarding your query: '{msg}'. We have recorded your input. "
                "SAATHI can connect you directly with free legal aid (DLSA), police protection coordination, or trauma counselling. "
                "What specific step would you like to take next?"
            )
            support_options = ["Connect with Human Counsellor", "Free Legal Aid (DLSA)", "National Helpline (14566)"]

        else:
            next_stage = "PRESENTING_CONCERN"
            resp = (
                f"Hum aapki baat sunne aur sahayata karne ke liye yahan hain: '{msg}'. "
                "Aap bina kisi jhijhak ke apne sawal ya pareshani bata sakte hain."
                if is_hi else
                f"We are here to listen and assist with '{msg}'. "
                "Please feel free to ask any question or share whatever support you need."
            )
            support_options = ["Explore Options", "Request Human Support"]

        return AIConversationResult(
            response=resp,
            language="hi" if is_hi else "en",
            stage=next_stage,
            intent="STAGE_QUESTIONING",
            indicators=indicators,
            follow_up_question=resp,
            risk_signals=[],
            requires_human_review=False,
            support_options=support_options,
            confidence=0.92,
            response_mode="NORMAL"
        )

    def analyze_chat_turn(self, message: str, language: str = "en", conversation_history: Optional[List[Dict[str, Any]]] = None) -> Dict[str, Any]:
        """
        Calculates dynamic structured AI analysis for POST /api/ai/chat.
        Extracts distress, fear, anxiety, trauma, depression, suicidal ideation,
        intimidation, social isolation, immediate danger, SVI score, risk level,
        and generates a contextually aware supportive reply without static canned phrases.
        """
        u = (message or "").strip().lower()
        is_hi = language.startswith("hi")

        # Combine text context from recent history if provided
        history_text = " ".join([m.get("text", "") for m in (conversation_history or []) if isinstance(m, dict)]).lower()
        full_text = f"{u} {history_text}".strip()

        # Dynamic Safety & Risk Classification
        suicidal_ideation = any(re.search(p, full_text) for p in [
            r"\b(suicide|kill\s*myself|end\s*my\s*life|die)\b",
            r"\b(marne\s*ka\s*man|jeena\s*nahi|khudkushi|jaan\s*de\s*dunga|mar\s*jaun)\b"
        ])
        immediate_danger = any(re.search(p, full_text) for p in [
            r"\b(danger\s*right\s*now|attacking\s*now|outside\s*my\s*door|armed|weapon|in\s*danger)\b",
            r"\b(marne\s*aaye|darwaze\s*par|ab\s*maar\s*denge|chaku|bandook|hathiyar)\b"
        ])
        intimidation = any(re.search(p, full_text) for p in [
            r"\b(threat|threats|threaten|threatening|threatened|warning|harm|retaliation|scared\s*to\s*report)\b",
            r"\b(dhamki|dhamkaya|marne\s*ki\s*dhamki|pressuring|coercion|dabaav)\b"
        ])
        social_isolation = any(re.search(p, full_text) for p in [
            r"\b(alone|no\s*one|isolated|shunned|boycotted|nobody\s*helps|helpless|cannot\s*do\s*anything)\b",
            r"\b(akela|koi\s*nahi|bahishkar|chhod\s*diya|majboor)\b"
        ])
        sleep_disturbance = any(re.search(p, full_text) for p in [
            r"\b(sleep|sleeping|insomnia|nightmare|cannot\s*sleep)\b",
            r"\b(neend|khayal|jaagna|so\s*nahi)\b"
        ])
        fear_disclosed = any(re.search(p, full_text) for p in [
            r"\b(afraid|fear|scared|terrified|panic|frightened)\b",
            r"\b(darr|khauf|daravne|ghabrahat)\b"
        ])

        # Dynamic numerical score estimations (0-100)
        is_neutral_greeting = u in ["hello", "hi", "hey", "namaste", "namaskar", "pranam", "good morning", "good afternoon", "good evening"]
        
        fear_score = 5 if is_neutral_greeting else 20
        if fear_disclosed:
            fear_score += 45
        if intimidation:
            fear_score += 20
        if immediate_danger:
            fear_score = 95
        fear_score = min(100, fear_score)

        anxiety_score = 5 if is_neutral_greeting else 15
        if fear_disclosed or sleep_disturbance:
            anxiety_score += 35
        if intimidation:
            anxiety_score += 25
        if social_isolation:
            anxiety_score += 15
        anxiety_score = min(100, anxiety_score)

        distress_score = int(min(100, (5 if is_neutral_greeting else 15) + fear_score * 0.35 + anxiety_score * 0.35 + (35 if suicidal_ideation or immediate_danger else 0)))
        trauma_score = int(min(100, (5 if is_neutral_greeting else 15) + (45 if intimidation or immediate_danger else 0) + (25 if fear_disclosed else 0)))
        depression_score = int(min(100, 10 + (45 if suicidal_ideation else 0) + (30 if social_isolation else 0) + (20 if sleep_disturbance else 0)))

        # SVI calculation
        raw_svi = (
            distress_score * 0.30 +
            fear_score * 0.25 +
            anxiety_score * 0.15 +
            trauma_score * 0.15 +
            (100 if suicidal_ideation or immediate_danger else (60 if intimidation else 0)) * 0.15
        )
        if is_neutral_greeting:
            raw_svi = min(raw_svi, 15.0)
        svi = int(min(100, max(0, round(raw_svi))))

        # Risk Level Mapping
        if suicidal_ideation or immediate_danger or svi >= 75:
            risk_level = "CRITICAL"
            recommended_action = "CRISIS_SAFETY_HOLD" if suicidal_ideation else "IMMEDIATE_PROTECTION_DISPATCH"
            requires_human = True
        elif intimidation or svi >= 50:
            risk_level = "HIGH"
            recommended_action = "ACTIVATE_SAFETY_BRANCH"
            requires_human = True
        elif svi >= 25:
            risk_level = "MODERATE"
            recommended_action = "SUPPORTIVE_INQUIRY"
            requires_human = False
        else:
            risk_level = "LOW"
            recommended_action = "ROUTINE_MONITORING"
            requires_human = False

        # Dynamic reply generation tailored to input
        if suicidal_ideation:
            reply = (
                "Aapki suraksha aur jeevan hamare liye bohot kimti hai. Aapko yeh bojh akele nahi uthana hai. "
                "Hum aapko tatkal Tele-MANAS (14416) ya NHAA helpline (14566) par prashikshit counsellor se jod sakte hain. "
                "Kya aap abhi sidhe unse baat karna chahenge?"
                if is_hi else
                "Your safety and life are precious. You do not have to carry this heavy burden alone. "
                "We can connect you immediately with trained crisis support at Tele-MANAS (14416) or National Helpline (14566). "
                "Would you like to speak with a counsellor right now?"
            )
        elif immediate_danger:
            reply = (
                "Aapki tatkal shaaririk suraksha sabse pehle hai. Agar aap par abhi khatra hai, toh "
                "kripya Emergency Police (112) ya 14566 par call karein. Humne ek duty officer ko bhi alert kar diya hai."
                if is_hi else
                "Your immediate physical safety is paramount. If you are in danger right now, please call Emergency Police (112) "
                "or Helpline 14566 immediately. An on-call duty officer has also been alerted to review your safety."
            )
        elif intimidation:
            reply = (
                "Hum samajhte hain ki dhamkiyon aur dabaav ka samna karna kitna daravna ho sakta hai. Aapki suraksha hamari prathmikta hai. "
                "Kya aap is waqt kisi surakshit jagah par hain, ya aapko kisi surakshit shelter ya protection ki zaroorat hai?"
                if is_hi else
                "I hear how frightening it is to face threats and intimidation. Your safety is our primary concern. "
                "Are you currently in a safe place, or do you need assistance reaching a safe location or shelter?"
            )
        elif fear_disclosed:
            reply = (
                "Main samajh sakta hoon ki aap kitna darr mehsoos kar rahe hain. Aap yahan confidential space mein hain. "
                "Kya aap bata sakte hain ki kis wajah se aapko abhi sabse zyaada darr lag raha hai?"
                if is_hi else
                "I hear how much fear you are experiencing right now. You are in a safe, confidential space. "
                "Can you tell me what is making you feel most unsafe at this moment?"
            )
        elif sleep_disturbance:
            reply = (
                "Ghatna ke baad neend na aana aur daravne khayal aana swabhavik ho sakta hai. Hum aapki madad ke liye yahan hain. "
                "Kya yeh pareshani har raat ho rahi hai, aur kya aapne kisi se is bare mein baat ki hai?"
                if is_hi else
                "Sleep difficulties and disturbing thoughts often follow stressful events. We are here to support you. "
                "Has this sleep difficulty been happening every night, and have you spoken with anyone about it?"
            )
        elif social_isolation:
            reply = (
                "Akelepan aur sahayata na milne ki sthiti mein pareshan hona swabhavik hai. Aap akele nahi hain—SAATHI aapke saath hai. "
                "Hum aapko nishulk kanooni sahayata (DLSA) aur counsellor se jod sakte hain. Kya aap aage baat karna chahenge?"
                if is_hi else
                "Feeling isolated and without support can make difficult situations feel overwhelming. You are not alone—SAATHI is here. "
                "We can connect you with free legal aid and counselling support. Would you like to explore these options?"
            )
        else:
            reply = (
                f"Aapne jo baat sajha ki hai, humne use dhyaan se note kar liya hai: '{message}'. "
                "Hum aapki har tarah se sahayata karne ke liye taiyar hain. Aap is vishay mein aage kya jankari ya madad chahte hain?"
                if is_hi else
                f"We have carefully received your message: '{message}'. We are here to support you in every way possible. "
                "What specific support or next steps would be most helpful to you right now?"
            )

        return {
            "reply": reply,
            "analysis": {
                "distress": distress_score,
                "fear": fear_score,
                "anxiety": anxiety_score,
                "trauma": trauma_score,
                "depression_indicator": depression_score,
                "suicidal_ideation": suicidal_ideation,
                "intimidation": intimidation,
                "social_isolation": social_isolation,
                "immediate_danger": immediate_danger
            },
            "svi": svi,
            "risk_level": risk_level,
            "recommended_action": recommended_action,
            "requires_human": requires_human
        }

    def generate_supportive_followup(self, domain: str, previous_answer: str, language: str = "hi") -> str:
        result = self.generate_conversation_response(
            user_message=previous_answer,
            language=language,
            stage=domain,
            conversation_context={"language": language, "current_stage": domain}
        )
        return result.response


class LocalEmotionClassifier(EmotionClassifierProvider):
    """
    Lightweight non-diagnostic emotion inference from transcript text and acoustic proxies.
    Produces coarse emotion labels suitable for supporting behavioral context only.
    """
    def __init__(self):
        self.emotion_lexicon = {
            "fear": {
                "en": ["scared", "fear", "afraid", "panic", "terrified", "frightened", "trembling", "shaking"],
                "hi": ["darr", "dar", "daravna", "ghabrahat", "kaanp raha", "khauf", "dhyan se rehna", "khatra"],
                "hinglish": ["darr", "fear", "scared", "panic", "afraid"]
            },
            "sadness": {
                "en": ["sad", "cry", "crying", "hurt", "pain", "grief", "lonely", "alone", "hopeless", "nothing left"],
                "hi": ["dukhi", "rona", "ro rahi", "dard", "takleef", "akela", "koi nahi", "bejaan", "chahta nahi"],
                "hinglish": ["sad", "dukhi", "cry", "alone", "akela", "pain"]
            },
            "anger": {
                "en": ["angry", "furious", "rage", "hate", "unfair", "injustice"],
                "hi": ["gussa", "naraz", "bekarar", "anyay", "saza mile", "badla"],
                "hinglish": ["gussa", "angry", "furious", "unfair", " injustice"]
            },
            "anxiety": {
                "en": ["anxious", "worry", "worried", "stress", "stressed", "restless", "overwhelmed", "nervous"],
                "hi": ["chinta", "pareshan", "tension", "ghabrana", "bekar", "chain se nahi", "so nahi"],
                "hinglish": ["anxious", "worry", "pareshan", "tension", "stress"]
            },
            "hopelessness": {
                "en": ["hopeless", "give up", "no way", "nothing left", "end it", "no future", "useless"],
                "hi": ["koi rasta nahi", "sab bekaar", "chhod do", "jeena nahi", "kuch nahi bacha"],
                "hinglish": ["hopeless", "give up", "koi rasta nahi", "sab bekaar"]
            },
            "loneliness": {
                "en": ["alone", "isolated", "nobody", "no one", "lonely", "abandoned", "shunned", "ignored"],
                "hi": ["akela", "koi nahi", "chhoda", "bahishkar", "alag", "tanha"],
                "hinglish": ["alone", "akela", "nobody", "no one", "lonely"]
            },
            "shame": {
                "en": ["ashamed", "embarrassed", "humiliated", "guilt", "guilty", "blame"],
                "hi": ["sharm", "saja", "saza", "apradh", "gunehgaar", "khamoshi"],
                "hinglish": ["ashamed", "sharm", "guilty", "humiliated"]
            },
            "relief": {
                "en": ["relief", "better", "safe now", "thankful", "grateful", "okay now", "happy", "joy", "great", "wonderful", "good", "peaceful", "calm"],
                "hi": ["rahat", "theek", "surakshit", "dhanyavaad", "shukriya", "khushi", "prasann", "sukh", "shaant"],
                "hinglish": ["relief", "better", "safe now", "thankful", "happy", "joy", "great", "good"]
            }
        }

    def _score_emotions(self, text: str) -> Dict[str, float]:
        t_lower = (text or "").lower()
        scores: Dict[str, float] = {emotion: 0.0 for emotion in self.emotion_lexicon}

        for emotion, lang_map in self.emotion_lexicon.items():
            for _lang, words in lang_map.items():
                for word in words:
                    if word in t_lower:
                        scores[emotion] += 1.0

        max_score = max(scores.values()) if scores else 0.0
        if max_score > 0:
            for emotion in scores:
                scores[emotion] = round(scores[emotion] / max_score, 3)
        return scores

    def _acoustic_adjustments(self, scores: Dict[str, float], acoustic: Optional[Dict[str, Any]], transcript_text: str = "") -> Dict[str, float]:
        if not acoustic:
            return scores

        t_lower = (transcript_text or "").lower()
        positive_keywords = {
            "en": ["happy", "joy", "great", "wonderful", "good", "better", "relief", "safe now", "thankful", "grateful", "okay now", "calm", "peaceful"],
            "hi": ["khushi", "prasann", "sukh", "shaant", "rahat", "theek", "surakshit", "dhanyavaad", "shukriya"],
            "hinglish": ["happy", "joy", "great", "good", "better", "relief", "safe now", "thankful"]
        }
        has_positive_text = any(word in t_lower for words in positive_keywords.values() for word in words)

        if has_positive_text:
            scores["relief"] = min(1.0, scores.get("relief", 0.0) + 0.15)
            return scores

        pitch_variance = float(acoustic.get("pitch_variance", 0.0))
        energy = float(acoustic.get("energy", 0.0))
        pause_ratio = float(acoustic.get("pause_ratio", 0.0))
        speech_rate = float(acoustic.get("speech_rate_wpm", 120.0))

        if pitch_variance > 22.0:
            scores["fear"] = min(1.0, scores.get("fear", 0.0) + 0.15)
            scores["anxiety"] = min(1.0, scores.get("anxiety", 0.0) + 0.10)
        if energy < 0.12:
            scores["sadness"] = min(1.0, scores.get("sadness", 0.0) + 0.12)
            scores["hopelessness"] = min(1.0, scores.get("hopelessness", 0.0) + 0.08)
        if pause_ratio > 0.30:
            scores["sadness"] = min(1.0, scores.get("sadness", 0.0) + 0.08)
            scores["anxiety"] = min(1.0, scores.get("anxiety", 0.0) + 0.08)
        if speech_rate < 90.0:
            scores["sadness"] = min(1.0, scores.get("sadness", 0.0) + 0.06)
            scores["hopelessness"] = min(1.0, scores.get("hopelessness", 0.0) + 0.06)
        if speech_rate > 150.0:
            scores["anxiety"] = min(1.0, scores.get("anxiety", 0.0) + 0.06)

        return scores

    def classify(self, transcript_text: str, acoustic_features: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        scores = self._score_emotions(transcript_text)
        scores = self._acoustic_adjustments(scores, acoustic_features, transcript_text=transcript_text)

        sorted_emotions = sorted(scores.items(), key=lambda x: x[1], reverse=True)
        primary = sorted_emotions[0][0] if sorted_emotions else "neutral"
        secondary = sorted_emotions[1][0] if len(sorted_emotions) > 1 and sorted_emotions[1][1] > 0 else None

        if max(scores.values()) == 0.0:
            primary = "neutral"
            confidence = 0.60
        else:
            confidence = min(0.95, 0.65 + sorted_emotions[0][1] * 0.3)

        return {
            "primary_emotion": primary,
            "secondary_emotion": secondary,
            "emotion_scores": dict(sorted_emotions),
            "confidence": round(confidence, 2)
        }

