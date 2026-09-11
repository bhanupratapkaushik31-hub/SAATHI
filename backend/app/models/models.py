import datetime
from sqlalchemy import (
    Column, Integer, String, Float, Boolean, DateTime, ForeignKey, Text, JSON
)
from sqlalchemy.orm import relationship
from app.database import Base

# ----------------------------------------------------
# 1. Geographic Entities (State & District)
# ----------------------------------------------------
class State(Base):
    __tablename__ = "states"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, index=True, nullable=False)
    code = Column(String(10), unique=True, nullable=False)
    active_cases = Column(Integer, default=0)
    critical_cases = Column(Integer, default=0)
    high_cases = Column(Integer, default=0)
    average_svi = Column(Float, default=50.0)
    sla_compliance_pct = Column(Float, default=90.0)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    districts = relationship("District", back_populates="state", cascade="all, delete-orphan")


class District(Base):
    __tablename__ = "districts"

    id = Column(Integer, primary_key=True, index=True)
    state_id = Column(Integer, ForeignKey("states.id"), nullable=False)
    name = Column(String(100), index=True, nullable=False)
    total_cases = Column(Integer, default=0)
    critical_count = Column(Integer, default=0)
    high_count = Column(Integer, default=0)
    avg_svi = Column(Float, default=50.0)
    mean_response_hours = Column(Float, default=4.0)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    state = relationship("State", back_populates="districts")
    cases = relationship("Case", back_populates="district_rel")


# ----------------------------------------------------
# 2. User & Authentication
# ----------------------------------------------------
class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(64), unique=True, index=True, nullable=False)
    email = Column(String(120), unique=True, index=True, nullable=True)
    phone = Column(String(30), nullable=True)
    hashed_password = Column(String(255), nullable=False)
    role = Column(String(30), default="COUNSELLOR")  # VICTIM, COUNSELLOR, DISTRICT_OFFICER, STATE_OFFICER, NATIONAL_ADMIN
    full_name = Column(String(100), nullable=False)
    district = Column(String(100), default="Varanasi")
    state = Column(String(100), default="Uttar Pradesh")
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    notifications = relationship("Notification", back_populates="user", cascade="all, delete-orphan")
    assignments = relationship("CounsellorAssignment", back_populates="counsellor", cascade="all, delete-orphan")


# ----------------------------------------------------
# 3. Victim Profile (Privacy-Conscious)
# ----------------------------------------------------
class Victim(Base):
    __tablename__ = "victims"

    id = Column(Integer, primary_key=True, index=True)
    external_ref_id = Column(String(64), unique=True, index=True, nullable=False)
    anonymized_name = Column(String(100), nullable=False)
    phone_hash = Column(String(128), nullable=True)
    preferred_language = Column(String(20), default="hi")  # hi, en, hinglish, etc.
    communication_preference = Column(String(30), default="VOICE_ASSISTED")  # TEXT, VOICE_ASSISTED, PHONE
    accessibility_preferences = Column(JSON, nullable=True)
    consent_status = Column(String(20), default="GRANTED")  # GRANTED, PENDING, WITHDRAWN
    district = Column(String(100), default="Varanasi")
    state = Column(String(100), default="Uttar Pradesh")
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    cases = relationship("Case", back_populates="victim", cascade="all, delete-orphan")
    consents = relationship("Consent", back_populates="victim", cascade="all, delete-orphan")


# ----------------------------------------------------
# 4. Consent Model
# ----------------------------------------------------
class Consent(Base):
    __tablename__ = "consents"

    id = Column(Integer, primary_key=True, index=True)
    consent_id = Column(String(64), unique=True, index=True, nullable=True)
    victim_id = Column(Integer, ForeignKey("victims.id"), nullable=False)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=True)
    purpose = Column(String(50), default="AI_ASSESSMENT")  # DATA_COLLECTION, AI_ASSESSMENT, VOICE_PROCESSING, DATA_SHARING, FOLLOW_UP_MONITORING
    granted = Column(Boolean, default=True)
    consent_version = Column(String(20), default="v2.0-statutory")
    status = Column(String(20), default="GRANTED")  # GRANTED, DECLINED, WITHDRAWN
    channel = Column(String(20), default="WEB")  # WEB, VOICE, IVRS
    language = Column(String(20), default="hi")
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)
    granted_at = Column(DateTime, default=datetime.datetime.utcnow)
    withdrawn_at = Column(DateTime, nullable=True)

    victim = relationship("Victim", back_populates="consents")


