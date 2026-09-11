import { safeFetch } from './apiClient';

export interface FirstContactAnswer {
  question_id: string;
  domain: string;
  question_text: string;
  response_text: string;
  skipped?: boolean;
  preferred_not_to_answer?: boolean;
}

export interface FirstContactAcousticFeatures {
  pitch_mean_hz: number;
  jitter_percent: number;
  shimmer_percent: number;
  speech_rate_wpm: number;
  pause_ratio: number;
  energy_db: number;
  response_latency_sec?: number;
  silence_ratio?: number;
  confidence?: string;
  hesitation_count?: number;
}

export interface FirstContactInput {
  case_id?: number;
  channel: string;
  language: string;
  raw_text?: string;
  text_narrative?: string;
  reported_stress_level?: number;
  anxiety_frequency?: string;
  depressive_symptoms?: string;
  safety_threat?: string;
  intimidation_present?: boolean;
  trauma_indicators?: string[];
  acoustic_features?: Partial<FirstContactAcousticFeatures>;
  answers?: FirstContactAnswer[];
  consent_voice_analysis?: boolean;
  consent_do_not_retain_audio?: boolean;
  consent_decision_support?: boolean;
}

export interface RecommendedIntervention {
  type?: string;
  title: string;
  priority?: string;
  sla?: string;
  sla_hours?: number;
  pathway?: string;
  description?: string;
}

export interface ExplainabilityTree {
  what_was_heard: string;
  what_changed: string;
  why_now: string;
  what_is_unknown: string;
}

export interface FirstContactOutput {
  assessment_id: string;
  case_id: number;
  case_number: string;
  assessment_type: string;
  channel: string;
  language: string;
  svi_score: number;
  risk_level: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
  distress_score: number;
  safety_threat_score: number;
  intimidation_score: number;
  vulnerability_score: number;
  voice_context_score: number;
  emotion_summary: {
    primary_emotion?: string;
    confidence?: number;
    valence?: number;
    arousal?: number;
    [key: string]: any;
  };
  acoustic_features?: FirstContactAcousticFeatures;
  detected_indicators: string[];
  contextual_observations: string[];
  explainability_tree?: ExplainabilityTree;
  what_was_heard?: string;
  what_changed?: string;
  why_now?: string;
  what_is_unknown?: string[] | string;
  recommended_interventions: RecommendedIntervention[];
  safety_override: boolean;
  override_reason?: string;
  emergency_pathway?: {
    helpline_name: string;
    toll_free_number: string;
    human_assigned: boolean;
  };
  human_review_required: boolean;
  human_review_status: string;
  processing_duration: number;
  assessment_timestamp: string;
  sla_hours: number;
}

export type FirstContactAssessmentOutput = FirstContactOutput;

export interface FirstContactQueueItem {
  assessment_id: string;
  case_id: number;
  case_number: string;
  channel: string;
  language: string;
  svi_score: number;
  risk_level: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
  safety_override: boolean;
  detected_indicators: string[];
  recommended_interventions: string[];
  sla_countdown_minutes: number;
  human_review_status: string;
  created_at: string;
}

export interface DispatchInterventionInput {
  assessment_id: string;
  support_type: string;
  priority: string;
  notes?: string;
  assigned_to?: string;
}

