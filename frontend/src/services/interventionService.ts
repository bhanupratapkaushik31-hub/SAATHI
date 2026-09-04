import { safeFetch } from './apiClient';
import { MOCK_INTERVENTIONS } from '../mock/mockInterventions';
import type { ExtendedIntervention } from '../mock/mockInterventions';

let localInterventions: ExtendedIntervention[] = [...MOCK_INTERVENTIONS];

export const interventionService = {
  async getInterventions(): Promise<ExtendedIntervention[]> {
    return safeFetch<ExtendedIntervention[]>('/interventions', { method: 'GET' }, localInterventions);
  },

  async updateInterventionStatus(
    id: number,
    status: 'NEW' | 'ASSIGNED' | 'ACKNOWLEDGED' | 'IN_PROGRESS' | 'RESOLVED' | 'FOLLOW_UP_DUE' | 'ESCALATED',
    resolutionNotes?: string,
    author = 'Authorized Officer'
  ): Promise<ExtendedIntervention> {
    const item = localInterventions.find(i => i.id === id);
    if (item) {
      item.status = status;
      if (resolutionNotes) {
        item.resolution_notes = resolutionNotes;
        item.notes_history.push({
          author,
          note: resolutionNotes,
          timestamp: new Date().toLocaleString()
        });
      }
      if (status === 'RESOLVED') {
        item.resolved_at = new Date().toISOString();
        item.urgency_hours_remaining = 0;
      }
    }

    return safeFetch<ExtendedIntervention>(
      `/interventions/${id}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status, resolution_notes: resolutionNotes })
      },
      item || localInterventions[0]
    );
  },

  async assignIntervention(
    id: number,
    assignedTo: string,
    department?: string
  ): Promise<ExtendedIntervention> {
    const item = localInterventions.find(i => i.id === id);
    if (item) {
      item.assigned_to = assignedTo;
      if (department) item.department = department;
      item.status = 'ASSIGNED';
      item.notes_history.push({
        author: 'Supervisor',
        note: `Assigned to ${assignedTo} (${department || item.department})`,
        timestamp: new Date().toLocaleString()
      });
    }

    return safeFetch<ExtendedIntervention>(
      `/interventions/${id}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ assigned_to: assignedTo, department, status: 'ASSIGNED' })
      },
      item || localInterventions[0]
    );
  },

  async reassessAfterIntervention(interventionId: number): Promise<{
    status: string;
    previous_score: number;
    new_score: number;
    risk_category: string;
    direction: string;
    stabilization_confirmed: boolean;
  }> {
    const fallback = {
      status: 'STABILIZED',
      previous_score: 78.5,
      new_score: 38.0,
      risk_category: 'LOW',
      direction: 'IMPROVING',
      stabilization_confirmed: true
    };

    return safeFetch<{
      status: string;
      previous_score: number;
      new_score: number;
      risk_category: string;
      direction: string;
      stabilization_confirmed: boolean;
    }>(`/interventions/${interventionId}/reassess`, { method: 'POST' }, fallback);
  }
};