# ----------------------------------------------------
# 5. Case Model
# ----------------------------------------------------
class Case(Base):
    __tablename__ = "cases"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(String(64), unique=True, index=True, nullable=True)
    case_number = Column(String(64), unique=True, index=True, nullable=False)
    victim_id = Column(Integer, ForeignKey("victims.id"), nullable=False)
    source_channel = Column(String(30), default="HELPLINE_14566")  # HELPLINE_14566, WEB, CHATBOT, MOBILE, IVRS, OTHER
    case_category = Column(String(100), default="Atrocity & Intimidation")
    incident_type = Column(String(120), default="Atrocity & Intimidation")
    district_id = Column(Integer, ForeignKey("districts.id"), nullable=True)
    state_id = Column(Integer, ForeignKey("states.id"), nullable=True)
    status = Column(String(50), default="INVESTIGATION")
    # REGISTERED, INITIAL_ASSESSMENT, SUPPORT_ASSIGNED, UNDER_INVESTIGATION, LEGAL_SUPPORT, COUNSELLING, PROTECTION_SUPPORT, REHABILITATION, RESOLVED, CLOSED
    case_stage = Column(String(50), default="INVESTIGATION")
    priority = Column(String(20), default="HIGH")  # LOW, MODERATE, HIGH, CRITICAL
    assigned_counsellor = Column(String(100), nullable=True)
    nhaa_reference_id = Column(String(64), default="NHAA-14566-2024-8891")
    police_station = Column(String(100), default="Cantt Police Station")
    fir_number = Column(String(50), default="FIR/402/2024")
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    victim = relationship("Victim", back_populates="cases")
    district_rel = relationship("District", back_populates="cases")
    assessments = relationship("AssessmentSession", back_populates="case", cascade="all, delete-orphan")
    risk_scores = relationship("RiskScore", back_populates="case", cascade="all, delete-orphan")
    risk_histories = relationship("RiskHistory", back_populates="case", cascade="all, delete-orphan")
    interventions = relationship("Intervention", back_populates="case", cascade="all, delete-orphan")
    alerts = relationship("Alert", back_populates="case", cascade="all, delete-orphan")
    events = relationship("CaseEvent", back_populates="case", cascade="all, delete-orphan")
    conversations = relationship("Conversation", back_populates="case", cascade="all, delete-orphan")
    voice_sessions = relationship("VoiceSession", back_populates="case", cascade="all, delete-orphan")
    svi_assessments = relationship("SVIAssessment", back_populates="case", cascade="all, delete-orphan")
    baseline_profile = relationship("BaselineProfile", back_populates="case", uselist=False, cascade="all, delete-orphan")
    human_reviews = relationship("HumanReview", back_populates="case", cascade="all, delete-orphan")
    monitoring_profile = relationship("MonitoringProfile", back_populates="case", uselist=False, cascade="all, delete-orphan")
    checkins = relationship("CheckIn", back_populates="case", cascade="all, delete-orphan")
    trajectories = relationship("DistressTrajectory", back_populates="case", cascade="all, delete-orphan")
    early_warnings = relationship("EarlyWarningAssessment", back_populates="case", cascade="all, delete-orphan")
    alert_events = relationship("AlertEvent", back_populates="case", cascade="all, delete-orphan")
    handoffs = relationship("CaseHandoff", back_populates="case", cascade="all, delete-orphan")
    followups = relationship("FollowUpRecord", back_populates="case", cascade="all, delete-orphan")
    closures = relationship("CaseClosure", back_populates="case", cascade="all, delete-orphan")
    case_notes = relationship("CaseNote", back_populates="case", cascade="all, delete-orphan")
    assignments = relationship("CounsellorAssignment", cascade="all, delete-orphan")
    interaction_sessions = relationship("InteractionSession", back_populates="case", cascade="all, delete-orphan")
    channel_interactions = relationship("ChannelInteraction", back_populates="case", cascade="all, delete-orphan")
    consent_records = relationship("ConsentRecord", back_populates="case", cascade="all, delete-orphan")
    pending_state = relationship("PendingConversationState", back_populates="case", uselist=False, cascade="all, delete-orphan")
    handoff_requests = relationship("HumanHandoffRequest", back_populates="case", cascade="all, delete-orphan")
    accessibility_pref = relationship("AccessibilityPreference", back_populates="case", uselist=False, cascade="all, delete-orphan")
    language_pref = relationship("LanguagePreference", back_populates="case", uselist=False, cascade="all, delete-orphan")


# ----------------------------------------------------
# 6. Conversation & Chat Message Models
# ----------------------------------------------------
class Conversation(Base):
    __tablename__ = "conversations"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False)
    channel = Column(String(30), default="CHATBOT")
    language = Column(String(20), default="hi")
    current_stage = Column(String(50), default="GREETING")  # GREETING, CONSENT, BASIC_CONTEXT, PRESENTING_CONCERN, SAFETY, DISTRESS_ASSESSMENT, SUPPORT_NEEDS, SUMMARY, HUMAN_HANDOFF
    collected_information = Column(JSON, nullable=True)
    requires_human_review = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    case = relationship("Case", back_populates="conversations")
    messages = relationship("Message", back_populates="conversation", cascade="all, delete-orphan")


class Message(Base):
    __tablename__ = "messages"

    id = Column(Integer, primary_key=True, index=True)
    conversation_id = Column(Integer, ForeignKey("conversations.id"), nullable=False)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False)
    sender = Column(String(20), default="VICTIM")  # VICTIM, ASSISTANT, COUNSELLOR
    message_text = Column(Text, nullable=False)
    language = Column(String(20), default="hi")
    stage = Column(String(50), nullable=True)
    risk_flags = Column(JSON, nullable=True)  # List of detected safety/threat indicators
    requires_human_review = Column(Boolean, default=False)
    response_source = Column(String(30), default="RULE_ENGINE")  # MOCK, LLM, RULE_ENGINE, SAFETY_GATEWAY, FALLBACK
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)

    conversation = relationship("Conversation", back_populates="messages")


class HumanHandoffQueue(Base):
    __tablename__ = "human_handoff_queue"

    id = Column(Integer, primary_key=True, index=True)
    handoff_id = Column(String(64), unique=True, index=True, nullable=False)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False)
    reason = Column(String(50), nullable=False)  # HIGH_RISK, CRITICAL_RISK, USER_REQUEST, REPEATED_DISTRESS, SAFETY_CONCERN, AI_UNCERTAINTY
    urgency = Column(String(20), default="HIGH")  # MODERATE, HIGH, CRITICAL
    notes = Column(Text, nullable=True)
    status = Column(String(30), default="QUEUED")  # QUEUED, ASSIGNED, RESOLVED, DISMISSED
    assigned_to = Column(String(100), nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    resolved_at = Column(DateTime, nullable=True)


# ----------------------------------------------------
# 7. Voice Session
# ----------------------------------------------------
class VoiceSession(Base):
    __tablename__ = "voice_sessions"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(String(64), unique=True, index=True, nullable=False)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False)
    file_path = Column(String(255), nullable=True)
    file_size_bytes = Column(Integer, default=0)
    duration_seconds = Column(Float, default=0.0)
    status = Column(String(30), default="UPLOADED")  # UPLOADED, PROCESSING, TRANSCRIBED, FAILED
    transcription = Column(Text, nullable=True)
    language = Column(String(20), default="hi")
    processing_metadata = Column(JSON, nullable=True)
    response_text = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    case = relationship("Case", back_populates="voice_sessions")


