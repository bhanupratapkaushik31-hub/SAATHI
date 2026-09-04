from typing import List, Dict, Any
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas.schemas import AccessibilityPreferencesIn, AccessibilityPreferencesOut
from app.services.accessibility_service import accessibility_service

router = APIRouter(prefix="/accessibility", tags=["Universal Accessibility & Easy Mode"])


@router.get("/preferences", response_model=AccessibilityPreferencesOut, summary="Get Accessibility Accommodations")
def get_preferences(case_id: int = Query(1), db: Session = Depends(get_db)):
    """
    Retrieves user accessibility settings: font_size, high_contrast,
    voice_guidance, captions, simplified_mode, reduced_motion.
    """
    return accessibility_service.get_preferences(db, case_id)


@router.post("/preferences", response_model=AccessibilityPreferencesOut, summary="Update Accessibility Accommodations")
def update_preferences(payload: AccessibilityPreferencesIn, db: Session = Depends(get_db)):
    """
    Persists victim's accessibility accommodations on the server for cross-device synchronization.
    """
    return accessibility_service.update_preferences(db, payload)


@router.get("/simplified-questions", summary="Get Easy Mode Plain-Language Question Bank")
def get_simplified_questions(language: str = Query("hi")):
    """
    Returns trauma-informed simplified questions formatted for low-literacy, elderly,
    and cognitive disability support with icon and audio prompt metadata.
    """
    return accessibility_service.get_simplified_questions(language=language)
