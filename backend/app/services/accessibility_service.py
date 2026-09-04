import datetime
from typing import Dict, Any, List, Optional
from sqlalchemy.orm import Session
from app.models.models import AccessibilityPreference, Case
from app.schemas.schemas import AccessibilityPreferencesIn, AccessibilityPreferencesOut


class AccessibilityService:
    """
    Accessibility Engine supporting WCAG 2.1 AAA & Rights of Persons with Disabilities Act.
    Handles visual, hearing, motor, speech, and cognitive accommodation.
    Translates clinical psychological inquiries into trauma-informed, plain language.
    """

    # Plain-language trauma-informed simplified question bank (Req 27, 28, 29)
    # Zero complex clinical terms (e.g. no "persistent hyperarousal" -> "extremely alert, frightened or unable to relax")
    SIMPLIFIED_EASY_QUESTIONS = [
        {
            "id": "easy_q1",
            "domain": "SAFETY",
            "text": "Do you feel safe right now?",
            "text_hi": "क्या आप अभी इस समय सुरक्षित महसूस कर रहे हैं?",
            "audio_prompt": "Do you feel safe right now? Press Yes, No, or Not Sure.",
            "audio_prompt_hi": "क्या आप अभी सुरक्षित हैं? हाँ, नहीं, या निश्चित नहीं चुनें।",
            "icon": "shield",
            "options": [
                {"id": "yes", "label": "YES (हाँ)", "icon": "check-circle", "is_safe": True},
                {"id": "no", "label": "NO (नहीं)", "icon": "alert-triangle", "is_safe": False},
                {"id": "not_sure", "label": "NOT SURE (पक्का नहीं)", "icon": "help-circle", "is_safe": None}
            ]
        },
        {
            "id": "easy_q2",
            "domain": "THREAT",
            "text": "Has anyone threatened you, your family, or your home?",
            "text_hi": "क्या किसी ने आपको, आपके परिवार को या आपके घर को कोई धमकी दी है?",
            "audio_prompt": "Has anyone threatened you or your family? Press Yes or No.",
            "audio_prompt_hi": "क्या किसी ने आपको या आपके परिवार को धमकी दी है?",
            "icon": "alert-octagon",
            "options": [
                {"id": "yes", "label": "YES (हाँ)", "icon": "alert-triangle", "is_safe": False},
                {"id": "no", "label": "NO (नहीं)", "icon": "check-circle", "is_safe": True},
                {"id": "prefer_not", "label": "PREFER NOT TO SAY (बताना नहीं चाहते)", "icon": "minus-circle", "is_safe": None}
            ]
        },
        {
            "id": "easy_q3",
            "domain": "FEAR_ALERTNESS",
            "text": "Do you often feel extremely alert, frightened, or unable to relax?",
            "text_hi": "क्या आप अक्सर बहुत डरे हुए, चौंकने वाले या बेचैन महसूस करते हैं?",
            "audio_prompt": "Do you often feel extremely alert, frightened or unable to relax?",
            "audio_prompt_hi": "क्या आप अक्सर बहुत डरे हुए या बेचैन महसूस करते हैं?",
            "icon": "heart-pulse",
            "options": [
                {"id": "often", "label": "OFTEN (अक्सर)", "icon": "frown", "is_safe": False},
                {"id": "sometimes", "label": "SOMETIMES (कभी-कभी)", "icon": "meh", "is_safe": True},
                {"id": "rarely", "label": "RARELY (कभी नहीं)", "icon": "smile", "is_safe": True}
            ]
        },
        {
            "id": "easy_q4",
            "domain": "SUPPORT",
            "text": "Is there someone you trust whom you can talk to today?",
            "text_hi": "क्या आज आपके पास कोई भरोसेमंद व्यक्ति है जिससे आप बात कर सकते हैं?",
            "audio_prompt": "Is there someone you trust whom you can talk to today?",
            "audio_prompt_hi": "क्या आज आपके पास कोई भरोसेमंद व्यक्ति है?",
            "icon": "users",
            "options": [
                {"id": "yes", "label": "YES, I HAVE SUPPORT (हाँ, मददगार हैं)", "icon": "user-check", "is_safe": True},
                {"id": "no", "label": "NO, I AM ALONE (नहीं, मैं अकेला हूँ)", "icon": "user-x", "is_safe": False},
                {"id": "need_help", "label": "I NEED HUMAN HELP (मुझे अधिकारी चाहिए)", "icon": "phone-call", "is_safe": False}
            ]
        }
    ]

    def get_preferences(self, db: Session, case_id: int) -> AccessibilityPreferencesOut:
        pref = db.query(AccessibilityPreference).filter(AccessibilityPreference.case_id == case_id).first()
        if not pref:
            # Default preferences
            return AccessibilityPreferencesOut(
                case_id=case_id,
                font_size="normal",
                high_contrast=False,
                voice_guidance=False,
                captions=True,
                simplified_mode=False,
                reduced_motion=False,
                updated_at=datetime.datetime.utcnow()
            )
        return AccessibilityPreferencesOut.model_validate(pref)

    def update_preferences(self, db: Session, payload: AccessibilityPreferencesIn) -> AccessibilityPreferencesOut:
        target_case_id = payload.case_id or 1
        pref = db.query(AccessibilityPreference).filter(AccessibilityPreference.case_id == target_case_id).first()
        if not pref:
            pref = AccessibilityPreference(
                case_id=target_case_id,
                font_size=payload.font_size or "normal",
                high_contrast=payload.high_contrast or False,
                voice_guidance=payload.voice_guidance or False,
                captions=payload.captions if payload.captions is not None else True,
                simplified_mode=payload.simplified_mode or False,
                reduced_motion=payload.reduced_motion or False
            )
            db.add(pref)
        else:
            if payload.font_size is not None:
                pref.font_size = payload.font_size
            if payload.high_contrast is not None:
                pref.high_contrast = payload.high_contrast
            if payload.voice_guidance is not None:
                pref.voice_guidance = payload.voice_guidance
            if payload.captions is not None:
                pref.captions = payload.captions
            if payload.simplified_mode is not None:
                pref.simplified_mode = payload.simplified_mode
            if payload.reduced_motion is not None:
                pref.reduced_motion = payload.reduced_motion

        db.commit()
        db.refresh(pref)
        return AccessibilityPreferencesOut.model_validate(pref)

    def get_simplified_questions(self, language: str = "hi") -> List[Dict[str, Any]]:
        return self.SIMPLIFIED_EASY_QUESTIONS


accessibility_service = AccessibilityService()
