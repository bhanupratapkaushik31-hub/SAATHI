import datetime
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field, ConfigDict

# ====================================================
# 1. Authentication & User Schemas
# ====================================================
class UserRegister(BaseModel):
    username: str
    password: str
    email: Optional[str] = None
    phone: Optional[str] = None
    role: str = "COUNSELLOR"  # VICTIM, COUNSELLOR, DISTRICT_OFFICER, STATE_OFFICER, NATIONAL_ADMIN
    full_name: str
    district: Optional[str] = "Varanasi"
    state: Optional[str] = "Uttar Pradesh"

class UserLogin(BaseModel):
    username: str
    password: str

class Token(BaseModel):
    access_token: str
    refresh_token: Optional[str] = None
    token_type: str = "bearer"
    role: str
    full_name: str
    district: Optional[str] = None
    state: Optional[str] = None

class RefreshTokenRequest(BaseModel):
    refresh_token: str

class UserOut(BaseModel):
    id: int
    username: str
    email: Optional[str] = None
    phone: Optional[str] = None
    role: str
    full_name: str
    district: Optional[str] = None
    state: Optional[str] = None
    is_active: bool
    created_at: Optional[datetime.datetime] = None

    model_config = ConfigDict(from_attributes=True)

# ====================================================
# 2. Consent Schemas
# ====================================================
class ConsentCreate(BaseModel):
    victim_id: Optional[int] = None
    case_id: Optional[int] = None
    purpose: str = "AI_ASSESSMENT"  # DATA_COLLECTION, AI_ASSESSMENT, VOICE_PROCESSING, DATA_SHARING, FOLLOW_UP_MONITORING
    consent_version: str = "v2.0-statutory"
    channel: str = "WEB"  # WEB, VOICE, IVRS, CHATBOT
    language: str = "hi"
    granted: bool = True

class ConsentOut(BaseModel):
    id: int
    consent_id: Optional[str] = None
    victim_id: Optional[int] = None
    purpose: str = "AI_ASSESSMENT"
    granted: bool = True
    status: str = "GRANTED"
    consent_version: str = "v2.0-statutory"
    timestamp: datetime.datetime = Field(default_factory=datetime.datetime.utcnow)
    granted_at: Optional[datetime.datetime] = None
    withdrawn_at: Optional[datetime.datetime] = None

    model_config = ConfigDict(from_attributes=True)

# ====================================================
# 3. Case Schemas
# ====================================================
class CaseCreate(BaseModel):
    victim_id: Optional[int] = None
    anonymized_name: Optional[str] = "Anonymous Complainant"
    district: str = "Varanasi"
    state: str = "Uttar Pradesh"
    source_channel: str = "HELPLINE_14566"  # HELPLINE_14566, WEB, CHATBOT, MOBILE, IVRS, OTHER
    case_category: str = "Atrocity & Intimidation"
    incident_type: Optional[str] = "Atrocity & Intimidation"
    fir_number: Optional[str] = None
    police_station: Optional[str] = None
    preferred_language: str = "hi"

class CaseUpdate(BaseModel):
    status: Optional[str] = None
    case_stage: Optional[str] = None
    priority: Optional[str] = None
    assigned_counsellor: Optional[str] = None

class CaseSummaryOut(BaseModel):
    id: int
    case_number: str
    anonymized_name: str
    district: str
    state: str
    incident_type: str
    case_stage: str
    status: str
    priority: str
    source_channel: str
    latest_score: Optional[float] = None
    latest_risk: Optional[str] = None
    direction: Optional[str] = None
    next_follow_up: Optional[str] = None
    created_at: datetime.datetime

    model_config = ConfigDict(from_attributes=True)

CaseSummary = CaseSummaryOut

class CaseDetailOut(BaseModel):
    id: int
    case_number: str
    nhaa_reference_id: str
    victim_id: int
    anonymized_name: str
    phone_hash: Optional[str] = None
    district: str
    state: str
    incident_type: str
    case_stage: str
    status: str
    priority: str
    source_channel: str
    police_station: str
    fir_number: str
    assigned_counsellor: Optional[str] = None
    latest_score: Optional[float] = None
    latest_risk: Optional[str] = None
    direction: Optional[str] = None
    completeness_pct: float = 85.0
    active_interventions: List[Any] = []
    protective_factors: List[str] = []
    created_at: datetime.datetime

    model_config = ConfigDict(from_attributes=True)

# ====================================================
# 4. Chat, Safety & AI Intelligence Schemas (Part 3)
# ====================================================
class ChatMessageInput(BaseModel):
    case_id: int
    message: str
    language: str = "hi"
    channel: str = "CHATBOT"
    stage: Optional[str] = None

