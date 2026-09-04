import { api } from './api';

export interface AssessmentQuestion {
  id: string;
  domain: string;
  text_hi: string;
  text_en: string;
  skippable: boolean;
  suggested_options: Array<{ hi: string; en: string }>;
}

export const assessmentService = {
  async getQuestions(): Promise<AssessmentQuestion[]> {
    return api.getQuestions();
  },

  async startAssessment(caseId: number, channel = 'VOICE', language = 'hi') {
    return api.startAssessment(caseId, channel, language);
  },

  async submitAnswer(sessionId: number, payload: any) {
    return api.submitAnswer(sessionId, payload);
  },

  async completeAssessment(sessionId: number) {
    return api.completeAssessment(sessionId);
  }
};
