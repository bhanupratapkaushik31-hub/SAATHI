import uuid
import datetime
from typing import Dict, Any, Optional
from sqlalchemy.orm import Session
from app.models.models import Case, InteractionSession, ChannelInteraction, Alert, PendingConversationState
from app.schemas.schemas import IVRSWebhookInput, IVRSInputRequest, IVRSResponse
from app.services.provider_abstraction import get_telephony_provider, get_tts_provider
from app.services.omnichannel_service import omnichannel_service


class IVRSService:
    """
    IVRS telephony orchestrator managing automated telephone calls (14566 Helpline),
    Speech-First vernacular voice intent recognition, DTMF fallback,
    and automatic emergency safety interruption.
    """

    MENU_TEXT_HI = (
        "सारथी में आपका स्वागत है। "
        "अपने मौजूदा मामले को जारी रखने के लिए 1 दबाएं या 'कंटिन्यू' कहें। "
        "नई शिकायत या चिंता दर्ज करने के लिए 2 दबाएं। "
        "सुरक्षा सहायता के लिए 3 दबाएं। "
        "सहायता अधिकारी से बात करने के लिए 4 दबाएं। "
        "भाषा बदलने के लिए 5 दबाएं। "
        "दोबारा सुनने के लिए 9 दबाएं, कॉल समाप्त करने के लिए 0 दबाएं।"
    )

    MENU_TEXT_EN = (
        "Welcome to SAATHI. "
        "Press 1 or say 'Continue' to resume your existing case. "
        "Press 2 to report a concern. "
        "Press 3 for immediate safety assistance. "
        "Press 4 to speak to support staff. "
        "Press 5 to change language. "
        "Press 9 to repeat, Press 0 to exit."
    )

    def handle_webhook(self, db: Session, payload: IVRSWebhookInput) -> IVRSResponse:
        telephony = get_telephony_provider()
        # Verify signature
        telephony.verify_webhook_signature(payload.model_dump(), payload.Signature)

        # Match caller phone to existing case
        phone = payload.From.replace(" ", "").replace("-", "")
        case = omnichannel_service.resolve_case(db, phone=phone)
        if not case:
            case = db.query(Case).filter(Case.is_active == True).first()

        # Start or get session
        session_id = f"ivrs_{payload.CallSid}"
        sess = db.query(InteractionSession).filter(InteractionSession.session_id == session_id).first()
        if not sess:
            sess = InteractionSession(
                session_id=session_id,
                case_id=case.id if case else 1,
                channel="IVRS",
                language="hi",
                status="ACTIVE",
                consent_status="GRANTED"
            )
            db.add(sess)
            db.commit()

        # Check if caller already provided input in webhook (digits or speech)
        if payload.Digits or payload.SpeechResult:
            return self.process_input(db, IVRSInputRequest(
                session_id=session_id,
                input_type="SPEECH" if payload.SpeechResult else "DTMF",
                digits=payload.Digits,
                speech_text=payload.SpeechResult
            ))

        # Check if pending assessment exists to greet caller personally
        pending = db.query(PendingConversationState).filter(PendingConversationState.case_id == case.id).first() if case else None
        greeting = ""
        if pending and pending.assessment_stage:
            greeting = f"नमस्ते। आपका मामला {case.case_number} पाया गया है। " + self.MENU_TEXT_HI
        else:
            greeting = self.MENU_TEXT_HI

        return IVRSResponse(
            session_id=session_id,
            case_id=case.id if case else None,
            prompt_text=greeting,
            audio_url="/api/v1/voice/sample-ivrs-prompt.mp3",
            expected_input="DTMF_OR_SPEECH",
            current_menu_level=1,
            is_emergency=False,
            hangup=False
        )

    def process_input(self, db: Session, req: IVRSInputRequest) -> IVRSResponse:
        sess = db.query(InteractionSession).filter(InteractionSession.session_id == req.session_id).first()
        case_id = sess.case_id if sess else 1
        case = db.query(Case).filter(Case.id == case_id).first()

        telephony = get_telephony_provider()
        parsed = telephony.interpret_input(digits=req.digits, speech_text=req.speech_text)
        intent = parsed.get("intent", "UNKNOWN")

        # Emergency interruption check
        if parsed.get("is_emergency") or intent == "SAFETY_ASSISTANCE":
            if case:
                alert = Alert(
                    case_id=case.id,
                    type="CRITICAL_RISK",
                    severity="RED",
                    priority="RED",
                    title="IVRS Emergency Assistance Triggered",
                    description=f"Victim triggered immediate safety assistance during IVRS call. Input: '{req.speech_text or req.digits}'",
                    reason="IVRS_CRISIS_INPUT",
                    status="ACTIVE"
                )
                db.add(alert)
                db.commit()

            emergency_prompt = (
                "आपकी सुरक्षा हमारी सर्वोच्च प्राथमिकता है। एक वरिष्ठ अधिकारी को तुरंत सूचित किया गया है। "
                "यदि आप तत्काल शारीरिक खतरे में हैं, तो कृपया लाइन पर बने रहें या सीधे 112 पर कॉल करें।"
                if (sess and sess.language == "hi") else
                "Your safety is our top priority. An emergency alert has been sent to duty staff. "
                "If you are in immediate danger, please stay on the line or call 112 directly."
            )
            return IVRSResponse(
                session_id=req.session_id,
                case_id=case_id,
                prompt_text=emergency_prompt,
                audio_url="/api/v1/voice/emergency-tone.mp3",
                expected_input="NONE",
                current_menu_level=99,
                is_emergency=True,
                hangup=False
            )

        if intent == "CONTINUE_CASE":
            pending = db.query(PendingConversationState).filter(PendingConversationState.case_id == case_id).first()
            stage = pending.assessment_stage if pending else "SAFETY"
            cont_prompt = (
                f"मूल्यांकन जारी रखा जा रहा है। वर्तमान चरण: {stage}। "
                "क्या पिछले 24 घंटों में किसी ने आपको डराया या धमकाया है? हाँ के लिए 1 दबाएं या 'हाँ' कहें, नहीं के लिए 2 दबाएं।"
                if (sess and sess.language == "hi") else
                f"Resuming your assessment at stage {stage}. "
                "Has anyone threatened or intimidated you in the last 24 hours? Press 1 or say Yes, Press 2 for No."
            )
            return IVRSResponse(
                session_id=req.session_id,
                case_id=case_id,
                prompt_text=cont_prompt,
                audio_url="/api/v1/voice/sample-question.mp3",
                expected_input="DTMF_OR_SPEECH",
                current_menu_level=2,
                is_emergency=False,
                hangup=False
            )

        elif intent == "TALK_TO_HUMAN":
            from app.schemas.schemas import HumanHandoffRequestIn
            omnichannel_service.request_human_handoff(
                db,
                payload=HumanHandoffRequestIn(
                    case_id=case_id,
                    session_id=req.session_id,
                    reason="IVRS_HUMAN_REQUEST",
                    priority="HIGH",
                    channel="IVRS"
                )
            )
            return IVRSResponse(
                session_id=req.session_id,
                case_id=case_id,
                prompt_text="आपकी कॉल को सहायता अधिकारी को स्थानांतरित किया जा रहा है। कृपया प्रतीक्षा करें।",
                audio_url="/api/v1/voice/transfer-hold.mp3",
                expected_input="NONE",
                current_menu_level=3,
                is_emergency=False,
                hangup=False
            )

        elif intent == "CHANGE_LANGUAGE":
            new_lang = "en" if (sess and sess.language == "hi") else "hi"
            if sess:
                sess.language = new_lang
                db.commit()
            lang_prompt = (
                "Language changed to English. Welcome to SAATHI. Press 1 to continue case, Press 2 to report, Press 3 for safety."
                if new_lang == "en" else
                "भाषा हिन्दी में बदल दी गई है। जारी रखने के लिए 1 दबाएं, शिकायत के लिए 2 दबाएं।"
            )
            return IVRSResponse(
                session_id=req.session_id,
                case_id=case_id,
                prompt_text=lang_prompt,
                audio_url="/api/v1/voice/lang-changed.mp3",
                expected_input="DTMF_OR_SPEECH",
                current_menu_level=1,
                is_emergency=False,
                hangup=False
            )

        elif intent == "EXIT_CALL":
            if sess:
                sess.status = "COMPLETED"
                sess.ended_at = datetime.datetime.utcnow()
                db.commit()
            return IVRSResponse(
                session_id=req.session_id,
                case_id=case_id,
                prompt_text="सारथी हेल्पलाइन पर संपर्क करने के लिए धन्यवाद। सुरक्षित रहें। नमस्ते।",
                audio_url="/api/v1/voice/goodbye.mp3",
                expected_input="NONE",
                current_menu_level=0,
                is_emergency=False,
                hangup=True
            )

        # Default: Repeat menu or clarification
        return IVRSResponse(
            session_id=req.session_id,
            case_id=case_id,
            prompt_text="हमें आपका विकल्प समझ नहीं आया। " + self.MENU_TEXT_HI,
            audio_url="/api/v1/voice/clarification.mp3",
            expected_input="DTMF_OR_SPEECH",
            current_menu_level=1,
            is_emergency=False,
            hangup=False
        )


ivrs_service = IVRSService()
