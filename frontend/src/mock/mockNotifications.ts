import type { NotificationItem } from '../types';

export const MOCK_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'n-1',
    title: 'RED ALERT: Rapid Distress Escalation',
    message: 'Case #CASE-20481 (Varanasi) has escalated to SVI 78.5 (CRITICAL). Urgent witness protection review required.',
    priority: 'CRITICAL',
    timestamp: '10 minutes ago',
    isRead: false,
    caseNumber: 'CASE-20481',
    category: 'ALERT'
  },
  {
    id: 'n-2',
    title: 'Intervention SLA Warning (2h Remaining)',
    message: 'Witness protection assessment for CASE-20481 has 2.5 hours remaining against 4-hour statutory target.',
    priority: 'HIGH',
    timestamp: '25 minutes ago',
    isRead: false,
    caseNumber: 'CASE-20481',
    category: 'INTERVENTION'
  },
  {
    id: 'n-3',
    title: 'New Check-in Received via Hindi Voice',
    message: 'Complainant Anonymized C submitted check-in. Indicators detected: Social boycott & water denial.',
    priority: 'MEDIUM',
    timestamp: '1 hour ago',
    isRead: true,
    caseNumber: 'CASE-10303',
    category: 'FOLLOW_UP'
  },
  {
    id: 'n-4',
    title: 'Intervention Completed: Civil Hospital',
    message: 'Medical support marked RESOLVED for CASE-10202 (Lucknow) by Dr. Vivek Saxena.',
    priority: 'INFO',
    timestamp: '3 hours ago',
    isRead: true,
    caseNumber: 'CASE-10202',
    category: 'SYSTEM'
  },
  {
    id: 'n-5',
    title: 'State Weekly Summary Ready',
    message: 'Uttar Pradesh state aggregated distress bulletin and district demand forecast generated.',
    priority: 'INFO',
    timestamp: '5 hours ago',
    isRead: true,
    category: 'SYSTEM'
  }
];
