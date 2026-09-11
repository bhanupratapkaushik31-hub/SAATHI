import { safeFetch } from './apiClient';

export interface PSS10Question {
  id: string;
  number: number;
  text_en: string;
  text_hi: string;
  is_reversed: boolean;
  is_reverse_scored?: boolean;
}

export interface PSS10ItemResult {
  question_id: string;
  question_number: number;
  text_en: string;
  text_hi: string;
  original_score: number;
  is_reversed: boolean;
  is_reverse_scored?: boolean;
  calculated_score: number;
  calculation_note: string;
}

export interface PSS10CalculateResponse {
  raw_pss10_score: number; // 0 to 40
  svi_stress_score: number; // 0 to 100
  stress_tier: 'LOW' | 'MODERATE' | 'HIGH';
  triage_recommendation: string;
  item_breakdown: PSS10ItemResult[];
  metric_label: string;
  is_diagnostic: boolean;
  clinical_notice: string;
  standardized_methodology: string;

  // Ergonomic aliases
  raw_score?: number;
  normalized_score?: number;
  stress_level?: 'LOW' | 'MODERATE' | 'HIGH';
  methodology_statement?: string;
  clinical_disclaimer?: string;
}

export type PSS10CalculationResult = PSS10CalculateResponse;

export const PSS10_SCALE_OPTIONS = [
  { value: 0, label_en: 'Never', label_hi: 'कभी नहीं', desc: '0 points' },
  { value: 1, label_en: 'Almost Never', label_hi: 'शायद ही कभी', desc: '1 point' },
  { value: 2, label_en: 'Sometimes', label_hi: 'कभी-कभी', desc: '2 points' },
  { value: 3, label_en: 'Fairly Often', label_hi: 'अक्सर', desc: '3 points' },
  { value: 4, label_en: 'Very Often', label_hi: 'बहुत अधिक / हमेशा', desc: '4 points' },
];

export const PSS10_LIKERT_OPTIONS = PSS10_SCALE_OPTIONS;

export const PSS10_QUESTIONS: PSS10Question[] = [
  {
    id: 'PSS_Q1',
    number: 1,
    text_en: 'In the last month, how often have you been upset because of something that happened unexpectedly?',
    text_hi: 'पिछले महीने में, आप कितनी बार किसी अप्रत्याशित घटना के कारण परेशान हुए हैं?',
    is_reversed: false,
    is_reverse_scored: false
  },
  {
    id: 'PSS_Q2',
    number: 2,
    text_en: 'In the last month, how often have you felt that you were unable to control the important things in your life?',
    text_hi: 'पिछले महीने में, आपने कितनी बार ऐसा महसूस किया कि आप अपने जीवन की महत्वपूर्ण बातों को नियंत्रित नहीं कर पा रहे हैं?',
    is_reversed: false,
    is_reverse_scored: false
  },
  {
    id: 'PSS_Q3',
    number: 3,
    text_en: 'In the last month, how often have you felt nervous and stressed?',
    text_hi: 'पिछले महीने में, आपने कितनी बार घबराहट और तनाव महसूस किया है?',
    is_reversed: false,
    is_reverse_scored: false
  },
  {
    id: 'PSS_Q4',
    number: 4,
    text_en: 'In the last month, how often have you felt confident about your ability to handle your personal problems?',
    text_hi: 'पिछले महीने में, आपने कितनी बार अपनी व्यक्तिगत समस्याओं को संभालने की क्षमता पर भरोसा महसूस किया?',
    is_reversed: true, // Reverse scored: 4 - score
    is_reverse_scored: true
  },
  {
    id: 'PSS_Q5',
    number: 5,
    text_en: 'In the last month, how often have you felt that things were going your way?',
    text_hi: 'पिछले महीने में, आपने कितनी बार महसूस किया कि चीजें आपके अनुकूल हो रही हैं?',
    is_reversed: true, // Reverse scored: 4 - score
    is_reverse_scored: true
  },
  {
    id: 'PSS_Q6',
    number: 6,
    text_en: 'In the last month, how often have you found that you could not cope with all the things that you had to do?',
    text_hi: 'पिछले महीने में, आपने कितनी बार पाया कि आप उन सभी कामों को संभाल नहीं पा रहे हैं जो आपको करने थे?',
    is_reversed: false,
    is_reverse_scored: false
  },
  {
    id: 'PSS_Q7',
    number: 7,
    text_en: 'In the last month, how often have you been able to control irritations in your life?',
    text_hi: 'पिछले महीने में, आप अपने जीवन में चिड़चिड़ापन या खीझ को कितनी बार नियंत्रित करने में सक्षम रहे हैं?',
    is_reversed: true, // Reverse scored: 4 - score
    is_reverse_scored: true
  },
  {
    id: 'PSS_Q8',
    number: 8,
    text_en: 'In the last month, how often have you felt that you were on top of things?',
    text_hi: 'पिछले महीने में, आपने कितनी बार महसूस किया कि सब कुछ आपके नियंत्रण में है?',
    is_reversed: true, // Reverse scored: 4 - score
    is_reverse_scored: true
  },
  {
    id: 'PSS_Q9',
    number: 9,
    text_en: 'In the last month, how often have you been angered because of things that happened that were outside of your control?',
    text_hi: 'पिछले महीने में, आप उन बातों पर कितनी बार क्रोधित हुए जो आपके नियंत्रण से बाहर थीं?',
    is_reversed: false,
    is_reverse_scored: false
  },
  {
    id: 'PSS_Q10',
    number: 10,
    text_en: 'In the last month, how often have you felt difficulties were piling up so high that you could not overcome them?',
    text_hi: 'पिछले महीने में, आपने कितनी बार महसूस किया कि कठिनाइयां इतनी अधिक बढ़ गई हैं कि आप उन्हें पार नहीं कर सकते?',
    is_reversed: false,
    is_reverse_scored: false
  }
];