class ChatMessageOutput(BaseModel):
    message_id: str
    response: str
    language: str
    stage: str = "PRESENTING_CONCERN"
    intent: str = "SUPPORT_SEEKING"
    risk_flags: List[str] = []
    requires_human_review: bool = False
    response_source: str = "RULE_ENGINE"  # MOCK, LLM, RULE_ENGINE, SAFETY_GATEWAY, FALLBACK
    response_mode: str = "NORMAL"         # NORMAL, SUPPORTIVE, SAFETY_ALERT, HUMAN_HANDOFF, EMERGENCY
    follow_up_question: Optional[str] = None
    support_options: List[str] = []
    confidence: float = 0.95
    timestamp: datetime.datetime

class ChatHistoryMessage(BaseModel):
    id: int
    sender: str
    message_text: str
    language: str
    stage: Optional[str] = None
    risk_flags: Optional[List[str]] = None
    requires_human_review: bool = False
    timestamp: datetime.datetime

    model_config = ConfigDict(from_attributes=True)

class SafetyClassificationResult(BaseModel):
    indicators: List[str] = []
    severity: str = "LOW"  # LOW, MODERATE, HIGH, CRITICAL
    confidence: float = 0.95
    requires_human_review: bool = False
    action_required: str = "ROUTINE_MONITORING"
    trigger_reason: Optional[str] = None
    emergency_pathway: Optional[Dict[str, Any]] = None
    disclaimer: str = (
        "Statutory notice: SAATHI safety classification identifies potential situational risk indicators. "
        "It does not perform autonomous psychiatric or clinical diagnosis."
    )

class AIConversationResult(BaseModel):
    response: str
    language: str
    stage: str
    intent: str = "SUPPORT_SEEKING"
    indicators: List[str] = []
    follow_up_question: Optional[str] = None
    risk_signals: List[str] = []
    requires_human_review: bool = False
    support_options: List[str] = []
    confidence: float = 0.90
    response_mode: str = "NORMAL"

class SpeechFeatures(BaseModel):
    speech_rate_wpm: float = 110.0
    pause_duration_sec: float = 1.2
    pause_ratio: float = 0.25
    energy: float = 0.15
    pitch_statistics: Dict[str, float] = Field(default_factory=lambda: {"mean_hz": 185.0, "variance": 14.5})
    voice_activity_ratio: float = 0.75
    silence_ratio: float = 0.25
    hesitation_count: int = 0
    confidence: str = "MODERATE"
    disclaimer: str = (
        "Voice features provide non-diagnostic behavioral observations. "
        "They do not constitute psychiatric or medical diagnoses."
    )

class MultimodalAssessmentInput(BaseModel):
    case_id: int
    text_features: Dict[str, Any] = Field(default_factory=dict)
    speech_features: Optional[SpeechFeatures] = None
    conversation_features: Dict[str, Any] = Field(default_factory=dict)
    questionnaire_features: Dict[str, Any] = Field(default_factory=dict)
    safety_indicators: List[Dict[str, Any]] = Field(default_factory=list)

class HumanHandoffRequest(BaseModel):
    reason: str  # HIGH_RISK, CRITICAL_RISK, USER_REQUEST, REPEATED_DISTRESS, SAFETY_CONCERN, AI_UNCERTAINTY
    notes: Optional[str] = None
    urgency: str = "HIGH"

class HumanHandoffResponse(BaseModel):
    status: str
    message: str
    case_id: int
    handoff_id: str
    assigned_queue: str
    timestamp: datetime.datetime

class ConversationSummaryOutput(BaseModel):
    case_id: int
    presenting_concern: str
    safety_concern: str
    reported_distress_indicators: List[str]
    threat_indicators: List[str]
    support_requested: List[str]
    language: str
    interaction_channel: str
    human_review_required: bool
    total_turns: int
    disclaimer: str = (
        "Statutory notice: This summary synthesizes victim-disclosed concerns for human caseworker review. "
        "It does not represent a psychiatric or forensic evaluation."
    )

class AIStatusOutput(BaseModel):
    status: str
    ai_provider: str
    stt_provider: str
    tts_provider: str
    language_provider: str
    mock_mode: bool
    external_enabled: bool
    supported_languages: List[str]
    timestamp: datetime.datetime

class AudioValidationResult(BaseModel):
    is_valid: bool
    mime_type: str
    file_size_bytes: int
    duration_seconds: Optional[float] = None
    error_message: Optional[str] = None

# ====================================================
# 5. Voice Processing Schemas
# ====================================================
class VoiceUploadResponse(BaseModel):
    session_id: str
    case_id: int
    status: str  # UPLOADED, PROCESSING, TRANSCRIBED, FAILED
    file_path: Optional[str] = None
    duration_seconds: float = 0.0
    transcription: Optional[str] = None
    language: str = "hi"
    detected_indicators: List[str] = []
    speech_features: Optional[SpeechFeatures] = None
    emotion_analysis: Optional[Dict[str, Any]] = None
    ai_response: Optional[str] = None
    requires_human_review: bool = False
    provider: Optional[str] = None
    message: str = "Audio uploaded and processed successfully."

