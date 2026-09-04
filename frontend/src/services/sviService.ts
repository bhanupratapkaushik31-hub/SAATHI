import { safeFetch } from './apiClient';

export interface SVIDimension {
  dimension_name: string;
  score: number;
  weight: number;
  confidence: number;
  evidence_count: number;
  source: string;
  notes?: string;
}

export interface SVIContradiction {
  factor: string;
  earlier_statement: string;
  later_statement: string;
  impact: string;
}

export interface SVIEvidence {
  factor_name: string;
  dimension_name: string;
  score_contribution: number;
  confidence: number;
  evidence_text: string;
  source: string;
  quote?: string;
  timestamp: string;
}

export interface SVIRecommendation {
  recommendation_type: string;
  priority: string;
  rationale: string;
  confidence: number;
}

export interface SVIAssessmentResult {
  assessment_id: string;
  case_id: number;
  svi_score: number;
  risk_category: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
  confidence: number;
  direction: 'STABLE' | 'IMPROVING' | 'WORSENING' | 'ESCALATING' | 'VOLATILE';
  hard_override_triggered: boolean;
  hard_override_reason?: string;
  contradictions_detected: boolean;
  contradictions: SVIContradiction[];
  dimensions: SVIDimension[];
  evidences: SVIEvidence[];
  recommendations: SVIRecommendation[];
  human_review_required: boolean;
  human_review_status: string;
  explanation: string;
  model_version: string;
  calculated_at: string;
  disclaimer: string;
}

export interface SVITrendResult {
  case_id: number;
  current_svi: number;
  previous_svi: number;
  change: number;
  trend: string;
  trajectory: Array<{ date: string; score: number; category: string }>;
  escalating_alert: boolean;
}

export const sviService = {
  async getLatestSVI(caseId: number): Promise<SVIAssessmentResult> {
    const fallback: SVIAssessmentResult = {
      assessment_id: 'SVI-DEMO-01',
      case_id: caseId,
      svi_score: 68.5,
      risk_category: 'HIGH',
      confidence: 0.88,
      direction: 'WORSENING',
      hard_override_triggered: false,
      contradictions_detected: false,
      contradictions: [],
      dimensions: [
        { dimension_name: 'IMMEDIATE_SAFETY', score: 65.0, weight: 0.25, confidence: 0.90, evidence_count: 2, source: 'MULTIMODAL' },
        { dimension_name: 'THREAT_INTIMIDATION', score: 82.0, weight: 0.15, confidence: 0.92, evidence_count: 2, source: 'TEXT' },
        { dimension_name: 'EMOTIONAL_DISTRESS', score: 70.0, weight: 0.15, confidence: 0.88, evidence_count: 1, source: 'CONVERSATION' },
        { dimension_name: 'CRISIS_INDICATORS', score: 25.0, weight: 0.20, confidence: 0.95, evidence_count: 1, source: 'RULES' },
        { dimension_name: 'SOCIAL_VULNERABILITY', score: 60.0, weight: 0.10, confidence: 0.85, evidence_count: 1, source: 'CONVERSATION' },
        { dimension_name: 'FUNCTIONAL_IMPACT', score: 55.0, weight: 0.05, confidence: 0.86, evidence_count: 1, source: 'QUESTIONNAIRE' },
        { dimension_name: 'SUPPORT_AVAILABILITY', score: 45.0, weight: 0.05, confidence: 0.85, evidence_count: 1, source: 'MULTIMODAL' },
        { dimension_name: 'ENGAGEMENT_CHANGE', score: 30.0, weight: 0.02, confidence: 0.80, evidence_count: 1, source: 'INTERACTION' },
        { dimension_name: 'SPEECH_SIGNALS', score: 55.0, weight: 0.01, confidence: 0.82, evidence_count: 1, source: 'VOICE_PROSODY' },
        { dimension_name: 'LONGITUDINAL_CHANGE', score: 60.0, weight: 0.02, confidence: 0.88, evidence_count: 1, source: 'HISTORY' }
      ],
      evidences: [
        {
          factor_name: 'Witness Intimidation & Threat',
          dimension_name: 'THREAT_INTIMIDATION',
          score_contribution: 40.0,
          confidence: 0.92,
          evidence_text: 'Disclosed repeated coercion to alter statement in court.',
          source: 'TEXT_NARRATIVE',
          quote: 'Mujhe abhi bhi bahut darr lagta hai aur kal mujhe phir se threaten kiya gaya.',
          timestamp: new Date().toISOString()
        }
      ],
      recommendations: [
        {
          recommendation_type: 'PROTECTION_ASSESSMENT',
          priority: 'HIGH',
          rationale: 'Elevated witness threat disclosed. Review police escort at residence.',
          confidence: 0.92
        },
        {
          recommendation_type: 'LEGAL_AID',
          priority: 'HIGH',
          rationale: 'Coordinate with DLSA for free panel advocate.',
          confidence: 0.94
        }
      ],
      human_review_required: true,
      human_review_status: 'PENDING',
      explanation: 'Current distress vulnerability score is 69/100 (HIGH, WORSENING), driven primarily by elevated signals in Threat Intimidation, Immediate Safety.',
      model_version: 'SVI_RULE_V1',
      calculated_at: new Date().toISOString(),
      disclaimer: 'Prototype decision-support screening model for authorized human review. Does not constitute an automated psychiatric or clinical diagnosis.'
    };

    return safeFetch<SVIAssessmentResult>(`/v1/svi/${caseId}/latest`, { method: 'GET' }, fallback);
  },

  async getSVITrend(caseId: number): Promise<SVITrendResult> {
    const fallback: SVITrendResult = {
      case_id: caseId,
      current_svi: 68.5,
      previous_svi: 52.0,
      change: 16.5,
      trend: 'ESCALATING',
      trajectory: [
        { date: 'Aug 10', score: 42.0, category: 'MODERATE' },
        { date: 'Aug 18', score: 52.0, category: 'HIGH' },
        { date: 'Aug 28', score: 68.5, category: 'HIGH' }
      ],
      escalating_alert: true
    };
    return safeFetch<SVITrendResult>(`/v1/svi/${caseId}/trend`, { method: 'GET' }, fallback);
  },

  async submitHumanReview(
    assessmentId: string,
    review: {
      action: 'ACCEPT' | 'ADJUST_PRIORITY' | 'FLAG_REVIEW';
      reviewer_name: string;
      reviewer_role?: string;
      adjusted_risk_level?: string;
      adjusted_svi_score?: number;
      professional_notes: string;
    }
  ): Promise<any> {
    return safeFetch(`/v1/svi/${assessmentId}/human-review`, {
      method: 'POST',
      body: JSON.stringify(review)
    });
  },

  async simulateScenario(scenarioId: string, customText?: string): Promise<any> {
    return safeFetch('/v1/svi/simulate', {
      method: 'POST',
      body: JSON.stringify({ scenario_id: scenarioId, custom_text: customText })
    });
  }
};
