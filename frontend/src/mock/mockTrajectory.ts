import type { TrajectoryResponse, ExplainabilityResponse } from '../types';

export const MOCK_TRAJECTORIES: Record<number, TrajectoryResponse> = {
  4: {
    case_id: 4,
    case_number: 'CASE-20481',
    current_score: 78.5,
    current_category: 'CRITICAL',
    direction: 'ESCALATING',
    is_escalating_watch: true,
    escalation_reason: 'Consecutive increases in intimidation score and acute sleep disruption reported before court appearance.',
    trajectory: [
      { session_number: 1, date: 'Day 1 (03/01)', score: 42.0, category: 'MODERATE', direction: 'STABLE', case_event: 'Initial NHAA 14566 Intake' },
      { session_number: 2, date: 'Day 7 (03/08)', score: 45.0, category: 'MODERATE', direction: 'STABLE', case_event: 'Police FIR Registered' },
      { session_number: 3, date: 'Day 14 (03/15)', score: 51.0, category: 'MODERATE', direction: 'RISING', case_event: 'Legal Aid Counsel Assigned' },
      { session_number: 4, date: 'Day 21 (03/24)', score: 66.0, category: 'HIGH', direction: 'ESCALATING', case_event: 'Chargesheet Filed' },
      { session_number: 5, date: 'Day 28 (04/18)', score: 78.5, category: 'CRITICAL', direction: 'ESCALATING', case_event: 'Court Witness Summons & Threats' }
    ]
  }
};

export const MOCK_EXPLANATIONS: Record<number, ExplainabilityResponse> = {
  4: {
    case_id: 4,
    session_id: 5,
    risk_category: 'CRITICAL',
    overall_score: 78.5,
    what_changed: [
      {
        type: 'THREAT_DELTA',
        label: 'Renewed Direct Threats',
        change_text: 'Complainant reported direct coercive contact outside home within last 48h (+35 pt impact vs baseline).',
        impact: 'HIGH'
      },
      {
        type: 'SLEEP_DELTA',
        label: 'Severe Sleep Interruption',
        change_text: 'Reported severe insomnia and hypervigilance leading into court hearing (+22 pt distress delta).',
        impact: 'HIGH'
      },
      {
        type: 'SOCIAL_DELTA',
        label: 'Community Isolation Factor',
        change_text: 'Family reports withdrawal from village commerce due to boycott pressure (+15 pt).',
        impact: 'MODERATE'
      },
      {
        type: 'PROTECTIVE_STABLE',
        label: 'DLSA Legal Aid Active',
        change_text: 'Assigned advocate remains accessible via telephone (-12 pt mitigating buffer).',
        impact: 'POSITIVE'
      }
    ],
    why_now: [
      {
        step: 1,
        title: 'Impending Court Witness Testimony',
        description: 'Special Court trial date scheduled within 72 hours; historic correlation with intimidation spikes.',
        evidence_source: 'Case Timeline & Court Notice',
        weight: 35
      },
      {
        step: 2,
        title: 'Verbal Threats & Witness Coercion Disclosed',
        description: 'Voice check-in analysis revealed explicit threats to withdraw testimony.',
        evidence_source: 'Hindi Voice Check-in (Session #5)',
        weight: 30
      },
      {
        step: 3,
        title: 'High Hypervigilance & Sleep Latency',
        description: 'Self-reported inability to sleep over consecutive nights.',
        evidence_source: 'Somatic Symptom Tracker',
        weight: 20
      }
    ],
    what_was_heard: [
      {
        indicator: 'Perceived Physical Threat',
        domain: 'Safety & Security',
        quote: '"Mujhe abhi bhi bahut darr lagta hai aur kal mujhe phir se threaten kiya gaya."',
        source_type: 'Voice Audio Utterance',
        timestamp: '10:14 AM',
        confidence: '96% (Devanagari ASR)'
      },
      {
        indicator: 'Acute Sleep Deprivation',
        domain: 'Psychological Well-being',
        quote: '"Raat ko bilkul neend nahi aati, lagta hai koi ghar ke bahar khada hai."',
        source_type: 'Voice Audio Utterance',
        timestamp: '10:15 AM',
        confidence: '94% (Prosody & NLP)'
      }
    ],
    what_is_unknown: [
      {
        domain: 'Immediate Safe Shelter Status',
        status: 'Unanswered',
        reason: 'Question skipped respectfully under victim-agency policy.',
        recommendation: 'Duty counsellor should verify emergency relocation option in follow-up call.'
      },
      {
        domain: 'Children School Attendance',
        status: 'Not Assessed',
        reason: 'Outside scope of standard 3-minute check-in.',
        recommendation: 'District Social Welfare officer to assess household continuity.'
      }
    ],
    provenance_graph: {
      nodes: [
        { id: '1', label: 'Hindi Voice Intake', type: 'quote' },
        { id: '2', label: 'Coercive Threat Indicator (+35)', type: 'indicator' },
        { id: '3', label: 'Impaired Sleep Indicator (+20)', type: 'indicator' },
        { id: '4', label: 'SVI: 78.5 (CRITICAL)', type: 'score_impact' },
        { id: '5', label: 'Witness Protection SLA 4h', type: 'recommendation' }
      ],
      links: [
        { source: '1', target: '2', label: 'NLP Entity Match' },
        { source: '1', target: '3', label: 'Prosodic Tension' },
        { source: '2', target: '4', label: 'Differential Weighting' },
        { source: '3', target: '4', label: 'Distress Aggregation' },
        { source: '4', target: '5', label: 'Protocol Trigger' }
      ]
    }
  }
};