class VoiceSessionDetail(BaseModel):
    session_id: str
    case_id: int
    status: str
    transcription: Optional[str] = None
    language: str
    processing_metadata: Optional[Dict[str, Any]] = None
    response_text: Optional[str] = None
    created_at: datetime.datetime

    model_config = ConfigDict(from_attributes=True)

# ====================================================
# 6. Language Detection Schemas
# ====================================================
class LanguageDetectInput(BaseModel):
    text: str

class LanguageDetectOutput(BaseModel):
    language_code: str
    language_name: str
    confidence: float
    is_indic: bool = True
    is_code_switched: bool = False

# ====================================================
# 7. Assessment Question & Session Schemas
# ====================================================
class QuestionItem(BaseModel):
    id: str
    domain: str  # PSYCHOLOGICAL, SAFETY, SOCIAL, FUNCTIONAL, CASE_STRESS
    text_en: str
    text_hi: str
    audio_cue: Optional[str] = None
    skippable: bool = True
    suggested_options: Optional[List[Dict[str, str]]] = None

class StartSessionRequest(BaseModel):
    case_id: int
    channel: str = "VOICE"  # VOICE, WEB, IVRS
    language: str = "hi"

class SubmitAnswerRequest(BaseModel):
    question_id: str
    domain: str
    question_text: str
    response_text: Optional[str] = None
    response_audio_url: Optional[str] = None
    skipped: bool = False
    preferred_not_to_answer: bool = False

class AssessmentInput(BaseModel):
    case_id: int
    conversation_id: Optional[int] = None
    answers: List[Dict[str, Any]] = []
    language: str = "hi"
    source: str = "STRUCTURED_INTAKE"

class AssessmentOutput(BaseModel):
    assessment_id: str
    case_id: int
    indicators: List[Dict[str, Any]] = []
    scores: Dict[str, float] = {}
    svi_score: float
    risk_category: str
    requires_human_review: bool = False
    created_at: datetime.datetime

# ====================================================
# 8. SVI Risk & Explainability Schemas
# ====================================================
class SubscoresOut(BaseModel):
    psychological: float
    safety: float
    social: float
    functional: float
    contextual: float
    protective: float

class RiskScoreOut(BaseModel):
    score_id: Optional[str] = None
    case_id: Optional[int] = None
    overall_score: Optional[float] = None
    svi_score: Optional[float] = None
    risk_category: Optional[str] = None
    risk_level: Optional[str] = None
    confidence: str = "HIGH"
    direction: str = "STABLE"
    completeness_pct: Optional[float] = 85.0
    subscores: Optional[SubscoresOut] = None
    factors: List[Dict[str, Any]] = []
    human_review_required: bool = False
    calculated_at: Optional[datetime.datetime] = None

class ExplainabilityResponse(BaseModel):
    case_number: str
    current_score: float
    baseline_score: float
    score_delta: float
    risk_category: str
    direction: str
    what_changed: List[Dict[str, Any]] = []
    why_now: List[Dict[str, Any]] = []
    what_was_heard: List[Dict[str, Any]] = []
    what_is_unknown: List[Dict[str, Any]] = []
    provenance_graph: List[Dict[str, Any]] = []

# ====================================================
# 9. Intervention Schemas
# ====================================================
class InterventionCreate(BaseModel):
    case_id: int
    support_type: str = "COUNSELLING"
    priority: str = "HIGH"
    assigned_to: Optional[str] = None
    sla_target_hours: int = 24
    due_date: Optional[datetime.datetime] = None
    reason: Optional[str] = None

class InterventionUpdate(BaseModel):
    status: Optional[str] = None
    assigned_to: Optional[str] = None
    resolution_notes: Optional[str] = None
    author: Optional[str] = "Authorized Officer"

class InterventionOut(BaseModel):
    id: int
    case_id: int
    case_number: Optional[str] = None
    support_type: str
    status: str
    priority: str
    assigned_to: Optional[str] = None
    sla_target_hours: int = 24
    due_date: Optional[datetime.datetime] = None
    reason: Optional[str] = None
    acknowledged_at: Optional[datetime.datetime] = None
    resolved_at: Optional[datetime.datetime] = None
    resolution_notes: Optional[str] = None
    created_at: datetime.datetime

    model_config = ConfigDict(from_attributes=True)

# ====================================================
# 10. Monitoring & Longitudinal Trajectory Schemas
# ====================================================
class MonitoringCheckinInput(BaseModel):
    case_id: int
    channel: str = "VOICE"
    responses: List[Dict[str, Any]] = []
    notes: Optional[str] = None

class TrajectoryPoint(BaseModel):
    date: str
    score: float
    event: Optional[str] = None
    alert_level: Optional[str] = None

class LongitudinalTrajectoryOut(BaseModel):
    case_id: int
    case_number: str
    current_svi: float
    previous_svi: float
    change: float
    trend: str  # IMPROVING, STABLE, WORSENING, VOLATILE
    trajectory: List[TrajectoryPoint]
    is_escalating_watch: bool = False
    escalation_reason: Optional[str] = None

TrajectoryResponse = LongitudinalTrajectoryOut