# ----------------------------------------------------
# 8. Assessment Session & Responses
# ----------------------------------------------------
class AssessmentSession(Base):
    __tablename__ = "assessment_sessions"

    id = Column(Integer, primary_key=True, index=True)
    assessment_id = Column(String(64), unique=True, index=True, nullable=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False)
    session_number = Column(Integer, default=1)
    channel = Column(String(20), default="VOICE")  # VOICE, WEB, IVRS, CHATBOT, NHAA, TEXT, MOBILE
    language = Column(String(20), default="hi")
    status = Column(String(30), default="COMPLETED")  # IN_PROGRESS, COMPLETED, ABORTED_SAFETY

    # PS 26093 First-Contact & Assessment Types
    assessment_type = Column(String(50), default="PERIODIC_CHECKIN")  # FIRST_CONTACT, PERIODIC_CHECKIN, POST_INTERVENTION, EMERGENCY_REASSESSMENT
    assessment_channel = Column(String(30), default="PORTAL")  # NHAA, PORTAL, CHATBOT, MOBILE, IVRS, VOICE, TEXT, COUNSELLOR
    assessment_timestamp = Column(DateTime, default=datetime.datetime.utcnow)
    consent_status = Column(String(20), default="GRANTED")

    # Real-Time SVI & Domain Scores
    svi_score = Column(Float, nullable=True)
    risk_level = Column(String(20), nullable=True)  # LOW, MODERATE, HIGH, CRITICAL
    distress_score = Column(Float, default=0.0)
    safety_threat_score = Column(Float, default=0.0)
    intimidation_score = Column(Float, default=0.0)
    vulnerability_score = Column(Float, default=0.0)

    # Multimodal Intelligence Payloads
    emotion_summary = Column(JSON, nullable=True)
    acoustic_features = Column(JSON, nullable=True)
    detected_indicators = Column(JSON, nullable=True)
    recommended_interventions = Column(JSON, nullable=True)
    indicators_json = Column(JSON, nullable=True)
    scores_json = Column(JSON, nullable=True)

    # Governance, Safety Overrides & Timers
    requires_human_review = Column(Boolean, default=False)
    human_review_status = Column(String(30), default="PENDING")  # PENDING, ACKNOWLEDGED, REVIEWED
    processing_duration = Column(Float, default=0.0)
    safety_override = Column(Boolean, default=False)
    override_reason = Column(String(255), nullable=True)

    started_at = Column(DateTime, default=datetime.datetime.utcnow)
    completed_at = Column(DateTime, default=datetime.datetime.utcnow)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    case = relationship("Case", back_populates="assessments")
    responses = relationship("AssessmentResponse", back_populates="session", cascade="all, delete-orphan")
    indicators = relationship("Indicator", back_populates="session", cascade="all, delete-orphan")
    voice_features = relationship("VoiceFeature", back_populates="session", uselist=False, cascade="all, delete-orphan")
    protective_factors = relationship("ProtectiveFactor", back_populates="session", cascade="all, delete-orphan")
    risk_score = relationship("RiskScore", back_populates="session", uselist=False, cascade="all, delete-orphan")


class AssessmentResponse(Base):
    __tablename__ = "assessment_responses"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("assessment_sessions.id"), nullable=False)
    question_id = Column(String(50), nullable=False)
    domain = Column(String(50), default="PSYCHOLOGICAL")  # PSYCHOLOGICAL, SAFETY, SOCIAL, FUNCTIONAL, CASE_STRESS
    question_text = Column(Text, nullable=False)
    response_text = Column(Text, nullable=True)
    response_audio_url = Column(String(255), nullable=True)
    skipped = Column(Boolean, default=False)
    preferred_not_to_answer = Column(Boolean, default=False)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)

    session = relationship("AssessmentSession", back_populates="responses")


class Indicator(Base):
    __tablename__ = "indicators"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("assessment_sessions.id"), nullable=False)
    domain = Column(String(50), default="PSYCHOLOGICAL")
    indicator_name = Column(String(80), nullable=False)  # fear, intimidation, sleep_disturbance, etc.
    value = Column(Float, default=1.0)
    confidence = Column(String(20), default="MODERATE")  # LOW, MODERATE, HIGH
    source_type = Column(String(30), default="VOICE")  # VOICE, TEXT, STRUCTURED_RESPONSE, CASE_CONTEXT
    quote = Column(Text, nullable=True)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)

    session = relationship("AssessmentSession", back_populates="indicators")


class VoiceFeature(Base):
    __tablename__ = "voice_features"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("assessment_sessions.id"), nullable=False)
    speech_rate_wpm = Column(Float, default=112.0)
    pause_ratio = Column(Float, default=0.28)
    response_latency_sec = Column(Float, default=2.1)
    pitch_variance = Column(Float, default=18.4)
    energy_variance = Column(Float, default=0.14)
    hesitation_count = Column(Integer, default=3)
    confidence = Column(String(20), default="MODERATE")
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)

    session = relationship("AssessmentSession", back_populates="voice_features")


class ProtectiveFactor(Base):
    __tablename__ = "protective_factors"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("assessment_sessions.id"), nullable=False)
    factor_name = Column(String(100), nullable=False)
    description = Column(Text, nullable=True)
    confidence = Column(String(20), default="HIGH")
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)

    session = relationship("AssessmentSession", back_populates="protective_factors")


