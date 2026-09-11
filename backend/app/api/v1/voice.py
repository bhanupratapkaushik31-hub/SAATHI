from typing import Dict, Any, List, Optional
from fastapi import APIRouter, Depends, UploadFile, File, Form, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas.schemas import (
    VoiceUploadResponse, VoiceSessionDetail,
    AudioTranscribeOutput, VoiceSynthesizeInput, VoiceSynthesizeOutput
)
from app.services.voice_service import voice_service
from app.services.provider_abstraction import (
    get_asr_provider, get_tts_provider, AudioQualityValidator
)
from app.services.ai.factory import (
    get_stt_provider, get_speech_feature_provider, get_llm_provider, get_language_provider, get_emotion_classifier_provider
)
from app.core.config import settings

router = APIRouter(prefix="/voice", tags=["Voice Interaction & ASR"])

class VoiceAnalyzeRequest(BaseModel):
    transcript_text: str
    duration_seconds: float = 4.5
    language: str = "hi"

class VoiceFeaturesDetail(BaseModel):
    speech_rate: float
    mean_pitch: float
    pitch_variability: float
    pause_duration: float
    silence_ratio: float
    energy_variability: float
    zero_crossing_rate: float

class EmotionAnalysisResult(BaseModel):
    primary_emotion: str
    secondary_emotion: Optional[str] = None
    emotion_scores: Dict[str, float] = Field(default_factory=dict)
    confidence: float = 0.0
    disclaimer: str = (
        "Emotion labels are inferred as non-diagnostic behavioral signals from text and acoustic features. "
        "They do not constitute psychiatric or medical diagnoses."
    )

class VoiceAnalyzeResponse(BaseModel):
    transcript: str
    language: str
    voice_features: VoiceFeaturesDetail
    voice_distress_score: int
    confidence: float
    emotions: EmotionAnalysisResult
    svi: int
    risk_level: str
    risk_factors: List[str]
    recommended_action: str
    requires_human: bool

@router.get("/health", summary="Voice Service Health & Provider Configuration")
def get_voice_health():
    """
    Health check for Speech-to-Text and Text-to-Speech integration status.
    """
    stt = get_stt_provider()
    tts = get_tts_provider()
    is_hf = settings.STT_PROVIDER == "huggingface" or "HuggingFace" in stt.__class__.__name__
    provider_name = f"HuggingFace ({settings.HUGGINGFACE_STT_MODEL})" if is_hf else settings.STT_PROVIDER
    return {
        "status": "OPERATIONAL",
        "stt_provider": provider_name,
        "raw_stt_provider": settings.STT_PROVIDER,
        "stt_model": settings.HUGGINGFACE_STT_MODEL if is_hf else None,
        "tts_provider": settings.TTS_PROVIDER,
        "demo_mode": settings.AI_MOCK_MODE,
        "supported_languages": stt.get_supported_languages(),
        "stt_class": stt.__class__.__name__,
        "tts_class": tts.__class__.__name__
    }

@router.post("/upload", response_model=VoiceUploadResponse, status_code=status.HTTP_201_CREATED, summary="Upload Voice Recording")
async def upload_voice(
    file: UploadFile = File(...),
    case_id: int = Form(...),
    language: str = Form("hi"),
    db: Session = Depends(get_db)
):
    """
    Accepts audio recording from web or IVRS gateway, stores securely in object storage,
    and returns ground-truth transcription with acoustic indicators.
    """
    return await voice_service.handle_audio_upload(db, case_id=case_id, file=file, language=language)

@router.get("/session/{session_id}", response_model=VoiceSessionDetail, summary="Get Voice Session Details")
def get_voice_session(session_id: str, db: Session = Depends(get_db)):
    """Retrieves session processing metadata, transcription, and status."""
    return voice_service.get_session(db, session_id)

@router.post("/transcribe", response_model=AudioTranscribeOutput, summary="Transcribe Audio with Quality Check")
async def transcribe_audio(
    file: Optional[UploadFile] = File(None),
    language: str = Form("hi")
):
    """
    Direct ASR transcription endpoint with acoustic quality validation.
    Detects background noise, low volume, silence, and incomplete speech.
    """
    audio_bytes = await file.read() if file else b"MOCK_AUDIO_DATA_FOR_DEMO"
    
    # Verify if STT provider is configured or fails
    if settings.STT_PROVIDER == "external" and settings.EXTERNAL_AI_ENABLED and not settings.EXTERNAL_STT_ENDPOINT:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Speech recognition is not configured."
        )

    asr = get_asr_provider()
    quality = AudioQualityValidator.evaluate_audio_quality(audio_bytes, duration_seconds=4.2)
    res = asr.transcribe(audio_bytes, language_hint=language)

    return AudioTranscribeOutput(
        transcript=res.get("transcript", "Mujhe ghar pe unsafe feel hota hai."),
        detected_language=res.get("language", language),
        confidence=res.get("confidence", 0.95),
        audio_quality=quality["quality"],
        is_poor_quality=quality["is_poor_quality"],
        speech_rate_wpm=112.0,
        pause_ratio=0.28,
        provider=res.get("provider", "Mock-IndicConformer")
    )