# ====================================================
# 11. Alerts Center Schemas
# ====================================================
class AlertOut(BaseModel):
    id: int
    case_id: int
    case_number: Optional[str] = None
    type: str = "CRITICAL_RISK"
    severity: str = "RED"
    priority: Optional[str] = "RED"
    title: str
    description: str
    reason: Optional[str] = None
    status: str = "ACTIVE"
    is_escalating: Optional[bool] = False
    is_acknowledged: bool = False
    acknowledged_by: Optional[str] = None
    acknowledged_at: Optional[datetime.datetime] = None
    created_at: datetime.datetime

    model_config = ConfigDict(from_attributes=True)

class AlertAcknowledgeInput(BaseModel):
    acknowledged_by: Optional[str] = "Duty Counsellor"
    notes: Optional[str] = None

# ====================================================
# 12. Notification Schemas
# ====================================================
class NotificationOut(BaseModel):
    id: int
    user_id: Optional[int] = None
    case_id: Optional[int] = None
    title: str
    message: str
    type: str
    is_read: bool
    created_at: datetime.datetime

    model_config = ConfigDict(from_attributes=True)

# ====================================================
# 13. Case Timeline Schemas
# ====================================================
class CaseTimelineEventOut(BaseModel):
    id: int
    case_id: int
    event_type: str
    title: str
    description: Optional[str] = None
    actor: str
    occurred_at: datetime.datetime

    model_config = ConfigDict(from_attributes=True)

# ====================================================
# 14. Analytics Schemas (Zero PII Pan-India)
# ====================================================
class OverviewAnalyticsOut(BaseModel):
    total_monitored_cases: int
    active_cases: int
    critical_risk_cases: int
    high_risk_cases: int
    moderate_risk_cases: int
    low_risk_cases: int
    escalating_cases_count: int
    stabilizing_cases_count: int
    pending_interventions: int
    completed_interventions: int
    average_response_hours: float
    sla_compliance_pct: float

class DistrictAnalyticsOut(BaseModel):
    district_name: str
    state_name: str
    total_cases: int
    critical_count: int
    high_count: int
    mean_response_hours: float
    risk_distribution: Dict[str, int]
    monthly_trend: List[Dict[str, Any]]

class StateAnalyticsOut(BaseModel):
    state_name: str
    total_districts: int
    active_cases: int
    critical_cases: int
    average_svi: float
    sla_compliance_pct: float
    district_rankings: List[Dict[str, Any]]

class NationalAnalyticsOut(BaseModel):
    total_cases_pan_india: int
    active_cases: int
    critical_cases: int
    states_covered: int
    districts_covered: int
    urgent_interventions_pending: int
    national_sla_compliance_pct: float
    national_mean_svi: float
    state_comparison: List[Dict[str, Any]]
    privacy_guarantee: str = "Zero PII aggregated or exposed at national level."

# ====================================================
# 15. Reports Schemas
# ====================================================
class ReportGenerateInput(BaseModel):
    report_type: str  # DAILY, WEEKLY, MONTHLY, DISTRICT, STATE, INTERVENTION
    jurisdiction: str = "District Varanasi"

class ReportOut(BaseModel):
    id: str
    title: str
    type: str
    jurisdiction: str
    total_cases: int
    critical_cases: int
    avg_svi_score: float
    sla_adherence_pct: float
    summary: str
    generated_at: datetime.datetime

# ====================================================
# 16. Legacy Dashboard Schemas
# ====================================================
class CounsellorDashboardStats(BaseModel):
    total_cases: int
    critical_count: int
    high_count: int
    moderate_count: int
    escalating_count: int
    pending_interventions: int
    acknowledged_alerts_today: int

class DemandForecastItem(BaseModel):
    month: str
    predicted_cases: int
    predicted_critical: int
    counsellor_hours_needed: int
    confidence_interval: str

class DistrictMetric(BaseModel):
    district: str
    active_cases: int
    critical_cases: int
    avg_svi: float
    escalating_cases: int
    assigned_counsellors: int

class AuthorityDashboardStats(BaseModel):
    total_cases: int
    critical_count: int
    high_count: int
    active_interventions: int
    sla_compliance_pct: float
    mean_response_hours: float
    districts: List[DistrictMetric]
    demand_forecast: List[DemandForecastItem]

class ScenarioResult(BaseModel):
    scenario_id: int
    title: str
    description: str
    previous_score: float
    new_score: float
    score_delta: float
    previous_category: str
    new_category: str
    trigger_reason: str
    action_dispatched: str
    timestamp: datetime.datetime

class MockNHAACaseOut(BaseModel):
    id: int
    case_id: int
    nhaa_ticket_id: str
    caller_category: str
    registration_date: datetime.datetime
    grievance_summary: str
    status: str
    last_synced_at: datetime.datetime

    model_config = ConfigDict(from_attributes=True)