# ----------------------------------------------------
# 9. SVI Risk Score & Longitudinal History
# ----------------------------------------------------
class RiskScore(Base):
    __tablename__ = "risk_scores"

    id = Column(Integer, primary_key=True, index=True)
    score_id = Column(String(64), unique=True, index=True, nullable=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False)
    session_id = Column(Integer, ForeignKey("assessment_sessions.id"), nullable=False)
    overall_score = Column(Float, nullable=False)  # 0.0 to 100.0 SVI
    svi_score = Column(Float, nullable=True)
    risk_category = Column(String(20), nullable=False)  # LOW, MODERATE, HIGH, CRITICAL
    risk_level = Column(String(20), nullable=True)
    direction = Column(String(20), default="STABLE")  # STABLE, RISING, ESCALATING, IMPROVING
    confidence = Column(String(20), default="MODERATE")  # LOW, MODERATE, HIGH
    completeness_pct = Column(Float, default=85.0)
    factors_json = Column(JSON, nullable=True)
    
    # Sub-scores (0-100)
    psychological_subscore = Column(Float, default=40.0)
    safety_subscore = Column(Float, default=30.0)
    social_subscore = Column(Float, default=35.0)
    functional_subscore = Column(Float, default=30.0)
    contextual_subscore = Column(Float, default=20.0)
    protective_subscore = Column(Float, default=45.0)
    
    calculated_at = Column(DateTime, default=datetime.datetime.utcnow)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    case = relationship("Case", back_populates="risk_scores")
    session = relationship("AssessmentSession", back_populates="risk_score")
    explanation = relationship("RiskExplanation", back_populates="risk_score", uselist=False, cascade="all, delete-orphan")
    alerts = relationship("Alert", back_populates="risk_score")


class RiskHistory(Base):
    __tablename__ = "risk_histories"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False)
    date = Column(String(20), nullable=False)
    score = Column(Float, nullable=False)
    risk_level = Column(String(20), default="MODERATE")
    change = Column(Float, default=0.0)
    trend = Column(String(20), default="STABLE")  # IMPROVING, STABLE, WORSENING, VOLATILE
    notes = Column(String(255), nullable=True)
    recorded_at = Column(DateTime, default=datetime.datetime.utcnow)

    case = relationship("Case", back_populates="risk_histories")


class RiskExplanation(Base):
    __tablename__ = "risk_explanations"

    id = Column(Integer, primary_key=True, index=True)
    risk_score_id = Column(Integer, ForeignKey("risk_scores.id"), nullable=False)
    what_changed_json = Column(JSON, nullable=True)
    why_now_json = Column(JSON, nullable=True)
    what_was_heard_json = Column(JSON, nullable=True)
    what_is_unknown_json = Column(JSON, nullable=True)
    provenance_graph_json = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    risk_score = relationship("RiskScore", back_populates="explanation")


# ----------------------------------------------------
# 10. Multi-Agency Interventions
# ----------------------------------------------------
class Intervention(Base):
    __tablename__ = "interventions"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False)
    alert_id = Column(Integer, ForeignKey("alerts.id"), nullable=True)
    support_type = Column(String(50), default="COUNSELLING")  # COUNSELLING, LEGAL_AID, MEDICAL_SUPPORT, POLICE_ASSISTANCE, PROTECTION_ASSESSMENT, RELOCATION_SUPPORT, FINANCIAL_ASSISTANCE, REHABILITATION
    status = Column(String(30), default="PENDING")  # PENDING, ASSIGNED, IN_PROGRESS, COMPLETED, ESCALATED, CANCELLED, RESOLVED, FOLLOW_UP_DUE
    priority = Column(String(20), default="HIGH")
    assigned_to = Column(String(100), nullable=True)
    assigned_at = Column(DateTime, nullable=True)
    due_date = Column(DateTime, nullable=True)
    sla_target_hours = Column(Integer, default=24)
    reason = Column(Text, nullable=True)
    acknowledged_at = Column(DateTime, nullable=True)
    resolved_at = Column(DateTime, nullable=True)
    resolution_notes = Column(Text, nullable=True)
    next_review_date = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    case = relationship("Case", back_populates="interventions")
    alert = relationship("Alert", back_populates="interventions")
    updates = relationship("InterventionUpdate", back_populates="intervention", cascade="all, delete-orphan")


class InterventionUpdate(Base):
    __tablename__ = "intervention_updates"

    id = Column(Integer, primary_key=True, index=True)
    intervention_id = Column(Integer, ForeignKey("interventions.id"), nullable=False)
    author = Column(String(100), default="Authorized Officer")
    note = Column(Text, nullable=False)
    status_change = Column(String(30), nullable=True)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)

    intervention = relationship("Intervention", back_populates="updates")


# ----------------------------------------------------
# 11. Alerts Center
# ----------------------------------------------------
class Alert(Base):
    __tablename__ = "alerts"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False)
    risk_score_id = Column(Integer, ForeignKey("risk_scores.id"), nullable=True)
    type = Column(String(40), default="CRITICAL_RISK")  # CRITICAL_RISK, RISK_ESCALATION, MISSED_CHECK_IN, INTERVENTION_OVERDUE, PROTECTION_CONCERN, COUNSELLING_REQUIRED
    severity = Column(String(20), default="RED")  # GREEN, YELLOW, ORANGE, RED
    priority = Column(String(20), default="RED")
    title = Column(String(150), nullable=False)
    description = Column(Text, nullable=False)
    reason = Column(Text, nullable=True)
    status = Column(String(20), default="ACTIVE")  # ACTIVE, ACKNOWLEDGED, RESOLVED
    is_escalating = Column(Boolean, default=False)
    is_acknowledged = Column(Boolean, default=False)
    acknowledged_by = Column(String(100), nullable=True)
    acknowledged_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    case = relationship("Case", back_populates="alerts")
    risk_score = relationship("RiskScore", back_populates="alerts")
    interventions = relationship("Intervention", back_populates="alert")


# ----------------------------------------------------
# 12. In-App Notifications
# ----------------------------------------------------
class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=True)
    title = Column(String(120), nullable=False)
    message = Column(Text, nullable=False)
    type = Column(String(30), default="ALERT")  # ALERT, INTERVENTION, SYSTEM, REMINDER
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    user = relationship("User", back_populates="notifications")


