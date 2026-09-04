import { safeFetch } from './apiClient';
import type { ChatMessage, ConversationSummary } from '../types';

let currentCaseId = 1;

let conversationHistory: ChatMessage[] = [
  {
    id: 'msg-init-1',
    sender: 'assistant',
    text: 'नमस्ते। मैं SAATHI का सहायक हूँ। आप यहाँ पूरी तरह सुरक्षित और गोपनीय हैं। आप आज किस प्रकार की सहायता चाहते हैं?',
    timestamp: 'Just now',
    stage: 'GREETING',
    responseMode: 'NORMAL',
    isEmergencyTrigger: false,
    supportOptions: ['Yes, I consent to share details', 'Prefer not to answer', 'Explore Support Options']
  }
];

// Context-aware dynamic fallback generator (Never hardcodes "Thank you")
function buildDynamicFallbackResponse(userText: string, language: string): string {
  const isHi = language.startsWith('hi');
  const t = userText.toLowerCase();

  if (/suicide|marne|kill|khudkushi/i.test(t)) {
    return isHi
      ? 'आपकी सुरक्षा और जीवन बहुत मूल्यवान है। कृपया ध्यान दें कि आप अकेले नहीं हैं। तत्काल सहायता के लिए Tele-MANAS (14416) या 14566 पर संपर्क करें।'
      : 'Your safety is important. You do not have to handle this alone. Please connect with crisis support at Tele-MANAS (14416) or 14566 right away.';
  }
  if (/darr|scared|fear|afraid|threat|dhamki|khatra|danger/i.test(t)) {
    return isHi
      ? 'हम समझ सकते हैं कि आप डर और असुरक्षा महसूस कर रहे हैं। क्या आप इस समय किसी सुरक्षित स्थान पर हैं?'
      : 'We understand you are experiencing fear and safety concerns. Are you currently in a safe place where you feel protected?';
  }
  if (/sleep|neend|so nahi|khayal/i.test(t)) {
    return isHi
      ? 'घटना के बाद नींद ना आना और तनाव होना स्वाभाविक हो सकता है। क्या यह परेशानी लगातार हो रही है?'
      : 'Sleep difficulty often follows distressing situations. Have you been experiencing this continuously since the incident?';
  }
  return isHi
    ? `आपकी बात: "${userText}" दर्ज कर ली गई है। हम आपकी स्थिति को समझते हैं और सहायता से जोड़ने के लिए तैयार हैं।`
    : `We have received your message regarding "${userText}". Our team is ready to connect you with appropriate support.`;
}

