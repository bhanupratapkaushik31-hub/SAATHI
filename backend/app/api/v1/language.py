from typing import Dict, Any, List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas.schemas import LanguageDetectInput, LanguageDetectOutput, LanguageSwitchIn
from app.services.language_service import language_service
from app.services.omnichannel_service import omnichannel_service

router = APIRouter(prefix="/language", tags=["Language Engine"])

SUPPORTED_LANGUAGES = [
    {"code": "hi", "name": "Hindi", "native_name": "हिन्दी", "script": "Devanagari"},
    {"code": "en", "name": "English", "native_name": "English", "script": "Latin"},
    {"code": "bn", "name": "Bengali", "native_name": "বাংলা", "script": "Bengali"},
    {"code": "ta", "name": "Tamil", "native_name": "தமிழ்", "script": "Tamil"},
    {"code": "te", "name": "Telugu", "native_name": "తెలుగు", "script": "Telugu"},
    {"code": "mr", "name": "Marathi", "native_name": "मराठी", "script": "Devanagari"},
    {"code": "gu", "name": "Gujarati", "native_name": "ગુજરાતી", "script": "Gujarati"},
    {"code": "kn", "name": "Kannada", "native_name": "ಕನ್ನಡ", "script": "Kannada"},
    {"code": "ml", "name": "Malayalam", "native_name": "മലയാളം", "script": "Malayalam"},
    {"code": "pa", "name": "Punjabi", "native_name": "ਪੰਜਾਬੀ", "script": "Gurmukhi"},
    {"code": "or", "name": "Odia", "native_name": "ଓଡ଼ିଆ", "script": "Odia"},
    {"code": "as", "name": "Assamese", "native_name": "অসমীয়া", "script": "Bengali-Assamese"},
    {"code": "ur", "name": "Urdu", "native_name": "اردو", "script": "Perso-Arabic"},
    {"code": "hinglish", "name": "Hinglish", "native_name": "Hinglish (Code-Switching)", "script": "Latin"}
]

@router.post("/detect", response_model=LanguageDetectOutput, summary="Detect Indian Language & Script")
def detect_language(payload: LanguageDetectInput):
    """
    Detects language code and confidence from Indian vernacular scripts or transliterated Roman text.
    """
    return language_service.detect_language(payload)

@router.post("/switch", summary="Switch Active Language Without Resetting Assessment")
def switch_language(payload: LanguageSwitchIn, db: Session = Depends(get_db)):
    """
    Switches conversation language at any point while keeping assessment state,
    responses, and context intact.
    """
    return omnichannel_service.switch_language(
        db,
        session_id=payload.session_id,
        case_id=payload.case_id,
        target_language=payload.target_language
    )

@router.get("/supported", summary="List All Configured Supported Languages")
def get_supported_languages():
    """
    Returns list of configured Indian vernacular and national languages supported by SAATHI.
    """
    return {
        "supported_languages": SUPPORTED_LANGUAGES,
        "count": len(SUPPORTED_LANGUAGES),
        "code_switching_enabled": True
    }