# ----------------------------------------------------
# 13. Case Timeline Events
# ----------------------------------------------------
class CaseEvent(Base):
    __tablename__ = "case_events"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False)
    event_type = Column(String(50), nullable=False)
    # CASE_CREATED, CONSENT_GRANTED, INITIAL_ASSESSMENT, RISK_UPDATED, COUNSELLOR_ASSIGNED, INTERVENTION_CREATED, INTERVENTION_COMPLETED, FOLLOWUP_COMPLETED, ALERT_CREATED, CASE_STATUS_CHANGED
    title = Column(String(120), nullable=False)
    description = Column(Text, nullable=True)
    actor = Column(String(100), default="System")
    occurred_at = Column(DateTime, default=datetime.datetime.utcnow)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    case = relationship("Case", back_populates="events")


# ----------------------------------------------------
# 14. Counsellor Assignment Mapping
# ----------------------------------------------------
class CounsellorAssignment(Base):
    __tablename__ = "counsellor_assignments"

    id = Column(Integer, primary_key=True, index=True)
    counsellor_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False)
    assigned_at = Column(DateTime, default=datetime.datetime.utcnow)
    is_active = Column(Boolean, default=True)

    counsellor = relationship("User", back_populates="assignments")


# ----------------------------------------------------
# 15. Tamper-Evident Audit Log
# ----------------------------------------------------
class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=True)
    actor_name = Column(String(100), default="System")
    actor_role = Column(String(30), default="SYSTEM")
    username = Column(String(50), default="system")
    user_role = Column(String(30), default="SYSTEM")
    action = Column(String(60), nullable=False)  # LOGIN, VIEW_CASE, CALCULATE_RISK, TRIGGER_ALERT, ASSIGN_INTERVENTION, EXPORT_REPORT, CONSENT_CHANGED
    resource = Column(String(100), nullable=True)
    resource_type = Column(String(50), nullable=True)
    resource_id = Column(String(50), nullable=True)
    details = Column(Text, nullable=True)
    metadata_json = Column(JSON, nullable=True)
    ip_address = Column(String(45), default="127.0.0.1")
    status = Column(String(20), default="SUCCESS")  # SUCCESS, FLAGGED, BLOCKED
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)


# ----------------------------------------------------
# 16. Legacy / Compatibility Models
# ----------------------------------------------------
class MockNHAACase(Base):
    __tablename__ = "mock_nhaa_cases"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False)
    nhaa_ticket_id = Column(String(64), unique=True, nullable=False)
    caller_category = Column(String(50), default="Complainant/Victim")
    registration_date = Column(DateTime, default=datetime.datetime.utcnow)
    grievance_summary = Column(Text, nullable=False)
    status = Column(String(30), default="ACTIVE")
    last_synced_at = Column(DateTime, default=datetime.datetime.utcnow)


# ----------------------------------------------------
# 17. Part 4: SVI Multimodal Engine Models
# ----------------------------------------------------
class SVIAssessment(Base):
    __tablename__ = "svi_assessments"

    id = Column(Integer, primary_key=True, index=True)
    assessment_id = Column(String(64), unique=True, index=True, nullable=False)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False)
    session_id = Column(Integer, ForeignKey("assessment_sessions.id"), nullable=True)

    # Core scores
    svi_score = Column(Float, nullable=False)  # 0.0 to 100.0
    risk_category = Column(String(20), nullable=False)  # LOW, MODERATE, HIGH, CRITICAL
    confidence = Column(Float, default=0.85)  # 0.0 to 1.0
    direction = Column(String(20), default="STABLE")  # STABLE, IMPROVING, WORSENING, ESCALATING, VOLATILE

    # Safety overrides & flags
    hard_override_triggered = Column(Boolean, default=False)
    hard_override_reason = Column(String(255), nullable=True)
    contradictions_detected = Column(Boolean, default=False)
    contradiction_notes = Column(Text, nullable=True)

    # Versioning
    model_version = Column(String(50), default="SVI_RULE_V1")
    rule_version = Column(String(50), default="RULE_V1.2")
    prompt_version = Column(String(50), default="PROMPT_V1")

    # Human Review
    human_review_required = Column(Boolean, default=False)
    human_review_status = Column(String(30), default="PENDING")  # PENDING, ACCEPTED, ADJUSTED, FLAGGED

    # Explanations & context
    explanation_text = Column(Text, nullable=True)
    calculated_at = Column(DateTime, default=datetime.datetime.utcnow)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    # Relationships
    case = relationship("Case", back_populates="svi_assessments")
    dimensions = relationship("SVIDimensionScore", back_populates="assessment", cascade="all, delete-orphan")
    evidences = relationship("SVIEvidence", back_populates="assessment", cascade="all, delete-orphan")
    recommendations = relationship("Recommendation", back_populates="assessment", cascade="all, delete-orphan")
    human_reviews = relationship("HumanReview", back_populates="assessment", cascade="all, delete-orphan")


class SVIDimensionScore(Base):
    __tablename__ = "svi_dimension_scores"

    id = Column(Integer, primary_key=True, index=True)
    svi_assessment_id = Column(Integer, ForeignKey("svi_assessments.id"), nullable=False)
    dimension_name = Column(String(50), nullable=False)  # IMMEDIATE_SAFETY, CRISIS_INDICATORS, etc.
    score = Column(Float, nullable=False)  # 0.0 to 100.0
    weight = Column(Float, nullable=False)
    confidence = Column(Float, default=0.85)
    evidence_count = Column(Integer, default=0)
    source = Column(String(50), default="MULTIMODAL")
    notes = Column(String(255), nullable=True)

    assessment = relationship("SVIAssessment", back_populates="dimensions")