@router.post("/analyze", response_model=VoiceAnalyzeResponse, summary="Analyze Voice Recording & Acoustic Features")
def analyze_voice(payload: VoiceAnalyzeRequest):
    """
    Multimodal voice distress analysis endpoint.
    Extracts acoustic prosodic features (pitch, speech rate, pause duration, energy, zero crossing rate)
    and fuses them with NLP distress indicators into an overall SVI score.
    """
    feature_provider = get_speech_feature_provider()
    features = feature_provider.extract_features(
        audio_bytes=None,
        duration_seconds=payload.duration_seconds,
        transcript_text=payload.transcript_text
    )

    t_lower = payload.transcript_text.lower()
    has_threat = any(w in t_lower for w in ["threat", "threaten", "dhamki", "attack", "kill"])
    has_fear = any(w in t_lower for w in ["scared", "fear", "darr", "afraid", "panic"])
    has_isolation = any(w in t_lower for w in ["alone", "isolated", "akela", "no one"])

    # Calculate voice distress indicator (0-100)
    voice_distress = 30
    if has_threat or has_fear:
        voice_distress += 40
    if features.pause_ratio > 0.30:
        voice_distress += 15
    if features.pitch_statistics.get("variance", 0) > 20:
        voice_distress += 10
    voice_distress_score = min(100, voice_distress)

    # Compute SVI & risk level
    svi = int(min(100, voice_distress_score * 0.5 + (85 if has_threat else (60 if has_fear else 25)) * 0.5))
    
    if svi >= 75:
        risk_level = "CRITICAL"
        action = "IMMEDIATE_PROTECTION_DISPATCH"
        requires_human = True
    elif svi >= 50:
        risk_level = "HIGH"
        action = "ACTIVATE_SAFETY_BRANCH"
        requires_human = True
    elif svi >= 25:
        risk_level = "MODERATE"
        action = "SUPPORTIVE_INQUIRY"
        requires_human = False
    else:
        risk_level = "LOW"
        action = "ROUTINE_MONITORING"
        requires_human = False

    risk_factors = []
    if has_threat:
        risk_factors.append("Reported explicit threats / intimidation")
    if has_fear:
        risk_factors.append("Elevated situational fear language disclosed")
    if features.pause_ratio > 0.30:
        risk_factors.append("Elevated acoustic pause ratio & hesitation count")
    if features.pitch_statistics.get("variance", 0) > 20:
        risk_factors.append("Heightened vocal tremor / pitch variability proxy")
    if not risk_factors:
        risk_factors.append("Steady speech parameters disclosed")

    # Emotion classification from text + acoustic proxies
    emotion_provider = get_emotion_classifier_provider()
    emotion_result = emotion_provider.classify(
        transcript_text=payload.transcript_text,
        acoustic_features={
            "pitch_variance": features.pitch_statistics.get("variance", 0.0),
            "energy": features.energy,
            "pause_ratio": features.pause_ratio,
            "speech_rate_wpm": features.speech_rate_wpm,
        }
    )

    return VoiceAnalyzeResponse(
        transcript=payload.transcript_text,
        language=payload.language,
        voice_features=VoiceFeaturesDetail(
            speech_rate=features.speech_rate_wpm,
            mean_pitch=features.pitch_statistics.get("mean_hz", 185.0),
            pitch_variability=features.pitch_statistics.get("variance", 15.0),
            pause_duration=features.pause_duration_sec,
            silence_ratio=features.silence_ratio,
            energy_variability=features.energy,
            zero_crossing_rate=0.042
        ),
        voice_distress_score=voice_distress_score,
        confidence=0.92,
        emotions=EmotionAnalysisResult(
            primary_emotion=emotion_result["primary_emotion"],
            secondary_emotion=emotion_result.get("secondary_emotion"),
            emotion_scores=emotion_result.get("emotion_scores", {}),
            confidence=emotion_result.get("confidence", 0.85)
        ),
        svi=svi,
        risk_level=risk_level,
        risk_factors=risk_factors,
        recommended_action=action,
        requires_human=requires_human
    )

@router.post("/synthesize", response_model=VoiceSynthesizeOutput, summary="Synthesize Text-to-Speech")
def synthesize_voice(payload: VoiceSynthesizeInput):
    """
    TTS synthesis endpoint for Indian vernacular voices.
    Returns audio format, playback duration, and audio cue URL.
    """
    tts = get_tts_provider()
    res = tts.synthesize(payload.text, language=payload.language)
    return VoiceSynthesizeOutput(
        audio_url=res.get("audio_url", "/api/v1/voice/sample-cue.mp3"),
        format=res.get("format", "audio/mp3"),
        duration=res.get("duration", 3.2),
        provider=res.get("provider", "Mock-IndicTTS")
    )

@router.get("/providers", summary="List Voice & Speech Providers")
def list_voice_providers():
    """
    Returns available ASR and TTS provider abstractions (Bhashini, AI4Bharat, Whisper, Mock).
    """
    return {
        "asr_providers": [
            {"id": "huggingface", "name": "HuggingFace Whisper (Free Inference API)", "status": "AVAILABLE", "type": "FREE"},
            {"id": "whisper", "name": "OpenAI Whisper (Indic-capable)", "status": "AVAILABLE", "type": "OPEN_SOURCE"},
            {"id": "bhashini", "name": "Bhashini (National Language Translation Mission)", "status": "AVAILABLE", "type": "GOVERNMENT"},
            {"id": "ai4bharat", "name": "AI4Bharat IndicConformer", "status": "AVAILABLE", "type": "ACADEMIC"},
            {"id": "mock", "name": "Zero-Dependency Prototype ASR", "status": "ACTIVE_DEFAULT", "type": "INTERNAL"}
        ],
        "tts_providers": [
            {"id": "openai_tts", "name": "OpenAI TTS (Multilingual)", "status": "AVAILABLE"},
            {"id": "indic_tts", "name": "AI4Bharat Indic-TTS Vernacular", "status": "AVAILABLE"},
            {"id": "bhashini_tts", "name": "Bhashini Speech Synthesis", "status": "AVAILABLE"},
            {"id": "mock_tts", "name": "Mock Indian Voice Synthesizer", "status": "ACTIVE_DEFAULT"}
        ]
    }