# ====================================================
# 16. Part 4: Stress Vulnerability Index (SVI) Schemas
# ====================================================
class SVIDimensionDetail(BaseModel):
    dimension_name: str
    score: float
    weight: float
    confidence: float
    evidence_count: int = 0
    source: str = "MULTIMODAL"
    notes: Optional[str] = None

class SVIContradiction(BaseModel):
    factor: str
    earlier_statement: str
    later_statement: str
    impact: str = "ELEVATED_HUMAN_REVIEW"

class SVIEvidenceItem(BaseModel):
    factor_name: str
    dimension_name: str
    score_contribution: float
    confidence: float
    evidence_text: str
    source: str
    quote: Optional[str] = None
    timestamp: datetime.datetime = Field(default_factory=datetime.datetime.utcnow)

class SVIRecommendationItem(BaseModel):
    recommendation_type: str  # COUNSELLING, LEGAL_AID, PROTECTION_ASSESSMENT, RELOCATION_SUPPORT, MEDICAL_SUPPORT, EMERGENCY_SUPPORT
    priority: str  # LOW, MODERATE, HIGH, CRITICAL
    rationale: str
    confidence: float = 0.90

class SVIAssessRequest(BaseModel):
    case_id: int
    questionnaire_answers: Optional[List[Dict[str, Any]]] = None
    text_narrative: Optional[str] = None
    speech_features: Optional[SpeechFeatures] = None
    indicators: Optional[List[str]] = None
    language: str = "hi"

class SVIAssessResponse(BaseModel):
    assessment_id: str
    case_id: int
    svi_score: float
    risk_category: str  # LOW, MODERATE, HIGH, CRITICAL
    confidence: float
    direction: str  # STABLE, IMPROVING, WORSENING, ESCALATING, VOLATILE
    hard_override_triggered: bool = False
    hard_override_reason: Optional[str] = None
    contradictions_detected: bool = False
    contradictions: List[SVIContradiction] = []
    dimensions: List[SVIDimensionDetail] = []
    evidences: List[SVIEvidenceItem] = []
    recommendations: List[SVIRecommendationItem] = []
    human_review_required: bool = False
    human_review_status: str = "PENDING"
    explanation: str
    model_version: str = "SVI_RULE_V1"
    calculated_at: datetime.datetime = Field(default_factory=datetime.datetime.utcnow)
    disclaimer: str = (
        "Prototype decision-support screening model for authorized human review. "
        "Does not constitute an automated psychiatric or clinical diagnosis."
    )

class HumanReviewRequest(BaseModel):
    action: str  # ACCEPT, ADJUST_PRIORITY, FLAG_REVIEW
    reviewer_name: str
    reviewer_role: str = "COUNSELLOR"
    adjusted_risk_level: Optional[str] = None
    adjusted_svi_score: Optional[float] = None
    professional_notes: str

class HumanReviewResponse(BaseModel):
    review_id: int
    assessment_id: str
    action: str
    original_risk_level: str
    adjusted_risk_level: Optional[str] = None
    original_svi_score: float
    adjusted_svi_score: Optional[float] = None
    reviewer_name: str
    professional_notes: str
    created_at: datetime.datetime

class SVISimulateRequest(BaseModel):
    scenario_id: str  # SCENARIO_LOW, SCENARIO_MODERATE, SCENARIO_HIGH, SCENARIO_CRITICAL, SCENARIO_ESCALATING, SCENARIO_IMPROVING, SCENARIO_CONTRADICTORY, SCENARIO_LOW_CONFIDENCE
    custom_text: Optional[str] = None

class SVISimulateResponse(BaseModel):
    scenario_id: str
    label: str
    assessment: SVIAssessResponse
    is_synthetic: bool = True
    statutory_banner: str = "SYNTHETIC DEMONSTRATION DATA — SIH 2024 BENCHMARKS"


# ====================================================
# 20. Part 5: Dynamic Mental Health Monitoring & EWS Schemas
# ====================================================
class MonitoringProfileOut(BaseModel):
    case_id: int
    case_number: str
    baseline_svi: float
    latest_svi: float
    previous_svi: float
    lowest_svi: float
    highest_svi: float
    average_svi: float
    assessment_count: int
    last_assessment_at: datetime.datetime
    last_contact_at: datetime.datetime
    trend: str  # IMPROVING, STABLE, WORSENING, VOLATILE, INSUFFICIENT_DATA
    trend_confidence: float
    velocity: str  # LOW, MODERATE, HIGH, RAPID
    velocity_points_per_day: float
    persistent_high_distress: bool
    early_warning_score: float
    early_warning_category: str  # GREEN, WATCH, ELEVATED, URGENT
    operational_priority: str  # P1_CRITICAL, P2_URGENT, P3_PRIORITY, P4_ROUTINE
    missed_checkins_count: int
    consecutive_missed_checkins: int
    next_scheduled_checkin: Optional[datetime.datetime] = None
    monitoring_consent_active: bool = True
    disclaimer: str = "AI-assisted dynamic monitoring & early-warning decision support. Not a psychiatric diagnostic device."

    model_config = ConfigDict(from_attributes=True)