export const STANDARDIZED_PSS10_METHODOLOGY =
  'SAATHI uses PSS-10 as a standardized perceived-stress assessment. The raw PSS-10 score (0–40) is calculated using the standard reverse-scoring procedure and normalized to a 0–100 perceived-stress score for easier visualization and downstream decision-support. This score is one component of the proposed Stress Vulnerability Assessment and is not itself a clinical diagnosis. The broader SVI framework can incorporate additional validated trauma and distress indicators and must be validated before clinical or operational deployment.';

export const PSS10_CLINICAL_DISCLAIMER =
  'PSS-10 is a measure of perceived stress and is NOT a diagnostic test for PTSD, depression, acute trauma, suicide risk, or other psychiatric conditions. Model-derived AI indicators are contextual signals for human caseworkers, not medical diagnoses.';

export const pss10Service = {
  getQuestions(): PSS10Question[] {
    return PSS10_QUESTIONS;
  },

  calculateClientSide(answers: Record<string | number, number>): PSS10CalculateResponse {
    let rawSum = 0;
    const itemBreakdown: PSS10ItemResult[] = [];

    for (const q of PSS10_QUESTIONS) {
      const val = answers[q.id] !== undefined ? answers[q.id] : answers[q.number];
      const orig = val !== undefined ? Math.max(0, Math.min(4, val)) : 2;
      const isRev = q.is_reversed || q.is_reverse_scored || false;
      const calculated = isRev ? 4 - orig : orig;
      rawSum += calculated;

      itemBreakdown.push({
        question_id: q.id,
        question_number: q.number,
        text_en: q.text_en,
        text_hi: q.text_hi,
        original_score: orig,
        is_reversed: isRev,
        is_reverse_scored: isRev,
        calculated_score: calculated,
        calculation_note: isRev
          ? `Reverse scored (4 - ${orig} = ${calculated})`
          : `Direct score (${calculated})`
      });
    }

    const raw_pss10_score = Math.max(0, Math.min(40, rawSum));
    const svi_stress_score = Number(((raw_pss10_score / 40.0) * 100.0).toFixed(1));

    let stress_tier: 'LOW' | 'MODERATE' | 'HIGH' = 'MODERATE';
    let triage_recommendation = 'Moderate perceived stress tier. Regular supportive follow-up scheduled.';

    if (raw_pss10_score <= 13) {
      stress_tier = 'LOW';
      triage_recommendation = 'Low perceived stress. Self-care resources and routine check-in recommended.';
    } else if (raw_pss10_score >= 27) {
      stress_tier = 'HIGH';
      triage_recommendation = 'High / severe perceived stress tier. Priority human caseworker review required. Helplines on standby.';
    }

    return {
      raw_pss10_score,
      svi_stress_score,
      stress_tier,
      triage_recommendation,
      item_breakdown: itemBreakdown,
      metric_label: 'PSS-10-derived Stress Vulnerability Score',
      is_diagnostic: false,
      clinical_notice: PSS10_CLINICAL_DISCLAIMER,
      standardized_methodology: STANDARDIZED_PSS10_METHODOLOGY,

      // Aliases
      raw_score: raw_pss10_score,
      normalized_score: svi_stress_score,
      stress_level: stress_tier,
      methodology_statement: STANDARDIZED_PSS10_METHODOLOGY,
      clinical_disclaimer: PSS10_CLINICAL_DISCLAIMER
    };
  },

  async calculateScore(answers: Record<string | number, number>, language = 'en', voiceText?: string): Promise<PSS10CalculateResponse> {
    const formattedAnswers = Object.entries(answers).map(([qid, val]) => ({
      question_id: isNaN(Number(qid)) ? qid : `PSS_Q${qid}`,
      score: val
    }));

    const fallback = this.calculateClientSide(answers);

    return safeFetch<PSS10CalculateResponse>(
      '/v1/assessments/pss10/calculate',
      {
        method: 'POST',
        body: JSON.stringify({
          language,
          answers: formattedAnswers,
          contextual_voice_text: voiceText
        })
      },
      fallback
    );
  }
};
