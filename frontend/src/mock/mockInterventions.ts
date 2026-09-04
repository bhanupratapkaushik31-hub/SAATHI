import type { InterventionOut } from '../types';

export interface ExtendedIntervention extends InterventionOut {
  district: string;
  department: string;
  contact_person: string;
  urgency_hours_remaining: number;
  notes_history: Array<{ author: string; note: string; timestamp: string }>;
}

export const MOCK_INTERVENTIONS: ExtendedIntervention[] = [
  {
    id: 1,
    case_id: 4,
    case_number: 'CASE-20481',
    district: 'Varanasi',
    support_type: 'SAFETY_PROTECTION',
    status: 'NEW',
    department: 'District Police / Witness Protection Cell',
    assigned_to: 'Inspector S. Yadav (Varanasi)',
    contact_person: 'SP City Office, Varanasi (+91 94544 00000)',
    sla_target_hours: 4,
    urgency_hours_remaining: 2.5,
    created_at: '2024-04-18 10:15',
    notes_history: [
      {
        author: 'System Auto-Triage',
        note: 'Escalation watch triggered due to reported intimidation ahead of court hearing. SLA 4h assigned.',
        timestamp: '2024-04-18 10:15'
      }
    ]
  },
  {
    id: 2,
    case_id: 4,
    case_number: 'CASE-20481',
    district: 'Varanasi',
    support_type: 'COUNSELLING',
    status: 'ASSIGNED',
    department: 'District Mental Health Program / Tele-MANAS',
    assigned_to: 'Dr. Sunita Sharma (Trauma Specialist)',
    contact_person: 'DMHP Cell, Kabir Chaura Hospital (+91 542 221000)',
    sla_target_hours: 12,
    urgency_hours_remaining: 8.0,
    created_at: '2024-04-18 10:20',
    notes_history: [
      {
        author: 'Duty Counsellor Desk',
        note: 'High insomnia and somatic fear reported. Assigned for immediate telephonic de-escalation session.',
        timestamp: '2024-04-18 10:25'
      }
    ]
  },
  {
    id: 3,
    case_id: 3,
    case_number: 'CASE-10303',
    district: 'Varanasi',
    support_type: 'LEGAL_AID',
    status: 'IN_PROGRESS',
    department: 'District Legal Services Authority (DLSA)',
    assigned_to: 'Advocate Rajesh Mishra (DLSA Panel)',
    contact_person: 'DLSA Secretariat, District Court Compound',
    sla_target_hours: 24,
    urgency_hours_remaining: 14.5,
    created_at: '2024-04-17 11:00',
    notes_history: [
      {
        author: 'Advocate Rajesh Mishra',
        note: 'Petition drafted for police protection and restoration of community water access under SC/ST PoA rules.',
        timestamp: '2024-04-17 16:30'
      }
    ]
  },
  {
    id: 4,
    case_id: 6,
    case_number: 'CASE-40621',
    district: 'Jaipur',
    support_type: 'SAFETY_PROTECTION',
    status: 'ASSIGNED',
    department: 'Special SC/ST Protection Cell, Rajasthan',
    assigned_to: 'DySP Ramesh Choudhary',
    contact_person: 'Police Commissionerate, Jaipur',
    sla_target_hours: 8,
    urgency_hours_remaining: 4.2,
    created_at: '2024-04-18 09:30',
    notes_history: [
      {
        author: 'State SC/ST Cell',
        note: 'Hostility reported at workplace. Local beat officer assigned to conduct evening verification visits.',
        timestamp: '2024-04-18 10:00'
      }
    ]
  },
  {
    id: 5,
    case_id: 2,
    case_number: 'CASE-10202',
    district: 'Lucknow',
    support_type: 'MEDICAL',
    status: 'RESOLVED',
    department: 'Chief Medical Officer / District Hospital',
    assigned_to: 'Dr. Vivek Saxena (Civil Hospital)',
    contact_person: 'Civil Hospital Emergency Desk',
    sla_target_hours: 24,
    urgency_hours_remaining: 0,
    resolved_at: '2024-04-16 15:30',
    resolution_notes: 'Medical examination completed. Injury report submitted to IO and necessary pharmacotherapy prescribed.',
    created_at: '2024-04-15 14:00',
    notes_history: [
      {
        author: 'Dr. Vivek Saxena',
        note: 'Victim attended OPD; physical injury dressing completed. Safe return coordinated.',
        timestamp: '2024-04-16 15:30'
      }
    ]
  },
  {
    id: 6,
    case_id: 5,
    case_number: 'CASE-30512',
    district: 'Patna',
    support_type: 'REHABILITATION',
    status: 'IN_PROGRESS',
    department: 'Social Welfare & Revenue Department',
    assigned_to: 'District Welfare Officer M. Prasad',
    contact_person: 'Collectorate, Patna',
    sla_target_hours: 48,
    urgency_hours_remaining: 32.0,
    created_at: '2024-04-17 10:00',
    notes_history: [
      {
        author: 'DWO Patna',
        note: 'Interim relief installment processed under SC/ST Protection Act Schedule. Bank verification in progress.',
        timestamp: '2024-04-17 14:20'
      }
    ]
  }
];