class TrajectoryPointDetail(BaseModel):
    date: str
    timestamp: datetime.datetime
    svi_score: float
    early_warning_score: float
    risk_level: str
    early_warning_category: str
    velocity: str
    event: Optional[str] = None
    dimension_snapshot: Optional[Dict[str, float]] = None


class WhatNeedsAttentionItem(BaseModel):
    rank: int
    title: str
    description: str
    severity: str  # RED, ORANGE, YELLOW, GREEN
    dimension: Optional[str] = None


class WhatChangedOut(BaseModel):
    case_id: int
    current_svi: float
    previous_svi: float
    svi_delta: float
    time_interval_days: float
    velocity: str
    trend: str
    dimension_changes: List[Dict[str, Any]]
    new_threats_reported: bool = False
    support_deteriorated: bool = False
    safety_concern_escalated: bool = False
    top_3_attention_items: List[WhatNeedsAttentionItem]


class EarlyWarningOut(BaseModel):
    case_id: int
    current_svi: float
    risk_level: str
    early_warning_score: float
    early_warning_category: str  # GREEN, WATCH, ELEVATED, URGENT
    trend: str
    velocity: str
    confidence: float
    drivers: List[str]
    human_review_required: bool
    operational_priority: str  # P1_CRITICAL, P2_URGENT, P3_PRIORITY, P4_ROUTINE
    recommended_follow_up_window: str
    safety_override_triggered: bool = False
    disclaimer: str = "Early escalation signal; requires human caseworker review. Does not diagnose future psychiatric outcome."


class DimensionTrajectoryPoint(BaseModel):
    date: str
    score: float


class DimensionTrajectoryOut(BaseModel):
    dimension_name: str
    weight: float
    history: List[DimensionTrajectoryPoint]
    net_change: float


class CheckInCreate(BaseModel):
    case_id: int
    channel: str = "WEB"  # WEB, VOICE, CHATBOT, IVRS
    responses: List[Dict[str, Any]] = []
    text_narrative: Optional[str] = None
    notes: Optional[str] = None


class CheckInOut(BaseModel):
    id: int
    case_id: int
    scheduled_date: datetime.datetime
    completed_date: Optional[datetime.datetime] = None
    channel: str
    status: str
    svi_recorded: Optional[float] = None
    notes: Optional[str] = None
    created_at: datetime.datetime

    model_config = ConfigDict(from_attributes=True)


class AlertEventOut(BaseModel):
    id: int
    case_id: int
    case_number: Optional[str] = None
    alert_type: str
    severity: str
    priority: str
    title: str
    description: str
    reason: Optional[str] = None
    is_acknowledged: bool
    acknowledged_by: Optional[str] = None
    acknowledged_at: Optional[datetime.datetime] = None
    is_resolved: bool
    resolved_by: Optional[str] = None
    resolved_at: Optional[datetime.datetime] = None
    resolution_notes: Optional[str] = None
    created_at: datetime.datetime

    model_config = ConfigDict(from_attributes=True)


class AlertResolutionIn(BaseModel):
    resolved_by: str = "Duty Officer"
    resolution_notes: str


class SimulationTrajectoryResponse(BaseModel):
    scenario_id: str
    title: str
    total_days: int
    days_progression: List[Dict[str, Any]]
    final_early_warning: EarlyWarningOut
    statutory_banner: str = "SYNTHETIC DEMONSTRATION DATA — SIH 2024 BENCHMARKS"


# ====================================================
# 21. Part 6: Command Center & Operations Schemas
# ====================================================
class CommandCenterKPIs(BaseModel):
    critical_cases: int
    urgent_cases: int
    cases_needing_review: int
    rapidly_escalating: int
    missed_followups: int
    overdue_interventions: int
    unresolved_alerts: int
    total_active_cases: int


class OperationalQueueItem(BaseModel):
    case_id: int
    case_number: str
    anonymized_name: str
    district: str
    priority: str  # P1_CRITICAL, P2_URGENT, P3_PRIORITY, P4_ROUTINE
    priority_reason: str
    current_svi: float
    early_warning_score: float
    trend: str  # IMPROVING, STABLE, WORSENING, VOLATILE
    velocity: str  # LOW, MODERATE, HIGH, RAPID
    top_risk_driver: str
    assigned_person: Optional[str] = None
    primary_department: str = "COUNSELLING"
    active_interventions_count: int = 0
    sla_time_remaining_hours: float
    sla_overdue: bool
    last_interaction_at: datetime.datetime


class CasePriorityUpdateIn(BaseModel):
    adjusted_priority: str  # P1_CRITICAL, P2_URGENT, P3_PRIORITY, P4_ROUTINE
    reviewer_name: str
    justification: str


class CasePriorityOut(BaseModel):
    case_id: int
    original_priority: str
    current_priority: str
    is_overridden: bool
    justification: str
    reviewer_name: str
    updated_at: datetime.datetime