class SVIEvidence(Base):
    __tablename__ = "svi_evidences"

    id = Column(Integer, primary_key=True, index=True)
    svi_assessment_id = Column(Integer, ForeignKey("svi_assessments.id"), nullable=False)
    factor_name = Column(String(100), nullable=False)
    dimension_name = Column(String(50), nullable=False)
    score_contribution = Column(Float, default=0.0)
    confidence = Column(Float, default=0.85)
    evidence_text = Column(Text, nullable=False)
    source = Column(String(50), default="CONVERSATION")  # QUESTIONNAIRE, CONVERSATION, VOICE_PROSODY, CASE_STAGE
    quote = Column(Text, nullable=True)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)

    assessment = relationship("SVIAssessment", back_populates="evidences")


class BaselineProfile(Base):
    __tablename__ = "baseline_profiles"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.id"), unique=True, nullable=False)
    baseline_speech_rate_wpm = Column(Float, default=110.0)
    baseline_pause_ratio = Column(Float, default=0.28)
    baseline_pitch_variance = Column(Float, default=18.0)
    baseline_energy = Column(Float, default=0.50)
    baseline_svi_score = Column(Float, default=35.0)
    interaction_count = Column(Integer, default=1)
    last_interaction_date = Column(DateTime, default=datetime.datetime.utcnow)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    case = relationship("Case", back_populates="baseline_profile")


class HumanReview(Base):
    __tablename__ = "human_reviews"

    id = Column(Integer, primary_key=True, index=True)
    svi_assessment_id = Column(Integer, ForeignKey("svi_assessments.id"), nullable=False)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False)
    reviewer_name = Column(String(100), nullable=False)
    reviewer_role = Column(String(50), default="COUNSELLOR")  # COUNSELLOR, PROTECTION_OFFICER, DISTRICT_OFFICER
    action = Column(String(30), default="ACCEPT")  # ACCEPT, ADJUST_PRIORITY, FLAG_REVIEW
    original_risk_level = Column(String(20), nullable=False)
    adjusted_risk_level = Column(String(20), nullable=True)
    original_svi_score = Column(Float, nullable=False)
    adjusted_svi_score = Column(Float, nullable=True)
    professional_notes = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    assessment = relationship("SVIAssessment", back_populates="human_reviews")
    case = relationship("Case", back_populates="human_reviews")


class Recommendation(Base):
    __tablename__ = "recommendations"

    id = Column(Integer, primary_key=True, index=True)
    svi_assessment_id = Column(Integer, ForeignKey("svi_assessments.id"), nullable=False)
    recommendation_type = Column(String(50), nullable=False)  # COUNSELLING, LEGAL_AID, PROTECTION_ASSESSMENT, etc.
    priority = Column(String(20), default="HIGH")  # LOW, MODERATE, HIGH, CRITICAL
    rationale = Column(Text, nullable=False)
    confidence = Column(Float, default=0.90)
    status = Column(String(30), default="RECOMMENDED")  # RECOMMENDED, DISPATCHED, ACKNOWLEDGED, COMPLETED
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    assessment = relationship("SVIAssessment", back_populates="recommendations")


# ----------------------------------------------------
# 20. Part 5: Dynamic Mental Health Monitoring & EWS Models
# ----------------------------------------------------
class MonitoringProfile(Base):
    __tablename__ = "monitoring_profiles"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.id"), unique=True, nullable=False)
    baseline_svi = Column(Float, default=35.0)
    latest_svi = Column(Float, default=35.0)
    previous_svi = Column(Float, default=35.0)
    lowest_svi = Column(Float, default=35.0)
    highest_svi = Column(Float, default=35.0)
    average_svi = Column(Float, default=35.0)
    assessment_count = Column(Integer, default=1)
    last_assessment_at = Column(DateTime, default=datetime.datetime.utcnow)
    last_contact_at = Column(DateTime, default=datetime.datetime.utcnow)
    trend = Column(String(30), default="STABLE")  # IMPROVING, STABLE, WORSENING, VOLATILE, INSUFFICIENT_DATA
    trend_confidence = Column(Float, default=0.85)
    velocity = Column(String(20), default="LOW")  # LOW, MODERATE, HIGH, RAPID
    velocity_points_per_day = Column(Float, default=0.0)
    persistent_high_distress = Column(Boolean, default=False)
    early_warning_score = Column(Float, default=20.0)
    early_warning_category = Column(String(20), default="GREEN")  # GREEN, WATCH, ELEVATED, URGENT
    operational_priority = Column(String(20), default="P4_ROUTINE")  # P1_CRITICAL, P2_URGENT, P3_PRIORITY, P4_ROUTINE
    missed_checkins_count = Column(Integer, default=0)
    consecutive_missed_checkins = Column(Integer, default=0)
    next_scheduled_checkin = Column(DateTime, nullable=True)
    monitoring_consent_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    case = relationship("Case", back_populates="monitoring_profile")


class CheckIn(Base):
    __tablename__ = "checkins"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False)
    scheduled_date = Column(DateTime, default=datetime.datetime.utcnow)
    completed_date = Column(DateTime, nullable=True)
    channel = Column(String(20), default="WEB")  # WEB, VOICE, CHATBOT, IVRS
    status = Column(String(20), default="COMPLETED")  # SCHEDULED, COMPLETED, MISSED, RESCHEDULED
    responses_json = Column(JSON, nullable=True)
    svi_recorded = Column(Float, nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    case = relationship("Case", back_populates="checkins")


class DistressTrajectory(Base):
    __tablename__ = "distress_trajectories"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False)
    assessment_id = Column(String(60), nullable=True)
    svi_score = Column(Float, nullable=False)
    early_warning_score = Column(Float, default=20.0)
    risk_level = Column(String(20), nullable=False)
    early_warning_category = Column(String(20), default="GREEN")
    velocity = Column(String(20), default="LOW")
    recorded_at = Column(DateTime, default=datetime.datetime.utcnow)
    notes = Column(Text, nullable=True)
    dimension_snapshot = Column(JSON, nullable=True)

    case = relationship("Case", back_populates="trajectories")


