import { safeFetch } from './apiClient';

export interface MonitoringProfile {
  case_id: number;
  case_number: string;
  baseline_svi: number;
  latest_svi: number;
  previous_svi: number;
  lowest_svi: number;
  highest_svi: number;
  average_svi: number;
  assessment_count: number;
  last_assessment_at: string;
  last_contact_at: string;
  trend: 'IMPROVING' | 'STABLE' | 'WORSENING' | 'VOLATILE' | 'INSUFFICIENT_DATA';
  trend_confidence: number;
  velocity: 'LOW' | 'MODERATE' | 'HIGH' | 'RAPID';
  velocity_points_per_day: number;
  persistent_high_distress: boolean;
  early_warning_score: number;
  early_warning_category: 'GREEN' | 'WATCH' | 'ELEVATED' | 'URGENT';
  operational_priority: 'P1_CRITICAL' | 'P2_URGENT' | 'P3_PRIORITY' | 'P4_ROUTINE';
  missed_checkins_count: number;
  consecutive_missed_checkins: number;
  next_scheduled_checkin?: string;
  monitoring_consent_active: boolean;
  disclaimer: string;
}

export interface TrajectoryPointDetail {
  date: string;
  timestamp: string;
  svi_score: number;
  early_warning_score: number;
  risk_level: string;
  early_warning_category: string;
  velocity: string;
  event?: string;
  dimension_snapshot?: Record<string, number>;
}

export interface WhatNeedsAttentionItem {
  rank: number;
  title: string;
  description: string;
  severity: 'RED' | 'ORANGE' | 'YELLOW' | 'GREEN';
  dimension?: string;
}

export interface WhatChangedResult {
  case_id: number;
  current_svi: number;
  previous_svi: number;
  svi_delta: number;
  time_interval_days: number;
  velocity: string;
  trend: string;
  dimension_changes: Array<{
    dimension: string;
    previous_score: number;
    current_score: number;
    delta: number;
  }>;
  new_threats_reported: boolean;
  support_deteriorated: boolean;
  safety_concern_escalated: boolean;
  top_3_attention_items: WhatNeedsAttentionItem[];
}

export interface EarlyWarningResult {
  case_id: number;
  current_svi: number;
  risk_level: string;
  early_warning_score: number;
  early_warning_category: 'GREEN' | 'WATCH' | 'ELEVATED' | 'URGENT';
  trend: string;
  velocity: string;
  confidence: number;
  drivers: string[];
  human_review_required: boolean;
  operational_priority: string;
  recommended_follow_up_window: string;
  safety_override_triggered: boolean;
  disclaimer: string;
}

export interface DimensionTrajectory {
  dimension_name: string;
  weight: number;
  history: Array<{ date: string; score: number }>;
  net_change: number;
}

export interface AlertEvent {
  id: number;
  case_id: number;
  case_number?: string;
  alert_type: string;
  severity: string;
  priority: string;
  title: string;
  description: string;
  reason?: string;
  is_acknowledged: boolean;
  acknowledged_by?: string;
  acknowledged_at?: string;
  is_resolved: boolean;
  resolved_by?: string;
  resolved_at?: string;
  resolution_notes?: string;
  created_at: string;
}

export interface SimulationTrajectoryResult {
  scenario_id: string;
  title: string;
  total_days: number;
  days_progression: Array<{
    day: string;
    svi: number;
    ews: number;
    velocity: string;
    event: string;
    category: string;
    alert?: string | null;
  }>;
  final_early_warning: EarlyWarningResult;
  statutory_banner: string;
}