class CaseAssignIn(BaseModel):
    counsellor_id: Optional[int] = None
    counsellor_name: Optional[str] = None
    department: str = "COUNSELLING"
    reason: Optional[str] = "Workload balanced assignment"


class CaseHandoffIn(BaseModel):
    to_department: str  # LEGAL_AID, PROTECTION, MEDICAL, REHABILITATION, STATE_DESK
    to_user_name: Optional[str] = None
    priority: str = "P2_URGENT"
    reason: str


class FollowUpCreateIn(BaseModel):
    scheduled_date: Optional[datetime.datetime] = None
    channel: str = "PHONE"  # CHATBOT, VOICE, IVRS, SMS, MOBILE_APP, WEB, PHONE
    purpose: str = "ROUTINE_MONITORING"  # ROUTINE_MONITORING, SAFETY_CHECK, INTERVENTION_FOLLOWUP, LEGAL_AID_CHECK
    assigned_to: Optional[str] = None
    notes: Optional[str] = None


class FollowUpRecordOut(BaseModel):
    id: int
    case_id: int
    scheduled_at: datetime.datetime
    completed_at: Optional[datetime.datetime] = None
    channel: str
    purpose: str
    assigned_to: Optional[str] = None
    status: str
    outcome: Optional[str] = None
    reassessment_svi: Optional[float] = None
    notes: Optional[str] = None
    created_at: datetime.datetime

    model_config = ConfigDict(from_attributes=True)


class CaseClosureIn(BaseModel):
    closure_reason: str  # RESOLVED, REFERRED, TRANSFERRED, WITHDRAWN, ADMINISTRATIVE_CLOSURE
    reviewer_name: str
    closure_notes: str


class CaseReopenIn(BaseModel):
    reopened_by: str
    reason: str


class CaseNoteCreateIn(BaseModel):
    author_name: str
    note_type: str = "OBSERVATION"  # OBSERVATION, ACTION, FOLLOW_UP, REFERRAL, OTHER
    content: str
    is_sensitive: bool = False


class CaseNoteOut(BaseModel):
    id: int
    case_id: int
    author_name: str
    author_role: str
    note_type: str
    content: str
    created_at: datetime.datetime

    model_config = ConfigDict(from_attributes=True)


class WorkloadAnalyticsOut(BaseModel):
    district: str
    department: str
    active_cases: int
    capacity_limit: int
    utilization_pct: float
    is_resource_pressure: bool
    alert_message: Optional[str] = None


# ====================================================
# 18. Omnichannel, Voice, IVRS & Accessibility Schemas (Part 7)
# ====================================================
class InteractionSessionStart(BaseModel):
    case_id: Optional[int] = None
    case_reference: Optional[str] = None
    phone: Optional[str] = None
    channel: str = "WEB"  # WEB, MOBILE, CHATBOT, VOICE, IVRS, SMS
    language: str = "hi"


class InteractionSessionOut(BaseModel):
    session_id: str
    case_id: int
    case_number: str
    channel: str
    language: str
    status: str
    consent_status: str
    has_pending_assessment: bool
    pending_stage: Optional[str] = None
    completed_sections: List[str] = []
    completion_percentage: float = 0.0
    safety_alert: Optional[str] = None
    started_at: datetime.datetime

    model_config = ConfigDict(from_attributes=True)


class UnifiedMessageInput(BaseModel):
    session_id: str
    message: str
    channel: Optional[str] = None
    language: Optional[str] = None


class UnifiedMessageOutput(BaseModel):
    session_id: str
    case_id: int
    response_text: str
    detected_language: str
    confidence: float
    audio_quality_flag: Optional[str] = None
    stage: str
    completion_percentage: float
    risk_indicators: List[str] = []
    emergency_interruption: bool = False
    human_handoff_recommended: bool = False
    created_at: datetime.datetime = datetime.datetime.utcnow()


class UnifiedContinueInput(BaseModel):
    session_id: str
    action: str = "CONTINUE"  # CONTINUE, START_NEW, TALK_TO_HUMAN


class AudioTranscribeInput(BaseModel):
    audio_base64: Optional[str] = None
    language_hint: str = "hi"
    mime_type: str = "audio/webm"


class AudioTranscribeOutput(BaseModel):
    transcript: str
    detected_language: str
    confidence: float
    audio_quality: str  # EXCELLENT, ACCEPTABLE, POOR_NOISE, POOR_VOLUME, SILENCE
    is_poor_quality: bool
    speech_rate_wpm: float
    pause_ratio: float
    provider: str


class VoiceSynthesizeInput(BaseModel):
    text: str
    language: str = "hi"
    voice_gender: str = "female"


class VoiceSynthesizeOutput(BaseModel):
    audio_url: str
    audio_base64: Optional[str] = None
    format: str = "audio/mp3"
    duration: float = 3.0
    provider: str = "Mock-IndicTTS"


