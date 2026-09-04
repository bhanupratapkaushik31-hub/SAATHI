import type { CaseSummary, CaseDetailOut } from '../types';

export const MOCK_CASES: CaseSummary[] = [
  {
    id: 4,
    case_number: 'CASE-20481',
    victim_id: 4,
    anonymized_name: 'Complainant Anonymized D (R. Kumar)',
    district: 'Varanasi',
    state: 'Uttar Pradesh',
    case_stage: 'COURT_TRIAL',
    incident_type: 'Severe physical assault, intimidation & witness coercion',
    nhaa_reference_id: 'NHAA-14566-2024-0004',
    latest_score: 78.5,
    latest_risk: 'CRITICAL',
    direction: 'ESCALATING',
    safety_score: 88.0,
    distress_score: 74.0,
    active_alert_priority: 'RED',
    is_escalating: true,
    last_assessment_date: '2024-04-18',
    next_follow_up: 'Urgent within 24h'
  },
  {
    id: 3,
    case_number: 'CASE-10303',
    victim_id: 3,
    anonymized_name: 'Complainant Anonymized C',
    district: 'Varanasi',
    state: 'Uttar Pradesh',
    case_stage: 'COURT_TRIAL',
    incident_type: 'Social boycott & denial of water access',
    nhaa_reference_id: 'NHAA-14566-2024-0003',
    latest_score: 68.0,
    latest_risk: 'HIGH',
    direction: 'RISING',
    safety_score: 65.0,
    distress_score: 70.0,
    active_alert_priority: 'ORANGE',
    is_escalating: false,
    last_assessment_date: '2024-04-17',
    next_follow_up: 'In 3 days'
  },
  {
    id: 2,
    case_number: 'CASE-10202',
    victim_id: 2,
    anonymized_name: 'Complainant Anonymized B',
    district: 'Lucknow',
    state: 'Uttar Pradesh',
    case_stage: 'INVESTIGATION',
    incident_type: 'Physical assault & obstruction of public way',
    nhaa_reference_id: 'NHAA-14566-2024-0002',
    latest_score: 46.0,
    latest_risk: 'MODERATE',
    direction: 'STABLE',
    safety_score: 45.0,
    distress_score: 48.0,
    active_alert_priority: null,
    is_escalating: false,
    last_assessment_date: '2024-04-15',
    next_follow_up: 'In 10 days'
  },
  {
    id: 1,
    case_number: 'CASE-10101',
    victim_id: 1,
    anonymized_name: 'Complainant Anonymized A',
    district: 'Prayagraj',
    state: 'Uttar Pradesh',
    case_stage: 'INVESTIGATION',
    incident_type: 'Verbal caste abuse & criminal trespass',
    nhaa_reference_id: 'NHAA-14566-2024-0001',
    latest_score: 24.0,
    latest_risk: 'LOW',
    direction: 'STABLE',
    safety_score: 20.0,
    distress_score: 28.0,
    active_alert_priority: null,
    is_escalating: false,
    last_assessment_date: '2024-04-12',
    next_follow_up: 'In 14 days'
  },
  {
    id: 5,
    case_number: 'CASE-30512',
    victim_id: 5,
    anonymized_name: 'Complainant Anonymized E',
    district: 'Patna',
    state: 'Bihar',
    case_stage: 'LEGAL_SUPPORT',
    incident_type: 'Land encroachment & threats of retaliation',
    nhaa_reference_id: 'NHAA-14566-2024-0005',
    latest_score: 58.0,
    latest_risk: 'MODERATE',
    direction: 'IMPROVING',
    safety_score: 52.0,
    distress_score: 61.0,
    active_alert_priority: null,
    is_escalating: false,
    last_assessment_date: '2024-04-16',
    next_follow_up: 'In 5 days'
  },
  {
    id: 6,
    case_number: 'CASE-40621',
    victim_id: 6,
    anonymized_name: 'Complainant Anonymized F',
    district: 'Jaipur',
    state: 'Rajasthan',
    case_stage: 'PROTECTION',
    incident_type: 'Repeated harassment & workplace ostracization',
    nhaa_reference_id: 'NHAA-14566-2024-0006',
    latest_score: 72.0,
    latest_risk: 'HIGH',
    direction: 'ESCALATING',
    safety_score: 75.0,
    distress_score: 69.0,
    active_alert_priority: 'ORANGE',
    is_escalating: true,
    last_assessment_date: '2024-04-18',
    next_follow_up: 'Urgent within 48h'
  }
];

export const MOCK_CASE_DETAILS: Record<number, CaseDetailOut> = {
  4: {
    ...MOCK_CASES[0],
    fir_number: 'FIR-402/2024 (Section 3(1)(r)(s), 3(2)(va) SC/ST PoA Act & 323, 506 IPC)',
    police_station: 'Cantt Police Station, Varanasi',
    protective_factors: [
      'Active legal aid counsel assigned by DLSA',
      'Local NGO volunteer periodic home check-ins',
      'Mobile check-in capability verified'
    ],
    timeline_events: [
      {
        event_type: 'INTAKE',
        title: 'Initial Registration at NHAA 14566',
        description: 'First distress check-in logged post FIR registration. Baseline SVI recorded at 42.0.',
        date: '2024-03-01'
      },
      {
        event_type: 'INVESTIGATION',
        title: 'Chargesheet Filed in Special Court',
        description: 'Investigation completed. Deputy SP submitted chargesheet in Special SC/ST Court.',
        date: '2024-03-24'
      },
      {
        event_type: 'ESCALATION',
        title: 'Renewed Intimidation Prior to Court Hearing',
        description: 'Complainant reported repeated verbal threats outside home prior to witness statement date. SVI jumped to 78.5 (CRITICAL).',
        date: '2024-04-18'
      }
    ],
    active_interventions: [
      {
        id: 4,
        case_id: 4,
        case_number: 'CASE-20481',
        support_type: 'SAFETY_PROTECTION',
        status: 'NEW',
        assigned_to: 'Inspector S. Yadav (Varanasi)',
        sla_target_hours: 4,
        created_at: '2024-04-18 10:15'
      },
      {
        id: 5,
        case_id: 4,
        case_number: 'CASE-20481',
        support_type: 'COUNSELLING',
        status: 'ASSIGNED',
        assigned_to: 'Dr. Sunita Sharma (Trauma Specialist)',
        sla_target_hours: 12,
        created_at: '2024-04-18 10:20'
      }
    ],
    completeness_pct: 92
  }
};
