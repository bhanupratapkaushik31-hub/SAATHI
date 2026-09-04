import type { AlertOut } from '../types';

export interface DetailedAlertItem extends AlertOut {
  district: string;
  risk_level: 'CRITICAL' | 'HIGH' | 'MODERATE' | 'LOW';
  alert_type: 'CRITICAL' | 'HIGH' | 'ESCALATION' | 'FOLLOW_UP_DUE' | 'MISSED_CHECK_IN' | 'PROTECTION_CONCERN' | 'COUNSELLING_REQUIRED';
  indicators: string[];
  recommended_actions: string[];
}

export const MOCK_ALERTS: DetailedAlertItem[] = [
  {
    id: 1,
    case_id: 4,
    case_number: 'CASE-20481',
    district: 'Varanasi',
    priority: 'RED',
    risk_level: 'CRITICAL',
    alert_type: 'ESCALATION',
    title: 'Rapid Distress Escalation & Witness Coercion Detected',
    description: 'Complainant reports direct intimidation 48h prior to Special Court hearing. SVI increased by +12.5 pts to 78.5 (CRITICAL).',
    indicators: ['Fear of retaliation', 'Direct verbal threats', 'Acute sleep disturbance', 'Isolation risk'],
    recommended_actions: ['Immediate Counsellor review within 4h', 'District Protection Officer safety assessment', 'Police security check at residence'],
    is_escalating: true,
    is_acknowledged: false,
    created_at: '2024-04-18 10:18 AM'
  },
  {
    id: 2,
    case_id: 3,
    case_number: 'CASE-10303',
    district: 'Varanasi',
    priority: 'ORANGE',
    risk_level: 'HIGH',
    alert_type: 'PROTECTION_CONCERN',
    title: 'Social Boycott & Resource Deprivation Alert',
    description: 'Complainant reports denial of village community water source access and informal boycott enforcement.',
    indicators: ['Essential resource denial', 'Social isolation', 'Moderate somatic anxiety'],
    recommended_actions: ['Sub-Divisional Magistrate notification', 'DLSA emergency mediation support'],
    is_escalating: false,
    is_acknowledged: false,
    created_at: '2024-04-17 04:30 PM'
  },
  {
    id: 3,
    case_id: 6,
    case_number: 'CASE-40621',
    district: 'Jaipur',
    priority: 'ORANGE',
    risk_level: 'HIGH',
    alert_type: 'ESCALATION',
    title: 'Consecutive Distress Increase Watch',
    description: 'Distress index trend shows steady rise across 3 consecutive weekly check-ins.',
    indicators: ['Workplace hostility', 'Delayed police action', 'Worsening depressive affect'],
    recommended_actions: ['Schedule clinical trauma counselling session', 'Expedite investigation follow-up'],
    is_escalating: true,
    is_acknowledged: true,
    acknowledged_by: 'Counsellor P. Verma',
    created_at: '2024-04-18 09:00 AM'
  },
  {
    id: 4,
    case_id: 2,
    case_number: 'CASE-10202',
    district: 'Lucknow',
    priority: 'YELLOW',
    risk_level: 'MODERATE',
    alert_type: 'FOLLOW_UP_DUE',
    title: 'Routine 14-Day Check-in Due',
    description: 'Complainant has not completed standard bi-weekly check-in; IVRS callback scheduled.',
    indicators: ['Routine follow-up interval reached'],
    recommended_actions: ['Dispatch automated IVRS reminder call', 'Contact assigned community liaison'],
    is_escalating: false,
    is_acknowledged: false,
    created_at: '2024-04-18 08:15 AM'
  },
  {
    id: 5,
    case_id: 5,
    case_number: 'CASE-30512',
    district: 'Patna',
    priority: 'GREEN',
    risk_level: 'MODERATE',
    alert_type: 'COUNSELLING_REQUIRED',
    title: 'Post-Relief Rehabilitation Intake',
    description: 'First installment of government compensation disbursed; trauma counselling intake required.',
    indicators: ['Financial relief disbursed', 'Psychological stabilization pending'],
    recommended_actions: ['Assign District Social Welfare counsellor'],
    is_escalating: false,
    is_acknowledged: true,
    acknowledged_by: 'Counsellor A. Sinha',
    created_at: '2024-04-16 02:45 PM'
  }
];