class IVRSWebhookInput(BaseModel):
    CallSid: str = "CA-DEMO-14566-001"
    From: str = "+919876543210"
    To: str = "14566"
    Digits: Optional[str] = None
    SpeechResult: Optional[str] = None
    Signature: Optional[str] = None


class IVRSInputRequest(BaseModel):
    session_id: str
    input_type: str = "DTMF"  # DTMF, SPEECH
    digits: Optional[str] = None
    speech_text: Optional[str] = None


class IVRSResponse(BaseModel):
    session_id: str
    case_id: Optional[int] = None
    prompt_text: str
    audio_url: Optional[str] = None
    expected_input: str = "DTMF_OR_SPEECH"
    current_menu_level: int = 1
    is_emergency: bool = False
    hangup: bool = False


class AccessibilityPreferencesIn(BaseModel):
    case_id: Optional[int] = None
    font_size: Optional[str] = "normal"  # normal, large, extra-large
    high_contrast: Optional[bool] = False
    voice_guidance: Optional[bool] = False
    captions: Optional[bool] = True
    simplified_mode: Optional[bool] = False
    reduced_motion: Optional[bool] = False


class AccessibilityPreferencesOut(BaseModel):
    case_id: int
    font_size: str
    high_contrast: bool
    voice_guidance: bool
    captions: bool
    simplified_mode: bool
    reduced_motion: bool
    updated_at: datetime.datetime

    model_config = ConfigDict(from_attributes=True)


class HumanHandoffRequestIn(BaseModel):
    case_id: int
    session_id: Optional[str] = None
    reason: str = "USER_REQUEST"
    priority: str = "HIGH"
    channel: str = "CHATBOT"


class HumanHandoffRequestOut(BaseModel):
    handoff_id: str
    case_id: int
    session_id: Optional[str] = None
    reason: str
    priority: str
    channel: str
    status: str
    assigned_to: Optional[str] = None
    created_at: datetime.datetime

    model_config = ConfigDict(from_attributes=True)


class LanguageSwitchIn(BaseModel):
    session_id: Optional[str] = None
    case_id: Optional[int] = None
    target_language: str = "hi"


class OmnichannelAnalyticsOut(BaseModel):
    total_sessions: int
    channel_breakdown: Dict[str, int]
    completion_rates: Dict[str, float]
    average_duration_seconds: Dict[str, float]
    language_usage: Dict[str, int]
    asr_failure_rate_pct: float
    avg_transcription_confidence: float
    handoff_rate_pct: float
    cross_channel_continuations: int


class ProviderStatusItem(BaseModel):
    provider_type: str
    provider_name: str
    status: str
    latency_ms: float
    error_rate: float
    last_checked: datetime.datetime


class ProviderConfigIn(BaseModel):
    provider_type: str
    provider_name: str
    status: str = "AVAILABLE"


# ====================================================
# 17. PS 26093 First-Contact & Real-Time Triage Schemas
# ====================================================
class FirstContactInput(BaseModel):
    case_id: Optional[int] = None
    channel: str = "PORTAL"  # NHAA, PORTAL, CHATBOT, MOBILE, IVRS, VOICE, TEXT, COUNSELLOR
    language: str = "hi"
    text_narrative: Optional[str] = None
    answers: Optional[List[Dict[str, Any]]] = []
    consent_voice_analysis: bool = True
    consent_do_not_retain_audio: bool = False
    consent_decision_support: bool = True
    session_id: Optional[str] = None


class FirstContactOutput(BaseModel):
    assessment_id: str
    case_id: int
    case_number: str
    assessment_type: str = "FIRST_CONTACT"
    channel: str
    language: str
    svi_score: float
    risk_level: str  # LOW, MODERATE, HIGH, CRITICAL
    distress_score: float
    safety_threat_score: float
    intimidation_score: float
    vulnerability_score: float
    voice_context_score: float
    emotion_summary: Dict[str, Any]
    acoustic_features: Optional[Dict[str, Any]] = None
    detected_indicators: List[str]
    contextual_observations: List[str]
    what_was_heard: str
    what_changed: str
    why_now: str
    what_is_unknown: List[str]
    recommended_interventions: List[Dict[str, Any]]
    safety_override: bool = False
    override_reason: Optional[str] = None
    emergency_pathway: Optional[Dict[str, Any]] = None
    human_review_required: bool = False
    human_review_status: str = "PENDING"
    processing_duration: float
    assessment_timestamp: datetime.datetime
    sla_hours: int = 24


class DispatchInterventionInput(BaseModel):
    assessment_id: str
    support_type: str = "TRAUMA_COUNSELLING"
    priority: str = "HIGH"
    notes: Optional[str] = None
    assigned_to: Optional[str] = None


class FirstContactQueueItem(BaseModel):
    assessment_id: str
    case_id: int
    case_number: str
    channel: str
    language: str
    svi_score: float
    risk_level: str
    safety_override: bool
    detected_indicators: List[str]
    recommended_interventions: List[str]
    sla_countdown_minutes: int
    human_review_status: str
    created_at: datetime.datetime




