import { safeFetch } from './apiClient';

export interface InteractionSession {
  session_id: string;
  case_id: number;
  case_number: string;
  channel: string;
  language: string;
  status: string;
  consent_status: string;
  has_pending_assessment: boolean;
  pending_stage?: string;
  completed_sections: string[];
  completion_percentage: number;
  safety_alert?: string;
  started_at: string;
}

export interface UnifiedMessageResponse {
  session_id: string;
  case_id: number;
  response_text: string;
  detected_language: string;
  confidence: number;
  audio_quality_flag?: string;
  stage: string;
  completion_percentage: number;
  risk_indicators: string[];
  emergency_interruption: boolean;
  human_handoff_recommended: boolean;
  created_at: string;
}

export interface SimplifiedQuestion {
  id: string;
  domain: string;
  text: string;
  text_hi: string;
  audio_prompt: string;
  audio_prompt_hi: string;
  icon: string;
  options: {
    id: string;
    label: string;
    icon: string;
    is_safe?: boolean | null;
  }[];
}

const LOCAL_SESSION_KEY = 'saarthi_omnichannel_session';
const OFFLINE_QUEUE_KEY = 'saarthi_offline_messages_v1';

export const conversationService = {
  // Session Persistence
  getStoredSession(): InteractionSession | null {
    try {
      const raw = localStorage.getItem(LOCAL_SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },

  setStoredSession(session: InteractionSession) {
    try {
      localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(session));
    } catch {
      // ignore
    }
  },

  clearStoredSession() {
    localStorage.removeItem(LOCAL_SESSION_KEY);
  },

  async startSession(channel: string = 'WEB', language: string = 'hi', caseReference?: string): Promise<InteractionSession> {
    const fallback: InteractionSession = {
      session_id: `sess_mock_${Date.now().toString(16)}`,
      case_id: 4,
      case_number: 'SAATHI-IND-2026-0001042',
      channel,
      language,
      status: 'ACTIVE',
      consent_status: 'GRANTED',
      has_pending_assessment: false,
      pending_stage: 'SAFETY',
      completed_sections: ['greeting'],
      completion_percentage: 25.0,
      started_at: new Date().toISOString()
    };

    const res = await safeFetch<InteractionSession>(
      '/v1/conversation/start',
      {
        method: 'POST',
        body: JSON.stringify({ channel, language, case_reference: caseReference })
      },
      fallback
    );
    this.setStoredSession(res);
    return res;
  },

  async sendMessage(sessionId: string, message: string, channel?: string, language?: string): Promise<UnifiedMessageResponse> {
    const fallback: UnifiedMessageResponse = {
      session_id: sessionId,
      case_id: 4,
      response_text: 'आपकी बात दर्ज कर ली गई है। हम आपकी सुरक्षा सुनिश्चित करने के लिए हर संभव सहयोग प्रदान करेंगे।',
      detected_language: language || 'hi',
      confidence: 0.95,
      stage: 'HPI',
      completion_percentage: 50.0,
      risk_indicators: message.toLowerCase().includes('threat') || message.toLowerCase().includes('darr') ? ['fear', 'intimidation'] : [],
      emergency_interruption: message.toLowerCase().includes('attacking') || message.toLowerCase().includes('hathiyar'),
      human_handoff_recommended: false,
      created_at: new Date().toISOString()
    };

    try {
      return await safeFetch<UnifiedMessageResponse>(
        '/v1/conversation/message',
        {
          method: 'POST',
          body: JSON.stringify({ session_id: sessionId, message, channel, language })
        },
        fallback
      );
    } catch {
      // Graceful offline queueing
      this.queueOfflineMessage({ sessionId, message, channel, timestamp: new Date().toISOString() });
      return fallback;
    }
  },

  async continueSession(sessionId: string, action: 'CONTINUE' | 'START_NEW' | 'TALK_TO_HUMAN'): Promise<any> {
    const fallback = {
      status: action === 'CONTINUE' ? 'RESUMED' : action === 'START_NEW' ? 'RESTARTED' : 'HANDOFF_QUEUED',
      stage: action === 'CONTINUE' ? 'SAFETY' : 'GREETING',
      prompt: action === 'CONTINUE'
        ? 'आपके पिछले सत्र से आगे बढ़ रहे हैं। क्या आप अभी सुरक्षित स्थान पर हैं?'
        : 'नया मूल्यांकन शुरू किया जा रहा है।',
      completion_percentage: action === 'CONTINUE' ? 40.0 : 0.0
    };

    return await safeFetch(
      '/v1/conversation/continue',
      {
        method: 'POST',
        body: JSON.stringify({ session_id: sessionId, action })
      },
      fallback
    );
  },

  async requestHumanHandoff(sessionId: string, reason: string = 'USER_REQUEST', priority: string = 'HIGH'): Promise<any> {
    const fallback = {
      handoff_id: `HREQ-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
      case_id: 4,
      reason,
      priority,
      status: 'PENDING',
      created_at: new Date().toISOString()
    };

    return await safeFetch(
      `/v1/conversation/${sessionId}/handoff`,
      {
        method: 'POST',
        body: JSON.stringify({ reason, priority })
      },
      fallback
    );
  },

  async switchLanguage(sessionId: string, targetLanguage: string): Promise<any> {
    return await safeFetch(
      '/v1/language/switch',
      {
        method: 'POST',
        body: JSON.stringify({ session_id: sessionId, target_language: targetLanguage })
      },
      { status: 'SWITCHED', language: targetLanguage }
    );
  },

  async getSimplifiedQuestions(language: string = 'hi'): Promise<SimplifiedQuestion[]> {
    const fallback: SimplifiedQuestion[] = [
      {
        id: 'easy_q1',
        domain: 'SAFETY',
        text: 'Do you feel safe right now?',
        text_hi: 'क्या आप अभी इस समय सुरक्षित महसूस कर रहे हैं?',
        audio_prompt: 'Do you feel safe right now? Press Yes, No, or Not Sure.',
        audio_prompt_hi: 'क्या आप अभी सुरक्षित हैं? हाँ, नहीं, या निश्चित नहीं चुनें।',
        icon: 'shield',
        options: [
          { id: 'yes', label: 'YES (हाँ)', icon: 'check-circle', is_safe: true },
          { id: 'no', label: 'NO (नहीं)', icon: 'alert-triangle', is_safe: false },
          { id: 'not_sure', label: 'NOT SURE (पक्का नहीं)', icon: 'help-circle', is_safe: null }
        ]
      },
      {
        id: 'easy_q2',
        domain: 'THREAT',
        text: 'Has anyone threatened you, your family, or your home?',
        text_hi: 'क्या किसी ने आपको, आपके परिवार को या आपके घर को कोई धमकी दी है?',
        audio_prompt: 'Has anyone threatened you or your family?',
        audio_prompt_hi: 'क्या किसी ने आपको या आपके परिवार को धमकी दी है?',
        icon: 'alert-octagon',
        options: [
          { id: 'yes', label: 'YES (हाँ)', icon: 'alert-triangle', is_safe: false },
          { id: 'no', label: 'NO (नहीं)', icon: 'check-circle', is_safe: true },
          { id: 'prefer_not', label: 'PREFER NOT TO SAY', icon: 'minus-circle', is_safe: null }
        ]
      }
    ];

    return await safeFetch<SimplifiedQuestion[]>(
      `/v1/accessibility/simplified-questions?language=${language}`,
      { method: 'GET' },
      fallback
    );
  },

  // Offline queue utilities
  queueOfflineMessage(item: any) {
    try {
      const q = JSON.parse(localStorage.getItem(OFFLINE_QUEUE_KEY) || '[]');
      q.push(item);
      localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(q));
    } catch {
      // ignore
    }
  },

  getOfflineQueue(): any[] {
    try {
      return JSON.parse(localStorage.getItem(OFFLINE_QUEUE_KEY) || '[]');
    } catch {
      return [];
    }
  },

  clearOfflineQueue() {
    localStorage.removeItem(OFFLINE_QUEUE_KEY);
  }
};
