import { safeFetch } from './apiClient';
import type { AuthorityDashboardStats, CounsellorDashboardStats } from '../types';
import { MOCK_DISTRICTS, MOCK_STATES } from '../mock/mockDistricts';
import type { DistrictDetailedInfo, StateSummaryInfo } from '../mock/mockDistricts';

export const analyticsService = {
  async getCounsellorStats(): Promise<CounsellorDashboardStats> {
    const fallback: CounsellorDashboardStats = {
      active_cases: 42,
      critical_cases: 6,
      high_cases: 14,
      moderate_cases: 15,
      escalating_cases: 4,
      pending_follow_ups: 8,
      unacknowledged_alerts: 2
    };

    return safeFetch<CounsellorDashboardStats>('/dashboard/counsellor', { method: 'GET' }, fallback);
  },

  async getAuthorityStats(level: 'district' | 'state' | 'national' = 'district'): Promise<AuthorityDashboardStats> {
    const totalCases = level === 'national' ? 1695 : level === 'state' ? 486 : 42;
    const escalating = level === 'national' ? 18 : level === 'state' ? 8 : 4;
    const backlog = level === 'national' ? 48 : level === 'state' ? 14 : 3;

    const fallback: AuthorityDashboardStats = {
      total_cases: totalCases,
      risk_distribution: {
        LOW: Math.round(totalCases * 0.22),
        MODERATE: Math.round(totalCases * 0.42),
        HIGH: Math.round(totalCases * 0.26),
        CRITICAL: Math.round(totalCases * 0.10)
      },
      escalating_watch_count: escalating,
      avg_intervention_response_hours: 3.8,
      support_backlog_count: backlog,
      district_comparison: MOCK_DISTRICTS,
      demand_forecast: [
        { support_type: 'Trauma Counselling', current_demand: 28, projected_7d: 36, projected_14d: 44, urgency_level: 'HIGH' },
        { support_type: 'Witness Protection Verification', current_demand: 14, projected_7d: 21, projected_14d: 26, urgency_level: 'HIGH' },
        { support_type: 'DLSA Legal Aid Filing', current_demand: 18, projected_7d: 22, projected_14d: 25, urgency_level: 'MODERATE' },
        { support_type: 'Relocation & Interim Shelter', current_demand: 5, projected_7d: 7, projected_14d: 8, urgency_level: 'MODERATE' },
        { support_type: 'Compensation Disbursal Review', current_demand: 12, projected_7d: 15, projected_14d: 18, urgency_level: 'LOW' }
      ]
    };

    return safeFetch<AuthorityDashboardStats>(`/dashboard/authority?level=${level}`, { method: 'GET' }, fallback);
  },

  getDistrictDetailedInfo(districtName = 'Varanasi'): DistrictDetailedInfo {
    const found = MOCK_DISTRICTS.find(d => d.district_name.toLowerCase() === districtName.toLowerCase());
    return found || MOCK_DISTRICTS[0];
  },

  getAllDistricts(): DistrictDetailedInfo[] {
    return MOCK_DISTRICTS;
  },

  getAllStates(): StateSummaryInfo[] {
    return MOCK_STATES;
  }
};