class EarlyWarningAssessment(Base):
    __tablename__ = "early_warning_assessments"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False)
    early_warning_score = Column(Float, nullable=False)
    category = Column(String(20), nullable=False)  # GREEN, WATCH, ELEVATED, URGENT
    trend = Column(String(30), nullable=False)
    velocity = Column(String(20), default="LOW")
    confidence = Column(Float, default=0.85)
    drivers_json = Column(JSON, nullable=False)
    top_attention_items_json = Column(JSON, nullable=False)
    model_name = Column(String(60), default="RuleBasedEscalationModel")
    human_review_required = Column(Boolean, default=False)
    human_review_status = Column(String(20), default="PENDING")  # PENDING, ACKNOWLEDGED, REVIEWED
    calculated_at = Column(DateTime, default=datetime.datetime.utcnow)

    case = relationship("Case", back_populates="early_warnings")


class AlertEvent(Base):
    __tablename__ = "alert_events"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False)
    deduplication_key = Column(String(100), index=True, nullable=False)
    alert_type = Column(String(50), nullable=False)  # RAPID_ESCALATION, PERSISTENT_HIGH_DISTRESS, CRITICAL_SAFETY, MISSED_HIGH_RISK_CHECKIN, DIMENSION_ESCALATION, SUPPORT_DETERIORATION
    severity = Column(String(20), default="ORANGE")  # GREEN, YELLOW, ORANGE, RED
    priority = Column(String(20), default="P2_URGENT")
    title = Column(String(150), nullable=False)
    description = Column(Text, nullable=False)
    reason = Column(Text, nullable=True)
    is_acknowledged = Column(Boolean, default=False)
    acknowledged_by = Column(String(100), nullable=True)
    acknowledged_at = Column(DateTime, nullable=True)
    is_resolved = Column(Boolean, default=False)
    resolved_by = Column(String(100), nullable=True)
    resolved_at = Column(DateTime, nullable=True)
    resolution_notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    case = relationship("Case", back_populates="alert_events")


# ----------------------------------------------------
# 21. Part 6: Command Center & Operations Models
# ----------------------------------------------------
class CaseHandoff(Base):
    __tablename__ = "case_handoffs"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False)
    from_user_id = Column(Integer, nullable=True)
    to_user_id = Column(Integer, nullable=True)
    from_department = Column(String(50), default="COUNSELLING")
    to_department = Column(String(50), nullable=False)  # LEGAL_AID, PROTECTION, MEDICAL, REHABILITATION, STATE_DESK
    reason = Column(Text, nullable=False)
    priority = Column(String(20), default="P2_URGENT")
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)

    case = relationship("Case", back_populates="handoffs")


class FollowUpRecord(Base):
    __tablename__ = "follow_up_records"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False)
    scheduled_at = Column(DateTime, default=datetime.datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)
    channel = Column(String(20), default="PHONE")  # CHATBOT, VOICE, IVRS, SMS, MOBILE_APP, WEB, PHONE
    purpose = Column(String(50), default="ROUTINE_MONITORING")  # ROUTINE_MONITORING, SAFETY_CHECK, INTERVENTION_FOLLOWUP, LEGAL_AID_CHECK
    assigned_to = Column(String(100), nullable=True)
    status = Column(String(20), default="SCHEDULED")  # SCHEDULED, COMPLETED, NOT_REACHED, RESCHEDULED, DECLINED, CANCELLED
    outcome = Column(String(30), nullable=True)  # COMPLETED, NOT_REACHED, RESCHEDULED, DECLINED, REFERRED, ESCALATED
    reassessment_svi = Column(Float, nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    case = relationship("Case", back_populates="followups")


class InterventionOutcome(Base):
    __tablename__ = "intervention_outcomes"

    id = Column(Integer, primary_key=True, index=True)
    intervention_id = Column(Integer, ForeignKey("interventions.id"), nullable=False)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False)
    pre_svi = Column(Float, nullable=False)
    post_svi = Column(Float, nullable=False)
    svi_delta = Column(Float, nullable=False)
    pre_ews = Column(Float, default=50.0)
    post_ews = Column(Float, default=50.0)
    outcome_classification = Column(String(30), default="IMPROVED")  # IMPROVED, STABLE, WORSENED, NO_FOLLOWUP_DATA, REFERRED, ONGOING
    caseworker_notes = Column(Text, nullable=True)
    recorded_at = Column(DateTime, default=datetime.datetime.utcnow)


class CaseClosure(Base):
    __tablename__ = "case_closures"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False)
    closure_reason = Column(String(50), nullable=False)  # RESOLVED, REFERRED, TRANSFERRED, WITHDRAWN, NO_FURTHER_CONTACT, ADMINISTRATIVE_CLOSURE
    final_status = Column(String(20), default="CLOSED")
    final_svi = Column(Float, nullable=False)
    final_trend = Column(String(30), default="STABLE")
    interventions_completed = Column(Integer, default=1)
    reviewer_name = Column(String(100), nullable=False)
    reviewer_role = Column(String(50), default="DISTRICT_OFFICER")
    closure_notes = Column(Text, nullable=False)
    closed_at = Column(DateTime, default=datetime.datetime.utcnow)

    case = relationship("Case", back_populates="closures")


class CaseNote(Base):
    __tablename__ = "case_notes"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False)
    author_name = Column(String(100), nullable=False)
    author_role = Column(String(50), default="COUNSELLOR")
    note_type = Column(String(30), default="OBSERVATION")  # OBSERVATION, ACTION, FOLLOW_UP, REFERRAL, OTHER
    content = Column(Text, nullable=False)
    is_sensitive = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    case = relationship("Case", back_populates="case_notes")


class WorkloadSnapshot(Base):
    __tablename__ = "workload_snapshots"

    id = Column(Integer, primary_key=True, index=True)
    district = Column(String(100), nullable=False)
    department = Column(String(50), default="COUNSELLING")
    active_cases = Column(Integer, default=0)
    capacity_limit = Column(Integer, default=50)
    utilization_pct = Column(Float, default=0.0)
    is_resource_pressure = Column(Boolean, default=False)
    recorded_at = Column(DateTime, default=datetime.datetime.utcnow)


