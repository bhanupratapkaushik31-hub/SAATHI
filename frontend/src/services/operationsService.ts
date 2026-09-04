export interface CommandCenterKPIs {
  critical_cases: number;
  urgent_cases: number;
  cases_needing_review: number;
  rapidly_escalating: number;
  missed_followups: number;
  overdue_interventions: number;
  unresolved_alerts: number;
  total_active_cases: number;
}

export interface OperationalQueueItem {
  case_id: number;
  case_number: string;
  anonymized_name: string;
  district: string;
  priority: 'P1_CRITICAL' | 'P2_URGENT' | 'P3_PRIORITY' | 'P4_ROUTINE';
  priority_reason: string;
  current_svi: number;
  early_warning_score: number;
  trend: 'IMPROVING' | 'STABLE' | 'WORSENING' | 'VOLATILE';
  velocity: 'LOW' | 'MODERATE' | 'HIGH' | 'RAPID';
  top_risk_driver: string;
  assigned_person?: string | null;
  primary_department: string;
  active_interventions_count: number;
  sla_time_remaining_hours: number;
  sla_overdue: boolean;
  last_interaction_at: string;
}

export interface CasePriorityUpdateIn {
  adjusted_priority: 'P1_CRITICAL' | 'P2_URGENT' | 'P3_PRIORITY' | 'P4_ROUTINE';
  reviewer_name: string;
  justification: string;
}

export interface CaseAssignIn {
  counsellor_id?: number | null;
  counsellor_name?: string | null;
  department?: string;
  reason?: string;
}

export interface CaseHandoffIn {
  to_department: string;
  to_user_name?: string | null;
  priority?: string;
  reason: string;
}

export interface FollowUpCreateIn {
  scheduled_date?: string | null;
  channel?: string;
  purpose?: string;
  assigned_to?: string | null;
  notes?: string | null;
}

export interface CaseClosureIn {
  closure_reason: string;
  reviewer_name: string;
  closure_notes: string;
}

export interface CaseReopenIn {
  reopened_by: string;
  reason: string;
}

export interface CaseNoteCreateIn {
  author_name: string;
  note_type?: string;
  content: string;
  is_sensitive?: boolean;
}

export interface CaseNoteOut {
  id: number;
  case_id: number;
  author_name: string;
  author_role: string;
  note_type: string;
  content: string;
  created_at: string;
}

export interface WorkloadAnalyticsOut {
  district: string;
  department: string;
  active_cases: number;
  capacity_limit: number;
  utilization_pct: number;
  is_resource_pressure: boolean;
  alert_message?: string | null;
}

const API_BASE = '/api/v1/operations';

export const operationsService = {
  async getKPIs(district?: string): Promise<CommandCenterKPIs> {
    try {
      const url = district ? `${API_BASE}/analytics?district=${district}` : `${API_BASE}/analytics`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      return await res.json();
    } catch {
      return {
        critical_cases: 3,
        urgent_cases: 7,
        cases_needing_review: 5,
        rapidly_escalating: 2,
        missed_followups: 2,
        overdue_interventions: 1,
        unresolved_alerts: 4,
        total_active_cases: 12
      };
    }
  },

  async getQueue(params?: {
    priority?: string;
    trend?: string;
    intervention_status?: string;
    district?: string;
  }): Promise<OperationalQueueItem[]> {
    try {
      const query = new URLSearchParams();
      if (params?.priority && params.priority !== 'ALL') query.append('priority', params.priority);
      if (params?.trend && params.trend !== 'ALL') query.append('trend', params.trend);
      if (params?.intervention_status && params.intervention_status !== 'ALL') query.append('intervention_status', params.intervention_status);
      if (params?.district && params.district !== 'ALL') query.append('district', params.district);

      const res = await fetch(`${API_BASE}/queue?${query.toString()}`);
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      return await res.json();
    } catch {
      return [
        {
          case_id: 4,
          case_number: 'CASE-1042',
          anonymized_name: 'Anjali D.',
          district: 'Varanasi',
          priority: 'P1_CRITICAL',
          priority_reason: 'Priority generated from configured safety rule: active threat & rapid escalation.',
          current_svi: 82.0,
          early_warning_score: 91.0,
          trend: 'WORSENING',
          velocity: 'RAPID',
          top_risk_driver: 'Immediate Safety',
          assigned_person: 'Dr. Sunita Sharma',
          primary_department: 'COUNSELLING',
          active_interventions_count: 2,
          sla_time_remaining_hours: 1.5,
          sla_overdue: false,
          last_interaction_at: new Date().toISOString()
        }
      ];
    }
  },

  async assignCase(caseId: number, data: CaseAssignIn): Promise<any> {
    const res = await fetch(`${API_BASE}/cases/${caseId}/assign`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return res.json();
  },

  async handoffCase(caseId: number, data: CaseHandoffIn): Promise<any> {
    const res = await fetch(`${API_BASE}/cases/${caseId}/handoff`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return res.json();
  },

  async overridePriority(caseId: number, data: CasePriorityUpdateIn): Promise<any> {
    const res = await fetch(`${API_BASE}/cases/${caseId}/priority`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return res.json();
  },

  async scheduleFollowup(caseId: number, data: FollowUpCreateIn): Promise<any> {
    const res = await fetch(`${API_BASE}/cases/${caseId}/followup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return res.json();
  },

  async closeCase(caseId: number, data: CaseClosureIn): Promise<any> {
    const res = await fetch(`${API_BASE}/cases/${caseId}/close`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return res.json();
  },

  async reopenCase(caseId: number, data: CaseReopenIn): Promise<any> {
    const res = await fetch(`${API_BASE}/cases/${caseId}/reopen`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return res.json();
  },

  async addNote(caseId: number, data: CaseNoteCreateIn): Promise<CaseNoteOut> {
    const res = await fetch(`${API_BASE}/cases/${caseId}/notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return res.json();
  },

  async getNotes(caseId: number): Promise<CaseNoteOut[]> {
    try {
      const res = await fetch(`${API_BASE}/cases/${caseId}/notes`);
      if (!res.ok) return [];
      return await res.json();
    } catch {
      return [];
    }
  },

  async getWorkload(district?: string): Promise<WorkloadAnalyticsOut[]> {
    try {
      const url = district ? `${API_BASE}/workload?district=${district}` : `${API_BASE}/workload`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      return await res.json();
    } catch {
      return [
        {
          district: 'Varanasi',
          department: 'COUNSELLING',
          active_cases: 12,
          capacity_limit: 15,
          utilization_pct: 80.0,
          is_resource_pressure: false
        }
      ];
    }
  }
};
