import { safeFetch } from './apiClient';
import type { CaseSummary, CaseDetailOut, TrajectoryResponse, ExplainabilityResponse } from '../types';
import { MOCK_CASES, MOCK_CASE_DETAILS } from '../mock/mockCases';
import { MOCK_TRAJECTORIES, MOCK_EXPLANATIONS } from '../mock/mockTrajectory';

export const caseService = {
  async getCases(riskCategory?: string, isEscalating?: boolean): Promise<CaseSummary[]> {
    let url = '/cases';
    const params = new URLSearchParams();
    if (riskCategory) params.append('risk_category', riskCategory);
    if (isEscalating !== undefined) params.append('is_escalating', String(isEscalating));
    if (params.toString()) url += `?${params.toString()}`;

    let filtered = [...MOCK_CASES];
    if (riskCategory) {
      filtered = filtered.filter(c => c.latest_risk === riskCategory);
    }
    if (isEscalating !== undefined) {
      filtered = filtered.filter(c => c.is_escalating === isEscalating);
    }

    return safeFetch<CaseSummary[]>(url, { method: 'GET' }, filtered);
  },

  async getCaseDetail(caseId: number): Promise<CaseDetailOut> {
    const fallback = MOCK_CASE_DETAILS[caseId] || {
      ...MOCK_CASES.find(c => c.id === caseId) || MOCK_CASES[0],
      fir_number: 'FIR-201/2024 (SC/ST PoA Act & IPC)',
      police_station: 'Central Police Station',
      protective_factors: ['Assigned DLSA Legal Aid Counsel', 'Family support network'],
      timeline_events: [
        {
          event_type: 'INTAKE',
          title: 'Initial Registration',
          description: 'Case registered via Helpline 14566.',
          date: '2024-03-10'
        }
      ],
      active_interventions: [],
      completeness_pct: 85
    };

    return safeFetch<CaseDetailOut>(`/cases/${caseId}`, { method: 'GET' }, fallback);
  },

  async getCaseTrajectory(caseId: number): Promise<TrajectoryResponse> {
    const fallback = MOCK_TRAJECTORIES[caseId] || {
      case_id: caseId,
      case_number: `CASE-${caseId}`,
      current_score: 48.0,
      current_category: 'MODERATE',
      direction: 'STABLE',
      is_escalating_watch: false,
      trajectory: [
        { session_number: 1, date: 'Day 1', score: 45.0, category: 'MODERATE', direction: 'STABLE' },
        { session_number: 2, date: 'Day 7', score: 48.0, category: 'MODERATE', direction: 'STABLE' }
      ]
    };

    return safeFetch<TrajectoryResponse>(`/cases/${caseId}/trajectory`, { method: 'GET' }, fallback);
  },

  async getCaseExplanation(caseId: number): Promise<ExplainabilityResponse> {
    const fallback = MOCK_EXPLANATIONS[caseId] || MOCK_EXPLANATIONS[4];
    return safeFetch<ExplainabilityResponse>(`/cases/${caseId}/explanation`, { method: 'GET' }, fallback);
  }
};
