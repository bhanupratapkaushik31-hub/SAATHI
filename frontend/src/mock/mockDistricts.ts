import type { DistrictMetric } from '../types';

export interface DistrictDetailedInfo extends DistrictMetric {
  state: string;
  active_officers: number;
  counselling_pending: number;
  protection_pending: number;
  avg_svi: number;
  risk_distribution: {
    LOW: number;
    MODERATE: number;
    HIGH: number;
    CRITICAL: number;
  };
  monthly_trend: Array<{ month: string; cases: number; avg_svi: number }>;
}

export const MOCK_DISTRICTS: DistrictDetailedInfo[] = [
  {
    district_name: 'Varanasi',
    state: 'Uttar Pradesh',
    total_cases: 42,
    critical_count: 6,
    high_count: 14,
    moderate_count: 15,
    low_count: 7,
    escalating_count: 4,
    mean_response_hours: 3.8,
    active_officers: 12,
    counselling_pending: 5,
    protection_pending: 3,
    avg_svi: 64.2,
    risk_distribution: { LOW: 7, MODERATE: 15, HIGH: 14, CRITICAL: 6 },
    monthly_trend: [
      { month: 'Jan', cases: 28, avg_svi: 52.0 },
      { month: 'Feb', cases: 34, avg_svi: 56.4 },
      { month: 'Mar', cases: 39, avg_svi: 61.2 },
      { month: 'Apr', cases: 42, avg_svi: 64.2 }
    ]
  },
  {
    district_name: 'Lucknow',
    state: 'Uttar Pradesh',
    total_cases: 38,
    critical_count: 3,
    high_count: 9,
    moderate_count: 18,
    low_count: 8,
    escalating_count: 2,
    mean_response_hours: 4.1,
    active_officers: 16,
    counselling_pending: 3,
    protection_pending: 1,
    avg_svi: 52.8,
    risk_distribution: { LOW: 8, MODERATE: 18, HIGH: 9, CRITICAL: 3 },
    monthly_trend: [
      { month: 'Jan', cases: 30, avg_svi: 48.0 },
      { month: 'Feb', cases: 32, avg_svi: 50.1 },
      { month: 'Mar', cases: 35, avg_svi: 51.9 },
      { month: 'Apr', cases: 38, avg_svi: 52.8 }
    ]
  },
  {
    district_name: 'Prayagraj',
    state: 'Uttar Pradesh',
    total_cases: 29,
    critical_count: 2,
    high_count: 7,
    moderate_count: 12,
    low_count: 8,
    escalating_count: 1,
    mean_response_hours: 4.5,
    active_officers: 9,
    counselling_pending: 2,
    protection_pending: 1,
    avg_svi: 49.6,
    risk_distribution: { LOW: 8, MODERATE: 12, HIGH: 7, CRITICAL: 2 },
    monthly_trend: [
      { month: 'Jan', cases: 22, avg_svi: 45.0 },
      { month: 'Feb', cases: 25, avg_svi: 47.3 },
      { month: 'Mar', cases: 27, avg_svi: 48.5 },
      { month: 'Apr', cases: 29, avg_svi: 49.6 }
    ]
  },
  {
    district_name: 'Patna',
    state: 'Bihar',
    total_cases: 35,
    critical_count: 4,
    high_count: 11,
    moderate_count: 13,
    low_count: 7,
    escalating_count: 3,
    mean_response_hours: 4.9,
    active_officers: 11,
    counselling_pending: 4,
    protection_pending: 2,
    avg_svi: 58.4,
    risk_distribution: { LOW: 7, MODERATE: 13, HIGH: 11, CRITICAL: 4 },
    monthly_trend: [
      { month: 'Jan', cases: 24, avg_svi: 50.2 },
      { month: 'Feb', cases: 28, avg_svi: 54.0 },
      { month: 'Mar', cases: 31, avg_svi: 56.5 },
      { month: 'Apr', cases: 35, avg_svi: 58.4 }
    ]
  },
  {
    district_name: 'Jaipur',
    state: 'Rajasthan',
    total_cases: 31,
    critical_count: 3,
    high_count: 8,
    moderate_count: 14,
    low_count: 6,
    escalating_count: 2,
    mean_response_hours: 3.9,
    active_officers: 14,
    counselling_pending: 2,
    protection_pending: 2,
    avg_svi: 55.1,
    risk_distribution: { LOW: 6, MODERATE: 14, HIGH: 8, CRITICAL: 3 },
    monthly_trend: [
      { month: 'Jan', cases: 20, avg_svi: 48.9 },
      { month: 'Feb', cases: 24, avg_svi: 51.5 },
      { month: 'Mar', cases: 28, avg_svi: 53.8 },
      { month: 'Apr', cases: 31, avg_svi: 55.1 }
    ]
  }
];

export interface StateSummaryInfo {
  state_name: string;
  total_districts: number;
  active_cases: number;
  critical_cases: number;
  high_cases: number;
  average_svi: number;
  escalation_rate_pct: number;
  pending_interventions: number;
  sla_compliance_pct: number;
}

export const MOCK_STATES: StateSummaryInfo[] = [
  {
    state_name: 'Uttar Pradesh',
    total_districts: 75,
    active_cases: 486,
    critical_cases: 58,
    high_cases: 162,
    average_svi: 58.6,
    escalation_rate_pct: 12.4,
    pending_interventions: 43,
    sla_compliance_pct: 93.5
  },
  {
    state_name: 'Bihar',
    total_districts: 38,
    active_cases: 312,
    critical_cases: 41,
    high_cases: 104,
    average_svi: 59.2,
    escalation_rate_pct: 14.1,
    pending_interventions: 31,
    sla_compliance_pct: 89.2
  },
  {
    state_name: 'Rajasthan',
    total_districts: 50,
    active_cases: 294,
    critical_cases: 32,
    high_cases: 98,
    average_svi: 54.7,
    escalation_rate_pct: 9.8,
    pending_interventions: 22,
    sla_compliance_pct: 94.8
  },
  {
    state_name: 'Madhya Pradesh',
    total_districts: 55,
    active_cases: 338,
    critical_cases: 39,
    high_cases: 112,
    average_svi: 56.3,
    escalation_rate_pct: 11.2,
    pending_interventions: 28,
    sla_compliance_pct: 91.0
  },
  {
    state_name: 'Maharashtra',
    total_districts: 36,
    active_cases: 265,
    critical_cases: 24,
    high_cases: 81,
    average_svi: 49.5,
    escalation_rate_pct: 8.5,
    pending_interventions: 18,
    sla_compliance_pct: 96.2
  }
];