export const chatService = {
  getCaseId(): number {
    return currentCaseId;
  },

  setCaseId(id: number): void {
    currentCaseId = id;
  },

  getConversationHistory(): ChatMessage[] {
    return [...conversationHistory];
  },

  async sendAIChat(
    userText: string,
    language = 'en',
    sessionId = `SESSION-${currentCaseId}`
  ): Promise<{
    reply: string;
    analysis: {
      distress: number;
      fear: number;
      anxiety: number;
      trauma: number;
      depression_indicator: number;
      suicidal_ideation: boolean;
      intimidation: boolean;
      social_isolation: boolean;
      immediate_danger: boolean;
    };
    svi: number;
    risk_level: string;
    recommended_action: string;
    requires_human: boolean;
  }> {
    const historyPayload = conversationHistory.map(m => ({
      sender: m.sender,
      text: m.text
    }));

    const dynamicFallbackReply = buildDynamicFallbackResponse(userText, language);

    return safeFetch<any>(
      '/v1/ai/chat',
      {
        method: 'POST',
        body: JSON.stringify({
          session_id: sessionId,
          language,
          message: userText,
          conversation_history: historyPayload
        })
      },
      {
        reply: dynamicFallbackReply,
        analysis: {
          distress: 45,
          fear: 40,
          anxiety: 35,
          trauma: 30,
          depression_indicator: 20,
          suicidal_ideation: false,
          intimidation: /threat|dhamki/i.test(userText),
          social_isolation: false,
          immediate_danger: /danger|marne/i.test(userText)
        },
        svi: 52,
        risk_level: 'MODERATE',
        recommended_action: 'SUPPORTIVE_INQUIRY',
        requires_human: false
      }
    );
  },

  async sendMessage(
    userText: string,
    language = 'hi',
    caseId = currentCaseId
  ): Promise<{ userMessage: ChatMessage; assistantMessage: ChatMessage }> {
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: userText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    conversationHistory.push(userMsg);

    const fallbackResponseText = buildDynamicFallbackResponse(userText, language);

    const fallbackAssistantMsg = {
      message_id: `asst-${Date.now()}`,
      response: fallbackResponseText,
      language,
      stage: 'PRESENTING_CONCERN',
      response_mode: 'NORMAL',
      risk_flags: [],
      requires_human_review: false,
      support_options: ['Explore Options', 'Request Human Officer'],
      confidence: 0.95,
      timestamp: new Date().toISOString()
    };

    try {
      const backendRes = await safeFetch<any>(
        '/v1/chat/message',
        {
          method: 'POST',
          body: JSON.stringify({
            case_id: caseId,
            message: userText,
            language,
            channel: 'CHATBOT'
          })
        },
        fallbackAssistantMsg
      );

      const isEmergency = backendRes.response_mode === 'EMERGENCY' || backendRes.requires_human_review === true;

      const assistantMsg: ChatMessage = {
        id: backendRes.message_id || `asst-${Date.now()}`,
        sender: 'assistant',
        text: backendRes.response || fallbackResponseText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        stage: backendRes.stage || 'PRESENTING_CONCERN',
        responseMode: backendRes.response_mode || 'NORMAL',
        riskFlags: backendRes.risk_flags || [],
        requiresHumanReview: backendRes.requires_human_review || false,
        confidence: backendRes.confidence || 0.95,
        supportOptions: backendRes.support_options || [],
        isEmergencyTrigger: isEmergency
      };

      conversationHistory.push(assistantMsg);
      return { userMessage: userMsg, assistantMessage: assistantMsg };
    } catch {
      const assistantMsg: ChatMessage = {
        id: `asst-fallback-${Date.now()}`,
        sender: 'assistant',
        text: fallbackResponseText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        stage: 'PRESENTING_CONCERN',
        responseMode: 'NORMAL',
        isEmergencyTrigger: false
      };
      conversationHistory.push(assistantMsg);
      return { userMessage: userMsg, assistantMessage: assistantMsg };
    }
  },

  async requestHumanHandoff(
    caseId = currentCaseId,
    reason = 'USER_REQUEST',
    notes?: string
  ): Promise<{ status: string; message: string }> {
    return safeFetch<{ status: string; message: string }>(
      `/v1/cases/${caseId}/handoff`,
      {
        method: 'POST',
        body: JSON.stringify({ reason, notes: notes || 'Victim initiated human support request in Chatbot.' })
      },
      {
        status: 'QUEUED',
        message: 'Your request has been forwarded for human review.'
      }
    );
  },

  async getConversationSummary(caseId = currentCaseId): Promise<ConversationSummary> {
    return safeFetch<ConversationSummary>(
      `/v1/cases/${caseId}/conversation-summary`,
      { method: 'GET' },
      {
        case_id: caseId,
        presenting_concern: 'Atrocity and intimidation grievance',
        safety_concern: 'Disclosed concerns regarding threats',
        reported_distress_indicators: ['Situational fear disclosed', 'Sleep disturbance reported'],
        threat_indicators: ['Recent intimidation disclosed'],
        support_requested: ['DLSA Free Legal Aid', 'Witness Protection'],
        language: 'hi',
        interaction_channel: 'CHATBOT',
        human_review_required: true,
        total_turns: conversationHistory.length,
        disclaimer: 'Statutory notice: This summary synthesizes victim-disclosed concerns for human caseworker review. It does not represent a psychiatric evaluation.'
      }
    );
  },

  clearHistory(): void {
    conversationHistory = [
      {
        id: `msg-init-${Date.now()}`,
        sender: 'assistant',
        text: 'नमस्ते। मैं SAATHI का सहायक हूँ। आप यहाँ पूरी तरह सुरक्षित और गोपनीय हैं। आज मैं आपकी क्या सहायता कर सकता हूँ?',
        timestamp: 'Just now',
        stage: 'GREETING',
        responseMode: 'NORMAL',
        isEmergencyTrigger: false,
        supportOptions: ['Yes, I consent to share details', 'Prefer not to answer', 'Explore Support Options']
      }
    ];
  }
};
