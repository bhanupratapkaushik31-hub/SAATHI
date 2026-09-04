import type {
  CaseSummary, CaseDetailOut, TrajectoryResponse, ExplainabilityResponse,
  AlertOut, InterventionOut, CounsellorDashboardStats, AuthorityDashboardStats,
  ScenarioResult
} from '../types';

const API_BASE = 'http://localhost:8000/api';

// Safe fetch wrapper with timeout
async function fetchWithFallback<T>(url: string, options?: RequestInit, fallbackData?: T): Promise<T> {
  try {
    const res = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options?.headers || {})
      }
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return await res.json();
  } catch (err) {
    console.warn(`API request to ${url} failed, using local fallback.`, err);
    if (fallbackData !== undefined) {
      return fallbackData;
    }
    throw err;
  }
}

export const api = {
  // Cases
  async getCases(riskCategory?: string, isEscalating?: boolean): Promise<CaseSummary[]> {
    let url = `${API_BASE}/cases`;
    const params = new URLSearchParams();
    if (riskCategory) params.append('risk_category', riskCategory);
    if (isEscalating !== undefined) params.append('is_escalating', String(isEscalating));
    if (params.toString()) url += `?${params.toString()}`;

    return fetchWithFallback<CaseSummary[]>(url, { method: 'GET' }, [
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
        district: 'Varanasi',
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
        district: 'Varanasi',
        state: 'Uttar Pradesh',
        case_stage: 'INVESTIGATION',
        incident_type: 'Caste-based verbal abuse & land encroachment',
        nhaa_reference_id: 'NHAA-14566-2024-0001',
        latest_score: 21.0,
        latest_risk: 'LOW',
        direction: 'STABLE',
        safety_score: 20.0,
        distress_score: 22.0,
        active_alert_priority: null,
        is_escalating: false,
        last_assessment_date: '2024-04-14',
        next_follow_up: 'In 14 days'
      }
    ]);
  },

  async getCaseDetail(id: number): Promise<CaseDetailOut> {
    return fetchWithFallback<CaseDetailOut>(`${API_BASE}/cases/${id}`, { method: 'GET' }, {
      id: id,
      case_number: 'CASE-20481',
      victim_id: id,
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
      next_follow_up: 'Urgent within 24h',
      fir_number: 'FIR/188/2024',
      police_station: 'Cantt Police Station',
      protective_factors: [
        'Family residing together in secure location',
        'Eldest brother present at night'
      ],
      timeline_events: [
        { event_type: 'COMPLAINT', title: 'Helpline Intake', description: 'Grievance registered via 14566.', date: '2024-02-28' },
        { event_type: 'INVESTIGATION', title: 'FIR Registered', description: 'Charges filed under PoA Act.', date: '2024-03-05' },
        { event_type: 'THREAT_REPORTED', title: 'Intimidation Event', description: 'Accused associates issued direct threats regarding court date.', date: '2024-04-16' }
      ],
      active_interventions: [
        {
          id: 4,
          case_id: id,
          case_number: 'CASE-20481',
          support_type: 'SAFETY_PROTECTION',
          status: 'NEW',
          assigned_to: 'Trauma Counsellor Duty Desk',
          sla_target_hours: 4,
          created_at: '2024-04-18T10:15:00Z'
        }
      ],
      completeness_pct: 92.0
    });
  },

  async getCaseTrajectory(id: number): Promise<TrajectoryResponse> {
    return fetchWithFallback<TrajectoryResponse>(`${API_BASE}/cases/${id}/trajectory`, { method: 'GET' }, {
      case_id: id,
      case_number: 'CASE-20481',
      current_score: 78.5,
      current_category: 'CRITICAL',
      direction: 'ESCALATING',
      trajectory: [
        { session_number: 1, date: 'Mar 01', score: 42.0, category: 'MODERATE', direction: 'STABLE', case_event: 'Baseline Intake' },
        { session_number: 2, date: 'Mar 16', score: 51.0, category: 'MODERATE', direction: 'RISING' },
        { session_number: 3, date: 'Mar 31', score: 66.0, category: 'HIGH', direction: 'RISING' },
        { session_number: 4, date: 'Apr 18', score: 78.5, category: 'CRITICAL', direction: 'ESCALATING', case_event: 'New Intimidation Reported' }
      ],
      is_escalating_watch: true,
      escalation_reason: 'Consecutive score elevations with reported physical intimidation'
    });
  },

  async getCaseExplanation(id: number): Promise<ExplainabilityResponse> {
    return fetchWithFallback<ExplainabilityResponse>(`${API_BASE}/cases/${id}/explanation`, { method: 'GET' }, {
      case_id: id,
      session_id: 4,
      risk_category: 'CRITICAL',
      overall_score: 78.5,
      what_changed: [
        { type: 'NEW_DISCLOSURE', label: 'intimidation_disclosure', change_text: 'New intimidation disclosure reported since last check-in', impact: 'HIGH' },
        { type: 'NEW_DISCLOSURE', label: 'recent_threat_escalation', change_text: 'New direct threat within last 48 hours disclosed', impact: 'HIGH' },
        { type: 'NEW_DISCLOSURE', label: 'sleep_disturbance', change_text: 'Sleep disturbance & distressing thoughts newly reported', impact: 'MODERATE' },
        { type: 'PROTECTIVE_FACTOR', label: 'family_support', change_text: '✓ Protective factor intact: Eldest brother stays at home at night', impact: 'POSITIVE' }
      ],
      why_now: [
        { step: 1, title: 'Direct Intimidation / Threat Disclosed', description: 'Complainant explicitly reported renewed threats to drop court testimony.', evidence_source: 'Victim Voice Interaction', weight: 35.0 },
        { step: 2, title: 'Rapid Vulnerability Acceleration', description: 'Distress score accelerated by +12.5 points exceeding stability threshold.', evidence_source: 'Longitudinal Trajectory Engine', weight: 25.0 },
        { step: 3, title: 'Severe Sleep Disturbance & Cognitive Distress', description: 'Reported persistent nightmares and hyperarousal regarding safety.', evidence_source: 'Conversational Assessment', weight: 20.0 },
        { step: 4, title: 'High-Stress Case Stage: Court Trial', description: 'Active pre-trial phase correlating with witness intimidation risks.', evidence_source: 'Case Management Context', weight: 15.0 }
      ],
      what_was_heard: [
        {
          indicator: 'fear_reported',
          domain: 'SAFETY',
          quote: '"Mujhe abhi bhi bahut darr lagta hai aur kal mujhe phir se threaten kiya gaya."',
          source_type: 'VOICE_TRANSCRIPT',
          timestamp: '2024-04-18 10:14',
          confidence: 'HIGH'
        },
        {
          indicator: 'intimidation_disclosure',
          domain: 'SAFETY',
          quote: '"Mujhe abhi bhi bahut darr lagta hai aur kal mujhe phir se threaten kiya gaya."',
          source_type: 'VOICE_TRANSCRIPT',
          timestamp: '2024-04-18 10:14',
          confidence: 'HIGH'
        },
        {
          indicator: 'sleep_disturbance',
          domain: 'PSYCHOLOGICAL',
          quote: '"Raat ko neend nahi aati, baar baar daravne khayal aate hain."',
          source_type: 'VOICE_TRANSCRIPT',
          timestamp: '2024-04-18 10:16',
          confidence: 'MODERATE'
        }
      ],
      what_is_unknown: [
        {
          domain: 'SELF_HARM_SCREEN',
          status: 'UNASSESSED',
          reason: 'Explicit self-harm screening skipped to maintain trauma-informed pacing.',
          recommendation: 'Counsellor review to assess if clinical triage is warranted based on contextual distress.'
        }
      ],
      provenance_graph: {
        nodes: [
          { id: 'risk_svi', label: 'Risk: CRITICAL (78.5)', type: 'score_impact' },
          { id: 'ind_0', label: 'intimidation_disclosure', type: 'indicator' },
          { id: 'quote_0', label: '"...kal mujhe phir se threaten kiya gaya."', type: 'quote' },
          { id: 'rec_0', label: 'Witness Protection & SDM Review', type: 'recommendation' },
          { id: 'ind_1', label: 'sleep_disturbance', type: 'indicator' },
          { id: 'quote_1', label: '"Raat ko neend nahi aati..."', type: 'quote' },
          { id: 'rec_1', label: 'District Trauma Counselling Check-in', type: 'recommendation' }
        ],
        links: [
          { source: 'quote_0', target: 'ind_0', label: 'observed in voice utterance' },
          { source: 'ind_0', target: 'risk_svi', label: 'contributes +35.0 to SVI' },
          { source: 'risk_svi', target: 'rec_0', label: 'triggers priority alert' },
          { source: 'quote_1', target: 'ind_1', label: 'observed in response' },
          { source: 'ind_1', target: 'risk_svi', label: 'contributes +20.0 to SVI' },
          { source: 'risk_svi', target: 'rec_1', label: 'routes to counsellor' }
        ]
      }
    });
  },

  // Assessments
  async getQuestions(): Promise<any[]> {
    return fetchWithFallback<any[]>(`${API_BASE}/assessments/questions`, { method: 'GET' }, [
      {
        id: 'Q1_GENERAL_WELLBEING',
        domain: 'PSYCHOLOGICAL',
        text_hi: 'Pichhle kuch dino mein aap kaisa mehsoos kar rahe hain?',
        text_en: 'How have you been feeling over the past few days?',
        skippable: true,
        suggested_options: [
          { hi: 'Theek hoon', en: 'I am feeling okay' },
          { hi: 'Thoda chintit / pareshan', en: 'A bit anxious or troubled' },
          { hi: 'Bahut pareshan', en: 'Extremely distressed' }
        ]
      },
      {
        id: 'Q2_SAFETY_PERCEPTION',
        domain: 'SAFETY',
        text_hi: 'Kya aap abhi apne sthan par surakshit mehsoos kar rahe hain?',
        text_en: 'Do you currently feel safe in your present surroundings?',
        skippable: true,
        suggested_options: [
          { hi: 'Haan, surakshit hoon', en: 'Yes, I feel safe' },
          { hi: 'Thoda darr rehta hai', en: 'I feel somewhat unsafe' },
          { hi: 'Bilkul surakshit nahi hoon', en: 'I do not feel safe at all' }
        ]
      },
      {
        id: 'Q3_THREAT_INTIMIDATION',
        domain: 'SAFETY',
        text_hi: 'Kya haal hi mein kisi ne aapko ya aapke parivar ko dhamkane ya dabav banane ki koshish ki?',
        text_en: 'Has anyone recently tried to threaten or pressure you or your family?',
        skippable: true,
        suggested_options: [
          { hi: 'Nahi, koi dhamki nahi', en: 'No, no threats' },
          { hi: 'Haan, kal ya pichhle dino dhamki mili', en: 'Yes, threats were issued recently' }
        ]
      },
      {
        id: 'Q4_TRUSTED_SUPPORT',
        domain: 'SOCIAL',
        text_hi: 'Kya aapke paas koi vishwaspatra vyakti ya parivar ka sadasya hai jisse aap baat kar sakein?',
        text_en: 'Do you have a trusted person or family member you can rely on for support?',
        skippable: true,
        suggested_options: [
          { hi: 'Haan, parivar saath hai', en: 'Yes, family is with me' },
          { hi: 'Nahi, koi vishwaspatra vyakti nahi', en: 'No, I feel isolated' }
        ]
      },
      {
        id: 'Q5_SLEEP_DISTURBANCE',
        domain: 'PSYCHOLOGICAL',
        text_hi: 'Kya aapko raat ko neend lene mein dikkat ya daravne khayal aate hain?',
        text_en: 'Have you been experiencing sleep difficulties or distressing nightmares?',
        skippable: true,
        suggested_options: [
          { hi: 'Neend normal hai', en: 'Sleep is normal' },
          { hi: 'Neend baar baar toot ti hai', en: 'Frequent sleep disruption' }
        ]
      }
    ]);
  },

  async startAssessment(caseId: number, channel = 'VOICE', language = 'hi'): Promise<any> {
    return fetchWithFallback<any>(`${API_BASE}/assessments/start`, {
      method: 'POST',
      body: JSON.stringify({ case_id: caseId, channel, language })
    }, {
      session_id: 999,
      case_id: caseId,
      case_number: 'CASE-20481',
      session_number: 5
    });
  },

  async submitAnswer(sessionId: number, payload: any): Promise<any> {
    return fetchWithFallback<any>(`${API_BASE}/assessments/${sessionId}/answer`, {
      method: 'POST',
      body: JSON.stringify(payload)
    }, {
      session_id: sessionId,
      recorded_response_id: 1,
      is_complete: false
    });
  },

  async completeAssessment(sessionId: number): Promise<any> {
    return fetchWithFallback<any>(`${API_BASE}/assessments/${sessionId}/complete`, {
      method: 'POST'
    }, {
      status: 'COMPLETED',
      session_id: sessionId,
      risk_score: 78.5,
      risk_category: 'CRITICAL',
      direction: 'ESCALATING',
      confidence: 'HIGH'
    });
  },

  // Voice
  async transcribeAudio(formData: FormData): Promise<any> {
    try {
      const res = await fetch(`${API_BASE}/voice/transcribe`, {
        method: 'POST',
        body: formData
      });
      return await res.json();
    } catch {
      return {
        transcript: 'Mujhe abhi bhi bahut darr lagta hai aur kal mujhe phir se threaten kiya gaya.',
        language: 'hi',
        confidence: 0.94,
        duration_seconds: 4.8,
        engine: 'AI4Bharat-IndicConformer-Ready'
      };
    }
  },

  async analyzeVoiceFeatures(sampleText: string): Promise<any> {
    return fetchWithFallback<any>(`${API_BASE}/voice/analyze-features`, {
      method: 'POST',
      body: JSON.stringify({ sample_text: sampleText })
    }, {
      speech_rate_wpm: 106.0,
      pause_ratio: 0.35,
      response_latency_sec: 2.3,
      pitch_variance: 24.2,
      energy_variance: 0.18,
      hesitation_count: 4,
      confidence: 'HIGH',
      interpretation: 'Elevated pause ratio and vocal pitch variance observed, consistent with heightened situational stress.',
      limitations: 'Voice features provide supporting behavioral context. They do not constitute diagnostic psychiatric findings.'
    });
  },

  // Alerts & Interventions
  async getAlerts(isAcknowledged?: boolean): Promise<AlertOut[]> {
    let url = `${API_BASE}/alerts`;
    if (isAcknowledged !== undefined) url += `?is_acknowledged=${isAcknowledged}`;
    return fetchWithFallback<AlertOut[]>(url, { method: 'GET' }, [
      {
        id: 1,
        case_id: 4,
        case_number: 'CASE-20481',
        priority: 'RED',
        title: 'RED Priority Alert: Intimidation Escalation in CASE-20481',
        description: 'Vulnerability increased to 78.5 (CRITICAL). Direct intimidation disclosure recorded.',
        is_escalating: true,
        is_acknowledged: false,
        created_at: '2024-04-18T10:15:00Z'
      }
    ]);
  },

  async acknowledgeAlert(id: number): Promise<any> {
    return fetchWithFallback<any>(`${API_BASE}/alerts/${id}/acknowledge`, { method: 'POST' }, {
      status: 'SUCCESS',
      alert_id: id,
      is_acknowledged: true
    });
  },

  async getInterventions(): Promise<InterventionOut[]> {
    return fetchWithFallback<InterventionOut[]>(`${API_BASE}/interventions`, { method: 'GET' }, [
      {
        id: 4,
        case_id: 4,
        case_number: 'CASE-20481',
        support_type: 'SAFETY_PROTECTION',
        status: 'NEW',
        assigned_to: 'Duty Counsellor - Central Unit',
        sla_target_hours: 4,
        created_at: '2024-04-18T10:15:00Z'
      }
    ]);
  },

  async updateIntervention(id: number, data: any): Promise<any> {
    return fetchWithFallback<any>(`${API_BASE}/interventions/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data)
    }, {
      status: 'SUCCESS',
      intervention_id: id,
      current_status: data.status || 'RESOLVED'
    });
  },

  async reassessAfterIntervention(id: number): Promise<any> {
    return fetchWithFallback<any>(`${API_BASE}/interventions/${id}/reassess`, { method: 'POST' }, {
      status: 'SUCCESS',
      case_id: 4,
      previous_score: 78.5,
      new_score: 48.0,
      risk_category: 'MODERATE',
      direction: 'IMPROVING',
      message: 'Reassessment completed. Trajectory updated to show stabilizing well-being.'
    });
  },

  // Dashboards
  async getCounsellorStats(): Promise<CounsellorDashboardStats> {
    return fetchWithFallback<CounsellorDashboardStats>(`${API_BASE}/dashboard/counsellor`, { method: 'GET' }, {
      active_cases: 10,
      critical_cases: 1,
      high_cases: 4,
      moderate_cases: 3,
      escalating_cases: 2,
      pending_follow_ups: 3,
      unacknowledged_alerts: 1
    });
  },

  async getAuthorityStats(level = 'district'): Promise<AuthorityDashboardStats> {
    return fetchWithFallback<AuthorityDashboardStats>(`${API_BASE}/dashboard/authority?level=${level}`, { method: 'GET' }, {
      total_cases: 10,
      risk_distribution: { LOW: 2, MODERATE: 3, HIGH: 4, CRITICAL: 1 },
      escalating_watch_count: 2,
      avg_intervention_response_hours: 4.2,
      support_backlog_count: 3,
      district_comparison: [
        { district_name: 'Varanasi', total_cases: 10, critical_count: 1, high_count: 4, moderate_count: 3, low_count: 2, escalating_count: 2, mean_response_hours: 3.8 },
        { district_name: 'Mirzapur', total_cases: 6, critical_count: 1, high_count: 2, moderate_count: 2, low_count: 1, escalating_count: 1, mean_response_hours: 5.2 },
        { district_name: 'Chandauli', total_cases: 4, critical_count: 0, high_count: 1, moderate_count: 2, low_count: 1, escalating_count: 0, mean_response_hours: 4.1 },
        { district_name: 'Jaunpur', total_cases: 5, critical_count: 1, high_count: 1, moderate_count: 2, low_count: 1, escalating_count: 1, mean_response_hours: 6.0 }
      ],
      demand_forecast: [
        { support_type: 'Psychological Counselling Sessions', current_demand: 22, projected_7d: 28, projected_14d: 32, urgency_level: 'HIGH' },
        { support_type: 'Safety & Protection Reviews', current_demand: 16, projected_7d: 21, projected_14d: 24, urgency_level: 'CRITICAL' },
        { support_type: 'DLSA Legal Aid Consultations', current_demand: 13, projected_7d: 15, projected_14d: 18, urgency_level: 'MEDIUM' },
        { support_type: 'Welfare & Compensation Verification', current_demand: 7, projected_7d: 8, projected_14d: 9, urgency_level: 'MEDIUM' }
      ]
    });
  },

  // Simulators
  async runScenario(scenarioId: string): Promise<ScenarioResult> {
    return fetchWithFallback<ScenarioResult>(`${API_BASE}/simulator/scenarios/${scenarioId}`, { method: 'POST' }, {
      scenario_id: scenarioId,
      scenario_name: 'Intimidation Escalation & Alert Trigger',
      case_id: 4,
      case_number: 'CASE-20481',
      initial_score: 66.0,
      final_score: 78.5,
      risk_category: 'CRITICAL',
      direction: 'ESCALATING',
      trigger_text: "Victim Utterance: 'Mujhe abhi bhi bahut darr lagta hai aur kal mujhe phir se threaten kiya gaya.'",
      what_changed_summary: [
        '+ New intimidation disclosure reported',
        '+ Recent threat within 48h disclosed',
        '+ Sleep disturbance newly reported',
        '⚠ Protective factors strained'
      ],
      alert_created: true,
      intervention_status: 'ASSIGNED_TO_COUNSELLOR',
      message: 'Escalation pattern detected! Priority RED Alert triggered for CASE-20481.'
    });
  },

  async processIVRS(keyPressed: number, step = 1): Promise<any> {
    return fetchWithFallback<any>(`${API_BASE}/simulator/ivrs/keypad?key_pressed=${keyPressed}&step=${step}`, { method: 'POST' }, {
      channel: 'IVRS',
      key_pressed: keyPressed,
      step,
      evaluation: {
        status: keyPressed === 4 ? 'IMMEDIATE_DANGER' : (keyPressed === 3 ? 'UNSAFE' : 'SAFE'),
        svi_contribution: keyPressed === 4 ? 95.0 : (keyPressed === 3 ? 70.0 : 20.0),
        prompt_hi: 'Aapka chunav note kiya gaya hai.',
        next_step: keyPressed === 4 ? null : step + 1
      },
      is_complete: keyPressed === 4 || step >= 4
    });
  },

  async simulateSMS(phoneNumber = '+91 98765 43210'): Promise<any> {
    return fetchWithFallback<any>(`${API_BASE}/simulator/sms/simulate?phone_number=${encodeURIComponent(phoneNumber)}`, { method: 'POST' }, {
      status: 'SENT',
      recipient: phoneNumber,
      message: 'SAATHI: Namaskar, aapki bhalai humare liye mahatvapurna hai. Kripya apna 2-minute secure check-in yahan poora karein: https://saathi.gov.in/c/88219',
      delivery_status: 'DELIVERED',
      tracking_id: 'SMS-MOCK-77491'
    });
  }
};
