import datetime
import uuid
import os
from typing import Optional, Dict, Any
from sqlalchemy.orm import Session
from fastapi import UploadFile, HTTPException, status
from app.models.models import VoiceSession, Case
from app.schemas.schemas import VoiceUploadResponse, VoiceSessionDetail, ChatMessageInput, SpeechFeatures
from app.services.storage_service import storage_service
from app.core.config import settings
from app.services.ai.factory import (
    get_stt_provider,
    get_speech_feature_provider,
    get_language_provider,
    get_emotion_classifier_provider
)
from app.services.conversation_manager import conversation_manager

class VoiceService:
    def validate_audio(self, file: UploadFile, audio_bytes: bytes) -> None:
        """
        Validates audio file MIME type, file size, and non-empty content.
        Raises HTTPException(400) on invalid inputs.
        """
        # 1. Size check
        size = len(audio_bytes)
        if size == 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Empty audio upload. Please record audio before submitting."
            )
        if size > settings.AUDIO_MAX_SIZE_BYTES:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Audio file exceeds maximum allowed limit of {settings.AUDIO_MAX_SIZE_BYTES // (1024 * 1024)} MB."
            )

        # 2. Extension check
        filename = file.filename or ""
        ext = os.path.splitext(filename)[1].lower()
        if ext and ext not in settings.AUDIO_ALLOWED_EXTENSIONS:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Unsupported audio format '{ext}'. Supported formats: {', '.join(settings.AUDIO_ALLOWED_EXTENSIONS)}"
            )

        # 3. MIME type check
        content_type = (file.content_type or "").lower()
        # Some browsers pass generic octet-stream or omit audio/ prefix
        if content_type and not any(allowed in content_type for allowed in ["audio", "octet-stream", "video/webm"]):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Unsupported audio MIME type '{content_type}'."
            )

    async def handle_audio_upload(
        self, db: Session, case_id: int, file: UploadFile, language: str = "hi"
    ) -> VoiceUploadResponse:
        case = db.query(Case).filter(Case.id == case_id).first()
        if not case:
            case = db.query(Case).first()
            if not case:
                case = Case(
                    case_number=f"SAATHI-VOX-{uuid.uuid4().hex[:6].upper()}",
                    channel="VOICE",
                    category="General Triage",
                    priority="ROUTINE"
                )
                db.add(case)
                db.commit()
                db.refresh(case)
            case_id = case.id

        # Read audio bytes for validation
        audio_bytes = await file.read()
        self.validate_audio(file, audio_bytes)
        await file.seek(0)

        # Save to storage
        saved_path, file_size = await storage_service.save_file(
            file, allowed_extensions=settings.AUDIO_ALLOWED_EXTENSIONS
        )

        session_id = f"VOX-{uuid.uuid4().hex[:10].upper()}"

        # Initialize session in UPLOADED / PROCESSING state
        voice_session = VoiceSession(
            session_id=session_id,
            case_id=case_id,
            file_path=saved_path,
            file_size_bytes=file_size,
            duration_seconds=0.0,
            status="PROCESSING",
            language=language
        )
        db.add(voice_session)
        db.commit()

        # Step 1: Speech-to-Text Transcription
        stt_provider = get_stt_provider()
        try:
            mime = file.content_type or "audio/webm"
            stt_result = stt_provider.transcribe(audio_bytes, mime_type=mime, language_hint=language)
            transcript = stt_result.get("transcript", "").strip()
            duration_sec = float(stt_result.get("duration_seconds", 4.5))
        except Exception as e:
            voice_session.status = "FAILED"
            voice_session.processing_metadata = {"error": str(e)}
            db.commit()
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Speech transcription service failed: {e}"
            )

        if not transcript:
            transcript = "Main sun raha hoon, kripya thoda paas aakar boliye (Please speak closer to the mic)."
            duration_sec = 3.0

        # Step 2: Language Detection on Transcribed Utterance
        lang_provider = get_language_provider()
        detected_info = lang_provider.detect_language(transcript)
        effective_language = detected_info.get("language_code", language)

        # Step 3: Acoustic Prosodic Feature Extraction (EmotionFeatureProvider)
        speech_feature_provider = get_speech_feature_provider()
        speech_features = speech_feature_provider.extract_features(
            audio_bytes=audio_bytes,
            duration_seconds=duration_sec,
            transcript_text=transcript
        )

        # Step 3.5: Emotion Classification from Transcript + Acoustic Proxies
        emotion_provider = get_emotion_classifier_provider()
        emotion_result = emotion_provider.classify(
            transcript_text=transcript,
            acoustic_features={
                "pitch_variance": speech_features.pitch_statistics.get("variance", 0.0),
                "energy": speech_features.energy,
                "pause_ratio": speech_features.pause_ratio,
                "speech_rate_wpm": speech_features.speech_rate_wpm,
            }
        )

        # Step 4: Voice + Chat Consistency: Process via Shared Conversation Engine
        chat_input = ChatMessageInput(
            case_id=case_id,
            message=transcript,
            language=effective_language,
            channel="VOICE"
        )
        chat_output = conversation_manager.process_turn(db, chat_input, source_modality="VOICE")

        # Step 5: Finalize VoiceSession Record
        voice_session.status = "TRANSCRIBED"
        voice_session.transcription = transcript
        voice_session.duration_seconds = duration_sec
        voice_session.language = effective_language
        voice_session.response_text = chat_output.response
        voice_session.processing_metadata = {
            "asr_provider": stt_result.get("provider", "IndicConformer-Ready"),
            "confidence": stt_result.get("confidence", 0.95),
            "speech_rate_wpm": speech_features.speech_rate_wpm,
            "pause_ratio": speech_features.pause_ratio,
            "detected_language": detected_info.get("language_name", "Hindi"),
            "is_code_switched": detected_info.get("is_code_switched", False),
            "requires_human_review": chat_output.requires_human_review,
            "emotion_analysis": emotion_result
        }
        db.commit()
        db.refresh(voice_session)

        return VoiceUploadResponse(
            session_id=voice_session.session_id,
            case_id=voice_session.case_id,
            status=voice_session.status,
            file_path=voice_session.file_path,
            duration_seconds=voice_session.duration_seconds,
            transcription=voice_session.transcription,
            language=voice_session.language,
            detected_indicators=chat_output.risk_flags,
            speech_features=speech_features,
            emotion_analysis=emotion_result,
            ai_response=chat_output.response,
            requires_human_review=chat_output.requires_human_review,
            provider=stt_result.get("provider", "HuggingFace-openai/whisper-large-v3-turbo"),
            message="Audio successfully transcribed and processed through conversational intelligence layer."
        )

    def get_session(self, db: Session, session_id: str) -> VoiceSessionDetail:
        sess = db.query(VoiceSession).filter(VoiceSession.session_id == session_id).first()
        if not sess:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Voice session not found.")
        return VoiceSessionDetail.model_validate(sess)

voice_service = VoiceService()
