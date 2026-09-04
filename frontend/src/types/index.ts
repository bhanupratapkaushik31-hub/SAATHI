export type RiskCategory = 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
export type TrajectoryDirection = 'STABLE' | 'RISING' | 'ESCALATING' | 'IMPROVING';
export type ConfidenceLevel = 'LOW' | 'MODERATE' | 'HIGH';
export type UserRole = 'VICTIM' | 'COUNSELLOR' | 'DISTRICT_OFFICER' | 'STATE_AUTHORITY' | 'ADMIN';

export interface CaseSummary {
  id: number;
  case_number: string;
  victim_id: number;
  anonymized_name: string;
  district: string;
  state: string;
  case_stage: string;
  incident_type: string;
  nhaa_reference_id: string;
  latest_score: number | null;
  latest_risk: RiskCategory | null;
  direction: TrajectoryDirection | null;
  safety_score: number | null;
  distress_score: number | null;
  active_alert_priority: string | null;
  is_escalating: boolean;
  last_assessment_date: string | null;
  next_follow_up: string | null;
}

export interface CaseDetailOut extends CaseSummary {
  fir_number: string;
  police_station: string;
  protective_factors: string[];
  timeline_events: Array<{
    event_type: string;
    title: string;
    description: string;
    date: string;
  }>;
  active_interventions: InterventionOut[];
  completeness_pct: number;
}

export interface TrajectoryPoint {
  session_number: number;
  date: string;
  score: number;
  category: RiskCategory;
  direction: TrajectoryDirection;
  case_event?: string;
}

export interface TrajectoryResponse {
  case_id: number;
  case_number: string;
  current_score: number;
  current_category: RiskCategory;
  direction: TrajectoryDirection;
  trajectory: TrajectoryPoint[];
  is_escalating_watch: boolean;
  escalation_reason?: string;
}

export interface WhatChangedItem {
  type: string;
  label: string;
  change_text: string;
  impact: 'HIGH' | 'MODERATE' | 'POSITIVE';
}

export interface WhyNowTrigger {
  step: number;
  title: string;
  description: string;
  evidence_source: string;
  weight: number;
}

export interface WhatWasHeardItem {
  indicator: string;
  domain: string;
  quote: string;
  source_type: string;
  timestamp: string;
  confidence: string;
}

export interface WhatIsUnknownGap {
  domain: string;
  status: string;
  reason: string;
  recommendation: string;
}

export interface ProvenanceNode {
  id: string;
  label: string;
  type: 'indicator' | 'quote' | 'score_impact' | 'recommendation';
}

export interface ProvenanceLink {
  source: string;
  target: string;
  label: string;
}

export interface ExplainabilityResponse {
  case_id: number;
  session_id: number;
  risk_category: RiskCategory;
  overall_score: number;
  what_changed: WhatChangedItem[];
  why_now: WhyNowTrigger[];
  what_was_heard: WhatWasHeardItem[];
  what_is_unknown: WhatIsUnknownGap[];
  provenance_graph: {
    nodes: ProvenanceNode[];
    links: ProvenanceLink[];
  };
}

export interface AlertOut {
  id: number;
  case_id: number;
  case_number: string;
  priority: 'GREEN' | 'YELLOW' | 'ORANGE' | 'RED';
  title: string;
  description: string;
  is_escalating: boolean;
  is_acknowledged: boolean;
  acknowledged_by?: string;
  created_at: string;
}

export interface InterventionOut {
  id: number;
  case_id: number;
  case_number: string;
  support_type: 'COUNSELLING' | 'SAFETY_PROTECTION' | 'LEGAL_AID' | 'MEDICAL' | 'REHABILITATION';
  status: 'NEW' | 'ASSIGNED' | 'ACKNOWLEDGED' | 'IN_PROGRESS' | 'RESOLVED' | 'FOLLOW_UP_DUE' | 'ESCALATED';
  assigned_to?: string;
  sla_target_hours: number;
  acknowledged_at?: string;
  resolved_at?: string;
  resolution_notes?: string;
  next_review_date?: string;
  created_at: string;
}