# ----------------------------------------------------
# 16. Omnichannel & Multimodal Interaction Models (Part 7)
# ----------------------------------------------------
class InteractionSession(Base):
    __tablename__ = "interaction_sessions"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(String(64), unique=True, index=True, nullable=False)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False)
    channel = Column(String(30), nullable=False)  # WEB, MOBILE, CHATBOT, VOICE, IVRS, SMS
    language = Column(String(20), default="hi")
    started_at = Column(DateTime, default=datetime.datetime.utcnow)
    ended_at = Column(DateTime, nullable=True)
    status = Column(String(30), default="ACTIVE")  # ACTIVE, COMPLETED, INTERRUPTED, ABORTED_SAFETY
    consent_status = Column(String(20), default="GRANTED")

    case = relationship("Case", back_populates="interaction_sessions")
    interactions = relationship("ChannelInteraction", back_populates="session", cascade="all, delete-orphan")


class ChannelInteraction(Base):
    __tablename__ = "channel_interactions"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(String(64), ForeignKey("interaction_sessions.session_id"), nullable=False)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False)
    channel = Column(String(30), nullable=False)  # WEB, MOBILE, CHATBOT, VOICE, IVRS, SMS
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)
    language = Column(String(20), default="hi")
    consent_status = Column(String(20), default="GRANTED")
    interaction_type = Column(String(30), default="MESSAGE")  # MESSAGE, SPEECH, DTMF, SYSTEM_PROMPT, HANDOFF
    user_input_text = Column(Text, nullable=True)
    audio_url = Column(String(255), nullable=True)
    confidence_score = Column(Float, default=1.0)
    system_response_text = Column(Text, nullable=True)
    detected_risk_indicators = Column(JSON, nullable=True)

    session = relationship("InteractionSession", back_populates="interactions")
    case = relationship("Case", back_populates="channel_interactions")


class ConsentRecord(Base):
    __tablename__ = "consent_records"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False)
    purpose = Column(String(60), nullable=False)  # DATA_COLLECTION, AI_ASSESSMENT, VOICE_PROCESSING, IVRS_TELEPHONY, HUMAN_HANDOFF
    channel = Column(String(30), default="WEB")  # WEB, MOBILE, CHATBOT, VOICE, IVRS, SMS
    consent_type = Column(String(30), default="EXPLICIT")  # EXPLICIT, AUDIO_CONFIRMED, OTP_VERIFIED
    granted = Column(Boolean, default=True)
    status = Column(String(20), default="GRANT")  # GRANT, REVOKE, EXPIRED
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)
    revoked_at = Column(DateTime, nullable=True)
    expires_at = Column(DateTime, nullable=True)

    case = relationship("Case", back_populates="consent_records")


class PendingConversationState(Base):
    __tablename__ = "pending_conversation_states"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.id"), unique=True, nullable=False)
    assessment_stage = Column(String(50), default="SAFETY")  # GREETING, CONSENT, BASIC_CONTEXT, SAFETY, HPI, DISTRESS_ASSESSMENT, SUPPORT_NEEDS, SUMMARY
    completed_sections = Column(JSON, default=list)  # ["safety", "threat"]
    pending_sections = Column(JSON, default=list)  # ["support", "functional"]
    collected_data = Column(JSON, default=dict)
    last_channel = Column(String(30), default="WEB")
    last_question_id = Column(String(50), nullable=True)
    completion_percentage = Column(Float, default=0.0)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    case = relationship("Case", back_populates="pending_state")


class HumanHandoffRequest(Base):
    __tablename__ = "human_handoff_requests"

    id = Column(Integer, primary_key=True, index=True)
    handoff_id = Column(String(64), unique=True, index=True, nullable=False)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False)
    session_id = Column(String(64), nullable=True)
    reason = Column(String(80), nullable=False)  # HIGH_RISK, USER_REQUEST, REPEATED_DISTRESS, SAFETY_CONCERN, ASR_FAILURE
    priority = Column(String(20), default="HIGH")  # LOW, MODERATE, HIGH, CRITICAL
    channel = Column(String(30), default="CHATBOT")  # CHATBOT, VOICE, IVRS, WEB, MOBILE
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    status = Column(String(30), default="PENDING")  # PENDING, ASSIGNED, IN_PROGRESS, COMPLETED, CANCELLED
    assigned_to = Column(String(100), nullable=True)
    resolved_at = Column(DateTime, nullable=True)

    case = relationship("Case", back_populates="handoff_requests")


class AccessibilityPreference(Base):
    __tablename__ = "accessibility_preferences"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.id"), unique=True, nullable=False)
    font_size = Column(String(20), default="normal")  # normal, large, extra-large
    high_contrast = Column(Boolean, default=False)
    voice_guidance = Column(Boolean, default=False)
    captions = Column(Boolean, default=True)
    simplified_mode = Column(Boolean, default=False)
    reduced_motion = Column(Boolean, default=False)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    case = relationship("Case", back_populates="accessibility_pref")


class LanguagePreference(Base):
    __tablename__ = "language_preferences"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.id"), unique=True, nullable=False)
    preferred_language = Column(String(20), default="hi")
    allow_code_switching = Column(Boolean, default=True)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    case = relationship("Case", back_populates="language_pref")


class ProviderHealth(Base):
    __tablename__ = "provider_health"

    id = Column(Integer, primary_key=True, index=True)
    provider_type = Column(String(30), nullable=False)  # ASR, TTS, LLM, TELEPHONY, OTP
    provider_name = Column(String(100), nullable=False)
    status = Column(String(30), default="AVAILABLE")  # AVAILABLE, DEGRADED, UNAVAILABLE
    latency_ms = Column(Float, default=120.0)
    error_rate = Column(Float, default=0.0)
    last_checked = Column(DateTime, default=datetime.datetime.utcnow)



