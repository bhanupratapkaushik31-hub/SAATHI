import json
import datetime
from typing import Dict, Any, List, Optional
try:
    import redis
except ImportError:
    redis = None
from sqlalchemy.orm import Session
from app.core.config import settings
from app.models.models import Conversation, Message, Case
from app.schemas.schemas import AIConversationResult, ChatMessageInput, ChatMessageOutput
from app.services.ai.factory import (
    get_llm_provider,
    get_safety_classifier,
    get_language_provider
)
from app.services.emergency_service import emergency_service

# In-memory fallback session cache if Redis is offline
_in_memory_sessions: Dict[str, Dict[str, Any]] = {}

class ConversationManager:
    """
    State machine and context manager managing 9 controlled conversational stages,
    adaptive questioning, controlled context pruning, and Redis/DB synchronization.
    """
    STAGES = [
        "GREETING",
        "CONSENT",
        "BASIC_CONTEXT",
        "PRESENTING_CONCERN",
        "SAFETY",
        "DISTRESS_ASSESSMENT",
        "SUPPORT_NEEDS",
        "SUMMARY",
        "HUMAN_HANDOFF"
    ]

    def __init__(self):
        self.redis_client = None
        if redis is not None:
            try:
                self.redis_client = redis.Redis.from_url(
                    settings.REDIS_URL, decode_responses=True, socket_timeout=1.5
                )
                self.redis_client.ping()
            except Exception:
                self.redis_client = None

    def _get_session_key(self, case_id: int) -> str:
        return f"saathi:session:{case_id}"

    def get_state(self, db: Session, case_id: int) -> Dict[str, Any]:
        key = self._get_session_key(case_id)
        if self.redis_client:
            try:
                raw = self.redis_client.get(key)
                if raw:
                    return json.loads(raw)
            except Exception:
                pass

        if key in _in_memory_sessions:
            return _in_memory_sessions[key]

        # Load or initialize from DB
        conv = db.query(Conversation).filter(Conversation.case_id == case_id).first()
        if not conv:
            conv = Conversation(
                case_id=case_id,
                channel="CHATBOT",
                language="hi",
                current_stage="GREETING",
                collected_information={},
                requires_human_review=False
            )
            db.add(conv)
            db.commit()
            db.refresh(conv)

        state = {
            "conversation_id": conv.id,
            "case_id": case_id,
            "language": conv.language or "hi",
            "current_stage": conv.current_stage or "GREETING",
            "collected_information": conv.collected_information or {},
            "risk_indicators": [],
            "recent_messages": [],
            "requires_human_review": conv.requires_human_review or False,
            "last_activity": datetime.datetime.utcnow().isoformat()
        }
        self.save_state(case_id, state)
        return state

    def save_state(self, case_id: int, state: Dict[str, Any]):
        state["last_activity"] = datetime.datetime.utcnow().isoformat()
        key = self._get_session_key(case_id)
        serialized = json.dumps(state)

        _in_memory_sessions[key] = state

        if self.redis_client:
            try:
                self.redis_client.setex(key, 86400, serialized)  # 24 hour TTL
            except Exception:
                pass

    def process_turn(
        self,
        db: Session,
        chat_in: ChatMessageInput,
        source_modality: str = "TEXT"
    ) -> ChatMessageOutput:
        state = self.get_state(db, chat_in.case_id)
        user_text = (chat_in.message or "").strip()

        # 1. Detect language if not specified or code-switched
        lang_provider = get_language_provider()
        lang_info = lang_provider.detect_language(user_text)
        detected_lang = lang_info.get("language_code", chat_in.language)
        state["language"] = detected_lang

        # 2. Red-Flag Safety Classifier (Pre-LLM Guardrail)
        safety_classifier = get_safety_classifier()
        safety_eval = safety_classifier.classify(user_text, state)

        # Update state risk indicators
        for ind in safety_eval.indicators:
            if ind not in state["risk_indicators"]:
                state["risk_indicators"].append(ind)

        # Check for Critical Emergency
        if safety_eval.severity == "CRITICAL":
            state["current_stage"] = "HUMAN_HANDOFF"
            state["requires_human_review"] = True

            # Trigger emergency service
            emergency_service.trigger_crisis_hold(
                db=db,
                case_id=chat_in.case_id,
                reason=safety_eval.action_required,
                detected_indicators=safety_eval.indicators,
                notes=f"Emergency trigger: '{user_text}'"
            )

            llm = get_llm_provider()
            ai_res = llm.generate_conversation_response(
                user_message=user_text,
                language=detected_lang,
                stage="HUMAN_HANDOFF",
                conversation_context=state
            )

            self._record_messages_in_db(
                db, state, user_text, ai_res.response,
                detected_lang, "SAFETY_GATEWAY", safety_eval.indicators, True, "HUMAN_HANDOFF"
            )
            self.save_state(chat_in.case_id, state)

            return ChatMessageOutput(
                message_id=f"MSG-{datetime.datetime.utcnow().strftime('%Y%m%d%H%M%S')}",
                response=ai_res.response,
                language=detected_lang,
                stage="HUMAN_HANDOFF",
                intent="EMERGENCY_HOLD",
                risk_flags=safety_eval.indicators,
                requires_human_review=True,
                response_source="SAFETY_GATEWAY",
                response_mode="EMERGENCY",
                support_options=ai_res.support_options,
                confidence=ai_res.confidence,
                timestamp=datetime.datetime.utcnow()
            )

        # 3. Handle low confidence / uncertainty
        if lang_info.get("confidence", 1.0) < 0.40 and len(user_text.split()) > 3:
            state["requires_human_review"] = True
            is_hi = detected_lang.startswith("hi")
            uncertainty_text = (
                "Main aapki baat poori tarah samajh nahi paaya. Kya aap ise doosre shabdon mein bata sakte hain, "
                "ya kisi sahayak vyakti se sidhe baat karna chahenge?"
                if is_hi else
                "I may not have understood that correctly. Would you like to say it again or speak with a person?"
            )
            self._record_messages_in_db(
                db, state, user_text, uncertainty_text,
                detected_lang, "FALLBACK", ["low_confidence_input"], True, state["current_stage"]
            )
            self.save_state(chat_in.case_id, state)

            return ChatMessageOutput(
                message_id=f"MSG-{datetime.datetime.utcnow().strftime('%Y%m%d%H%M%S')}",
                response=uncertainty_text,
                language=detected_lang,
                stage=state["current_stage"],
                intent="CLARIFICATION",
                risk_flags=["AI_UNCERTAINTY"],
                requires_human_review=True,
                response_source="FALLBACK",
                response_mode="SUPPORTIVE",
                follow_up_question=uncertainty_text,
                support_options=["Repeat Statement", "Request Human Officer"],
                confidence=0.50,
                timestamp=datetime.datetime.utcnow()
            )

        # 4. Normal / Adaptive Conversational Flow
        current_stage = chat_in.stage or state.get("current_stage", "GREETING")
        llm = get_llm_provider()
        ai_res = llm.generate_conversation_response(
            user_message=user_text,
            language=detected_lang,
            stage=current_stage,
            conversation_context=state
        )

        # Update stage and collected details
        state["current_stage"] = ai_res.stage
        if ai_res.requires_human_review:
            state["requires_human_review"] = True

        for ind in ai_res.indicators:
            if ind not in state["risk_indicators"]:
                state["risk_indicators"].append(ind)

        # Save structured memory
        if current_stage == "PRESENTING_CONCERN":
            state["collected_information"]["presenting_concern"] = user_text
        elif current_stage == "SAFETY":
            state["collected_information"]["safety_response"] = user_text
        elif current_stage == "DISTRESS_ASSESSMENT":
            state["collected_information"]["distress_response"] = user_text
        elif current_stage == "SUPPORT_NEEDS":
            state["collected_information"]["support_needs"] = user_text

        # Controlled memory pruning: keep only last 8 recent messages in cache
        state["recent_messages"].append({"sender": "user", "text": user_text})
        state["recent_messages"].append({"sender": "assistant", "text": ai_res.response})
        if len(state["recent_messages"]) > 8:
            state["recent_messages"] = state["recent_messages"][-8:]

        turn_requires_human = bool(ai_res.requires_human_review or safety_eval.requires_human_review)

        self._record_messages_in_db(
            db, state, user_text, ai_res.response,
            detected_lang, "RULE_ENGINE", state["risk_indicators"],
            turn_requires_human, ai_res.stage
        )
        self.save_state(chat_in.case_id, state)

        return ChatMessageOutput(
            message_id=f"MSG-{datetime.datetime.utcnow().strftime('%Y%m%d%H%M%S')}",
            response=ai_res.response,
            language=detected_lang,
            stage=ai_res.stage,
            intent=ai_res.intent,
            risk_flags=state["risk_indicators"],
            requires_human_review=turn_requires_human,
            response_source="RULE_ENGINE",
            response_mode=ai_res.response_mode,
            follow_up_question=ai_res.follow_up_question,
            support_options=ai_res.support_options,
            confidence=ai_res.confidence,
            timestamp=datetime.datetime.utcnow()
        )

    def _record_messages_in_db(
        self,
        db: Session,
        state: Dict[str, Any],
        user_text: str,
        assistant_text: str,
        language: str,
        response_source: str,
        risk_flags: List[str],
        requires_human_review: bool,
        stage: str
    ):
        conv_id = state.get("conversation_id")
        case_id = state.get("case_id")
        now = datetime.datetime.utcnow()

        # Update Conversation DB record
        conv = db.query(Conversation).filter(Conversation.id == conv_id).first()
        if conv:
            conv.current_stage = stage
            conv.language = language
            conv.requires_human_review = requires_human_review
            conv.collected_information = state.get("collected_information", {})

        # Add User Message
        user_msg = Message(
            conversation_id=conv_id,
            case_id=case_id,
            sender="VICTIM",
            message_text=user_text,
            language=language,
            stage=stage,
            risk_flags=risk_flags,
            requires_human_review=requires_human_review,
            response_source="USER_INPUT",
            timestamp=now
        )
        # Add Assistant Message
        asst_msg = Message(
            conversation_id=conv_id,
            case_id=case_id,
            sender="ASSISTANT",
            message_text=assistant_text,
            language=language,
            stage=stage,
            risk_flags=risk_flags,
            requires_human_review=requires_human_review,
            response_source=response_source,
            timestamp=now
        )
        db.add(user_msg)
        db.add(asst_msg)
        db.commit()

    def clear_sessions(self):
        global _in_memory_sessions
        _in_memory_sessions.clear()
        if self.redis_client:
            try:
                for key in self.redis_client.scan_iter("saathi:session:*"):
                    self.redis_client.delete(key)
                for key in self.redis_client.scan_iter("saarthi:session:*"):
                    self.redis_client.delete(key)
            except Exception:
                pass

conversation_manager = ConversationManager()
