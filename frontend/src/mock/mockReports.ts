import type { ReportItem } from '../types';

export const MOCK_REPORTS: ReportItem[] = [
  {
    id: 'rep-01',
    title: 'Daily Distress & Escalation Executive Summary',
    type: 'DAILY',
    generatedAt: '2024-04-18 06:00 AM',
    period: 'Past 24 Hours',
    jurisdiction: 'National Command (All States)',
    totalCases: 1695,
    criticalCases: 194,
    avgSviScore: 56.8,
    slaAdherencePct: 92.4,
    summary: 'Identified 18 new escalation events nationally. 16 critical alerts acknowledged within the 4-hour SLA. Highest distress density observed in Eastern UP and Northern Bihar corridors.'
  },
  {
    id: 'rep-02',
    title: 'Varanasi District Weekly Protection & Triage Audit',
    type: 'DISTRICT',
    generatedAt: '2024-04-17 08:30 PM',
    period: '10 Apr 2024 - 17 Apr 2024',
    jurisdiction: 'District Varanasi, Uttar Pradesh',
    totalCases: 42,
    criticalCases: 6,
    avgSviScore: 64.2,
    slaAdherencePct: 94.8,
    summary: '42 monitored cases. 6 critical cases with trial dates within 14 days. 14 witness protection checks dispatched. Mean response time reduced to 3.8 hours.'
  },
  {
    id: 'rep-03',
    title: 'Uttar Pradesh State Multi-Agency Interventions Log',
    type: 'STATE',
    generatedAt: '2024-04-15 09:00 AM',
    period: '01 Apr 2024 - 15 Apr 2024',
    jurisdiction: 'State of Uttar Pradesh (75 Districts)',
    totalCases: 486,
    criticalCases: 58,
    avgSviScore: 58.6,
    slaAdherencePct: 93.5,
    summary: '43 pending interventions across DLSA, Police Cells, and Health departments. 112 counselling sessions completed via Tele-MANAS integration.'
  },
  {
    id: 'rep-04',
    title: 'Monthly Demand Forecast & Resource Deployment Review',
    type: 'MONTHLY',
    generatedAt: '2024-04-01 10:00 AM',
    period: 'March 2024',
    jurisdiction: 'National Overview',
    totalCases: 1620,
    criticalCases: 180,
    avgSviScore: 55.4,
    slaAdherencePct: 91.8,
    summary: 'Predictive workload model projected 120 additional clinical hours needed in high-caseload districts. Legal aid deployment matched 98% of high-risk witness cases.'
  }
];