export const monitoringService = {
  async getMonitoringProfile(caseId: number): Promise<MonitoringProfile> {
    const fallback: MonitoringProfile = {
      case_id: caseId,
      case_number: `CASE-${caseId}`,
      baseline_svi: 42.0,
      latest_svi: 68.5,
      previous_svi: 52.0,
      lowest_svi: 38.0,
      highest_svi: 68.5,
      average_svi: 54.2,
      assessment_count: 4,
      last_assessment_at: new Date().toISOString(),
      last_contact_at: new Date().toISOString(),
      trend: 'WORSENING',
      trend_confidence: 0.88,
      velocity: 'RAPID',
      velocity_points_per_day: 2.35,
      persistent_high_distress: false,
      early_warning_score: 79.0,
      early_warning_category: 'ELEVATED',
      operational_priority: 'P1_CRITICAL',
      missed_checkins_count: 0,
      consecutive_missed_checkins: 0,
      next_scheduled_checkin: new Date(Date.now() + 86400000 * 2).toISOString(),
      monitoring_consent_active: true,
      disclaimer: 'AI-assisted dynamic monitoring & early-warning decision support.'
    };
    return safeFetch<MonitoringProfile>(`/v1/monitoring/${caseId}`, { method: 'GET' }, fallback);
  },

  async getDistressTimeline(caseId: number): Promise<TrajectoryPointDetail[]> {
    const fallback: TrajectoryPointDetail[] = [
      { date: 'Day 1', timestamp: new Date(Date.now() - 86400000 * 21).toISOString(), svi_score: 35.0, early_warning_score: 20.0, risk_level: 'MODERATE', early_warning_category: 'GREEN', velocity: 'LOW', event: 'Intake assessment registered' },
      { date: 'Day 7', timestamp: new Date(Date.now() - 86400000 * 14).toISOString(), svi_score: 42.0, early_warning_score: 32.0, risk_level: 'MODERATE', early_warning_category: 'GREEN', velocity: 'LOW', event: 'DLSA advocate assigned' },
      { date: 'Day 14', timestamp: new Date(Date.now() - 86400000 * 7).toISOString(), svi_score: 54.0, early_warning_score: 58.0, risk_level: 'HIGH', early_warning_category: 'WATCH', velocity: 'MODERATE', event: 'Threat disclosed near residence' },
      { date: 'Day 21', timestamp: new Date().toISOString(), svi_score: 68.5, early_warning_score: 79.0, risk_level: 'HIGH', early_warning_category: 'ELEVATED', velocity: 'RAPID', event: 'Impending witness summons escalation' }
    ];
    return safeFetch<TrajectoryPointDetail[]>(`/v1/monitoring/${caseId}/timeline`, { method: 'GET' }, fallback);
  },

  async getWhatChanged(caseId: number): Promise<WhatChangedResult> {
    const fallback: WhatChangedResult = {
      case_id: caseId,
      current_svi: 68.5,
      previous_svi: 52.0,
      svi_delta: 16.5,
      time_interval_days: 3.0,
      velocity: 'RAPID',
      trend: 'WORSENING',
      dimension_changes: [
        { dimension: 'THREAT_INTIMIDATION', previous_score: 55.0, current_score: 82.0, delta: 27.0 },
        { dimension: 'IMMEDIATE_SAFETY', previous_score: 50.0, current_score: 65.0, delta: 15.0 },
        { dimension: 'SUPPORT_AVAILABILITY', previous_score: 55.0, current_score: 35.0, delta: -20.0 },
        { dimension: 'EMOTIONAL_DISTRESS', previous_score: 60.0, current_score: 70.0, delta: 10.0 }
      ],
      new_threats_reported: true,
      support_deteriorated: true,
      safety_concern_escalated: false,
      top_3_attention_items: [
        { rank: 1, title: 'Witness Intimidation Surge (+27 pts)', description: 'Complainant reported direct verbal threat demanding FIR withdrawal.', severity: 'RED', dimension: 'THREAT_INTIMIDATION' },
        { rank: 2, title: 'Rapid Distress Acceleration (+16.5 pts)', description: 'Composite SVI increased from 52 to 68.5 over the last 3 days.', severity: 'ORANGE', dimension: 'SVI_COMPOSITE' },
        { rank: 3, title: 'Support Network Deficit (-20 pts)', description: 'Family emotional buffer reduced following community tension.', severity: 'ORANGE', dimension: 'SUPPORT_AVAILABILITY' }
      ]
    };
    return safeFetch<WhatChangedResult>(`/v1/monitoring/${caseId}/changes`, { method: 'GET' }, fallback);
  },

  async getEarlyWarning(caseId: number): Promise<EarlyWarningResult> {
    const fallback: EarlyWarningResult = {
      case_id: caseId,
      current_svi: 68.5,
      risk_level: 'HIGH',
      early_warning_score: 79.0,
      early_warning_category: 'ELEVATED',
      trend: 'WORSENING',
      velocity: 'RAPID',
      confidence: 0.88,
      drivers: [
        'SVI accelerated +16.5 points over recent 3-day window.',
        'Witness intimidation / threat subscore surged to 82/100.',
        'Reported support availability decreased by 20 points.'
      ],
      human_review_required: true,
      operational_priority: 'P1_CRITICAL',
      recommended_follow_up_window: 'Within 12–24 hours (Urgent Caseworker Outreach)',
      safety_override_triggered: false,
      disclaimer: 'Early escalation signal; requires human caseworker review. Does not diagnose psychiatric outcome.'
    };
    return safeFetch<EarlyWarningResult>(`/v1/monitoring/${caseId}/early-warning`, { method: 'GET' }, fallback);
  },

  async getDimensionTrajectories(caseId: number): Promise<DimensionTrajectory[]> {
    const fallback: DimensionTrajectory[] = [
      { dimension_name: 'IMMEDIATE_SAFETY', weight: 0.25, history: [{ date: 'Day 1', score: 25.0 }, { date: 'Day 7', score: 35.0 }, { date: 'Day 14', score: 50.0 }, { date: 'Day 21', score: 65.0 }], net_change: 40.0 },
      { dimension_name: 'THREAT_INTIMIDATION', weight: 0.15, history: [{ date: 'Day 1', score: 30.0 }, { date: 'Day 7', score: 40.0 }, { date: 'Day 14', score: 55.0 }, { date: 'Day 21', score: 82.0 }], net_change: 52.0 },
      { dimension_name: 'EMOTIONAL_DISTRESS', weight: 0.15, history: [{ date: 'Day 1', score: 40.0 }, { date: 'Day 7', score: 45.0 }, { date: 'Day 14', score: 60.0 }, { date: 'Day 21', score: 70.0 }], net_change: 30.0 },
      { dimension_name: 'SUPPORT_AVAILABILITY', weight: 0.05, history: [{ date: 'Day 1', score: 75.0 }, { date: 'Day 7', score: 65.0 }, { date: 'Day 14', score: 55.0 }, { date: 'Day 21', score: 35.0 }], net_change: -40.0 }
    ];
    return safeFetch<DimensionTrajectory[]>(`/v1/monitoring/${caseId}/dimensions`, { method: 'GET' }, fallback);
  },

  async recordCheckin(caseId: number, checkin: { channel?: string; responses?: any[]; text_narrative?: string; notes?: string }): Promise<any> {
    return safeFetch(`/v1/monitoring/${caseId}/checkin`, {
      method: 'POST',
      body: JSON.stringify({ case_id: caseId, ...checkin })
    });
  },

  async getMonitoringAlerts(caseId?: number, severity?: string): Promise<AlertEvent[]> {
    let url = '/v1/monitoring/alerts';
    const params = new URLSearchParams();
    if (caseId) params.append('case_id', caseId.toString());
    if (severity) params.append('severity', severity);
    if (params.toString()) url += `?${params.toString()}`;
    return safeFetch<AlertEvent[]>(url, { method: 'GET' }, []);
  },

  async acknowledgeAlert(alertId: number, officer: string = 'Duty Counsellor'): Promise<AlertEvent> {
    return safeFetch<AlertEvent>(`/v1/monitoring/alerts/${alertId}/acknowledge?acknowledged_by=${encodeURIComponent(officer)}`, {
      method: 'POST'
    });
  },

  async resolveAlert(alertId: number, notes: string): Promise<AlertEvent> {
    return safeFetch<AlertEvent>(`/v1/monitoring/alerts/${alertId}/resolve`, {
      method: 'POST',
      body: JSON.stringify({ resolved_by: 'Duty Counsellor', resolution_notes: notes })
    });
  },

  async simulateDynamicTrajectory(scenarioId: string = 'DEMO_14_DAYS'): Promise<SimulationTrajectoryResult> {
    return safeFetch<SimulationTrajectoryResult>(`/v1/monitoring/simulate-trajectory?scenario_id=${scenarioId}`, {
      method: 'POST'
    });
  }
};