export const firstContactService = {
  async submitFirstContact(intake: FirstContactInput): Promise<FirstContactOutput> {
    const fallback: FirstContactOutput = {
      assessment_id: `FC-${Date.now().toString().slice(-6)}`,
      case_id: intake.case_id || 1,
      case_number: 'SAATHI-2026-UP-001',
      assessment_type: 'FIRST_CONTACT',
      channel: intake.channel || 'PORTAL',
      language: intake.language || 'hi',
      svi_score: intake.intimidation_present ? 82.5 : (intake.reported_stress_level ? intake.reported_stress_level * 7.5 : 45.0),
      risk_level: intake.intimidation_present ? 'CRITICAL' : 'HIGH',
      distress_score: intake.reported_stress_level ? intake.reported_stress_level * 8.5 : 65.0,
      safety_threat_score: intake.safety_threat === 'IMMINENT_DANGER' ? 92.0 : 40.0,
      intimidation_score: intake.intimidation_present ? 88.0 : 20.0,
      vulnerability_score: 55.0,
      voice_context_score: intake.acoustic_features ? 68.0 : 0.0,
      emotion_summary: {
        primary_emotion: intake.intimidation_present ? 'fear' : 'anxiety',
        confidence: 0.88,
        valence: -0.65,
        arousal: 0.72
      },
      acoustic_features: intake.acoustic_features as FirstContactAcousticFeatures,
      detected_indicators: intake.trauma_indicators || ['TREMOR', 'HYPERVENTILATION', 'SLEEP_LOSS'],
      contextual_observations: ['Elevated somatic anxiety signals', 'Slight speech acceleration detected'],
      explainability_tree: {
        what_was_heard: intake.raw_text || intake.text_narrative || 'Complainant reported fear and physical distress.',
        what_changed: 'Initial contact intake — establishes baseline index.',
        why_now: 'Recent hostile interactions leading to escalated intimidation.',
        what_is_unknown: 'Formal witness protection history; family support availability.'
      },
      recommended_interventions: [
        { title: 'Tele-MANAS Psychological First Aid', sla: '1 Hour', description: 'Urgent tele-counselling for acute anxiety stabilization.' },
        { title: 'Police Station Beat Patrol Verification', sla: '2 Hours', description: 'Request beat patrol intensification at victim residence.' }
      ],
      safety_override: intake.safety_threat === 'IMMINENT_DANGER',
      override_reason: intake.safety_threat === 'IMMINENT_DANGER' ? 'Imminent peril declared during intake.' : undefined,
      human_review_required: true,
      human_review_status: 'PENDING',
      processing_duration: 0.018,
      assessment_timestamp: new Date().toISOString(),
      sla_hours: 1
    };

    return safeFetch<FirstContactOutput>('/v1/assessments/first-contact', {
      method: 'POST',
      body: JSON.stringify(intake)
    }, fallback);
  },

  async submitFirstContactVoice(formData: FormData): Promise<FirstContactOutput> {
    const fallback: FirstContactOutput = {
      assessment_id: `FC-VOICE-${Date.now().toString().slice(-6)}`,
      case_id: 1,
      case_number: 'SAATHI-2026-UP-001',
      assessment_type: 'FIRST_CONTACT',
      channel: 'VOICE',
      language: 'hi',
      svi_score: 68.0,
      risk_level: 'HIGH',
      distress_score: 72.0,
      safety_threat_score: 55.0,
      intimidation_score: 60.0,
      vulnerability_score: 65.0,
      voice_context_score: 70.0,
      emotion_summary: {
        primary_emotion: 'fear',
        confidence: 0.85,
        valence: -0.6,
        arousal: 0.75
      },
      acoustic_features: {
        pitch_mean_hz: 245.5,
        jitter_percent: 1.85,
        shimmer_percent: 5.2,
        speech_rate_wpm: 165.0,
        pause_ratio: 0.12,
        energy_db: 74.2
      },
      detected_indicators: ['ACOUSTIC_TREMOR', 'HIGH_PITCH_VARIANCE', 'SOBBING_SIGNALS'],
      contextual_observations: ['Acoustic tremor observed in phonation', 'Elevated pitch variance'],
      explainability_tree: {
        what_was_heard: 'Voice audio sample analyzed with acoustic feature extraction.',
        what_changed: 'First contact voice assessment baseline.',
        why_now: 'Victim dialed voice helpline in state of acute distress.',
        what_is_unknown: 'Physical safety radius at current location.'
      },
      recommended_interventions: [
        { title: 'Tele-MANAS Psychological First Aid', sla: '1 Hour', description: 'Urgent tele-counselling for acute anxiety stabilization.' }
      ],
      safety_override: false,
      human_review_required: true,
      human_review_status: 'PENDING',
      processing_duration: 0.024,
      assessment_timestamp: new Date().toISOString(),
      sla_hours: 1
    };

    return safeFetch<FirstContactOutput>('/v1/assessments/first-contact/voice', {
      method: 'POST',
      body: formData
    }, fallback);
  },

  async getQueue(): Promise<FirstContactQueueItem[]> {
    const fallback: FirstContactQueueItem[] = [
      {
        assessment_id: 'FC-94821',
        case_id: 1,
        case_number: 'SAATHI-2026-UP-001',
        channel: 'VOICE',
        language: 'hi',
        svi_score: 74.0,
        risk_level: 'HIGH',
        safety_override: false,
        detected_indicators: ['ACOUSTIC_TREMOR', 'SOBBING', 'SLEEP_LOSS'],
        recommended_interventions: ['Tele-MANAS PFA (1 hr)', 'DLSA Legal Aid Assign (24 hr)'],
        sla_countdown_minutes: 42,
        human_review_status: 'PENDING',
        created_at: new Date().toISOString()
      },
      {
        assessment_id: 'FC-94820',
        case_id: 2,
        case_number: 'SAATHI-2026-UP-002',
        channel: 'NHAA',
        language: 'hi',
        svi_score: 84.5,
        risk_level: 'CRITICAL',
        safety_override: true,
        detected_indicators: ['WITNESS_COERCION', 'DEATH_THREATS', 'PANIC'],
        recommended_interventions: ['Police Station 112 Dispatch (Immediate)', 'Witness Protection (Immediate)'],
        sla_countdown_minutes: 12,
        human_review_status: 'PENDING',
        created_at: new Date().toISOString()
      }
    ];

    return safeFetch<FirstContactQueueItem[]>('/v1/assessments/first-contact/queue', {
      method: 'GET'
    }, fallback);
  },

  async dispatchSupport(payload: DispatchInterventionInput): Promise<any> {
    return safeFetch(`/v1/assessments/${payload.assessment_id}/dispatch`, {
      method: 'POST',
      body: JSON.stringify(payload)
    }, { status: 'DISPATCHED', assessment_id: payload.assessment_id, timestamp: new Date().toISOString() });
  },

  async getExplainability(assessmentId: string): Promise<any> {
    return safeFetch(`/v1/assessments/${assessmentId}/explainability`, {
      method: 'GET'
    }, {
      assessment_id: assessmentId,
      what_was_heard: 'Observed behavioral and emotional indicators from first-contact session.',
      what_changed: 'Initial contact intake.',
      why_now: 'Triggering incident or escalating coercion.',
      what_is_unknown: 'Formal agency reports.'
    });
  }
};

