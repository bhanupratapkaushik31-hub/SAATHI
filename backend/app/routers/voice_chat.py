from fastapi import APIRouter, UploadFile, File, Form, Depends, HTTPException
from typing import Optional, Dict, Any
from pydantic import BaseModel
from app.services.provider_abstraction import get_asr_provider, get_tts_provider, get_translation_provider
from app.services.voice_engine import voice_engine
from app.services.nlp_engine import nlp_engine

router = APIRouter(prefix="/api/voice", tags=["Voice Assistant"])

class TranscribeRequest(BaseModel):
    sample_text: Optional[str] = None
    language_hint: str = "hi"

class TextAnalyzeRequest(BaseModel):
    text: str
    language: str = "hi"

class TranslateRequest(BaseModel):
    text: str
    source_lang: str = "hi"
    target_lang: str = "en"

class SynthesizeRequest(BaseModel):
    text: str
    language: str = "hi"

@router.post("/transcribe")
async def transcribe_audio(
    file: Optional[UploadFile] = File(None),
    language_hint: str = Form("hi"),
    simulated_phrase: Optional[str] = Form(None)
):
    """
    Multilingual Speech-to-Text & Language Detection endpoint.
    Accepts real audio file upload from browser microphone or simulated phrase for zero-dependency SIH demo.
    """
    asr = get_asr_provider()
    
    if simulated_phrase and simulated_phrase.strip():
        # Clean simulation path for reliable jury demos
        lang = "hi" if any("\u0900" <= ch <= "\u097F" for ch in simulated_phrase) or "darr" in simulated_phrase.lower() or "kal" in simulated_phrase.lower() else "en"
        return {
            "transcript": simulated_phrase.strip(),
            "language": lang,
            "detected_language": lang,
            "confidence": 0.96,
            "duration_seconds": 4.5,
            "engine": "AI4Bharat-IndicConformer-Ready"
        }

    audio_bytes = None
    if file:
        audio_bytes = await file.read()

    res = asr.transcribe(audio_bytes=audio_bytes or b"", language_hint=language_hint)
    if isinstance(res, dict) and "detected_language" not in res:
        res["detected_language"] = res.get("language", language_hint)
    return res

@router.post("/analyze-features")
def analyze_voice_features(req: TranscribeRequest):
    """
    Extracts acoustic prosodic features (speech rate, pause ratio, response latency, pitch variance).
    Used as supporting signals only; never produces standalone clinical diagnoses.
    """
    features = voice_engine.extract_features_from_audio(
        transcript_text=req.sample_text or ""
    )
    return features

@router.post("/nlp-extract")
def nlp_extract(req: TextAnalyzeRequest):
    """
    Extracts structured trauma-informed indicators from raw utterance.
    """
    return nlp_engine.analyze_text(req.text, language=req.language)

@router.post("/translate")
def translate_text(req: TranslateRequest):
    """
    Translates between Indian regional languages and English.
    """
    translator = get_translation_provider()
    translated = translator.translate(req.text, req.source_lang, req.target_lang)
    return {
        "original_text": req.text,
        "translated_text": translated,
        "source_lang": req.source_lang,
        "target_lang": req.target_lang
    }

@router.post("/synthesize")
def synthesize_speech(req: SynthesizeRequest):
    """
    Text-to-Speech synthesis endpoint.
    """
    tts = get_tts_provider()
    return tts.synthesize(req.text, req.language)