export interface CounsellorDashboardStats {
  active_cases: number;
  critical_cases: number;
  high_cases: number;
  moderate_cases: number;
  escalating_cases: number;
  pending_follow_ups: number;
  unacknowledged_alerts: number;
}

export interface DemandForecastItem {
  support_type: string;
  current_demand: number;
  projected_7d: number;
  projected_14d: number;
  urgency_level: string;
}

export interface DistrictMetric {
  district_name: string;
  total_cases: number;
  critical_count: number;
  high_count: number;
  moderate_count: number;
  low_count: number;
  escalating_count: number;
  mean_response_hours: number;
}

export interface AuthorityDashboardStats {
  total_cases: number;
  risk_distribution: Record<string, number>;
  escalating_watch_count: number;
  avg_intervention_response_hours: number;
  support_backlog_count: number;
  district_comparison: DistrictMetric[];
  demand_forecast: DemandForecastItem[];
}

export interface ScenarioResult {
  scenario_id: string;
  scenario_name: string;
  case_id: number;
  case_number: string;
  initial_score: number;
  final_score: number;
  risk_category: RiskCategory;
  direction: TrajectoryDirection;
  trigger_text: string;
  what_changed_summary: string[];
  alert_created: boolean;
  intervention_status: string;
  message: string;
}

export type IndianLanguageCode =
  | 'en'
  | 'hi'
  | 'hinglish'
  | 'as'
  | 'bn'
  | 'brx'
  | 'doi'
  | 'gu'
  | 'kn'
  | 'ks'
  | 'kok'
  | 'mai'
  | 'ml'
  | 'mni'
  | 'mr'
  | 'ne'
  | 'or'
  | 'pa'
  | 'sa'
  | 'sat'
  | 'sd'
  | 'ta'
  | 'te'
  | 'ur';

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant' | 'system';
  text: string;
  timestamp: string;
  audioUrl?: string;
  isEmergencyTrigger?: boolean;
  domain?: string;
  stage?: string;
  responseMode?: 'NORMAL' | 'SUPPORTIVE' | 'SAFETY_ALERT' | 'HUMAN_HANDOFF' | 'EMERGENCY';
  riskFlags?: string[];
  requiresHumanReview?: boolean;
  confidence?: number;
  supportOptions?: string[];
}

export interface ConversationSummary {
  case_id: number;
  presenting_concern: string;
  safety_concern: string;
  reported_distress_indicators: string[];
  threat_indicators: string[];
  support_requested: string[];
  language: string;
  interaction_channel: string;
  human_review_required: boolean;
  total_turns: number;
  disclaimer: string;
}

export interface SpeechFeatures {
  speech_rate_wpm: number;
  pause_duration_sec: number;
  pause_ratio: number;
  energy: number;
  pitch_statistics: { mean_hz: number; variance: number };
  voice_activity_ratio: number;
  silence_ratio: number;
  hesitation_count: number;
  confidence: string;
  disclaimer: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  priority: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'INFO';
  timestamp: string;
  isRead: boolean;
  caseNumber?: string;
  category?: 'ALERT' | 'INTERVENTION' | 'SYSTEM' | 'FOLLOW_UP';
}

export interface ReportItem {
  id: string;
  title: string;
  type: 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'DISTRICT' | 'STATE' | 'NATIONAL' | 'INTERVENTION';
  generatedAt: string;
  period: string;
  jurisdiction: string;
  totalCases: number;
  criticalCases: number;
  avgSviScore: number;
  slaAdherencePct: number;
  summary: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: string;
  action: string;
  targetResource: string;
  ipAddress: string;
  status: 'SUCCESS' | 'FLAGGED' | 'SYSTEM';
}

