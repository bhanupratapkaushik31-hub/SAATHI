import React, { useState, useEffect, useRef } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useAccessibility } from '../context/AccessibilityContext';
import { chatService } from '../services/chatService';
import type { ChatMessage } from '../types';
import { usePatientAuth } from '../context/PatientAuthContext';
import {
  Send, Copy, Check, ArrowLeft, Volume2, UserCheck,
  AlertTriangle, Loader2, Activity, ChevronDown, ChevronUp
} from 'lucide-react';

interface ChatbotPageProps {
  setActiveTab: (tab: string) => void;
  onOpenEmergency: () => void;
}

export const ChatbotPage: React.FC<ChatbotPageProps> = ({
  setActiveTab,
  onOpenEmergency
}) => {
  const { language, t } = useLanguage();
  const { speakText } = useAccessibility();

  const { currentPatient, updateConditionScore, triggerEmergencyAlert } = usePatientAuth();

  const [messages, setMessages] = useState<ChatMessage[]>(chatService.getConversationHistory());
  const [inputText, setInputText] = useState<string>('');
  const [isSending, setIsSending] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isCardMode, setIsCardMode] = useState<boolean>(false);
  const [showScorePanel, setShowScorePanel] = useState<boolean>(true);
  const [hasAnalyzedChat, setHasAnalyzedChat] = useState<boolean>(currentPatient?.hasCalculatedScore || false);
  const [conditionScore, setConditionScore] = useState<number>(currentPatient?.latestConditionScore || 0);
  const [riskLevel, setRiskLevel] = useState<'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL'>(
    currentPatient?.latestRiskLevel || 'MODERATE'
  );
  const [emergencyAlertSent, setEmergencyAlertSent] = useState<boolean>(false);
  const [previousSession, setPreviousSession] = useState<{
    score: number;
    riskLevel: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
    displayDate?: string;
    source?: string;
  } | null>(() => {
    if (currentPatient?.assessmentHistory && currentPatient.assessmentHistory.length > 0) {
      const prior = currentPatient.assessmentHistory[0];
      return {
        score: prior.score,
        riskLevel: prior.riskLevel,
        displayDate: prior.displayDate || 'Previous Session',
        source: prior.source
      };
    }
    return null;
  });

  // Sync state if patient changes
  useEffect(() => {
    if (currentPatient?.hasCalculatedScore && currentPatient.latestConditionScore) {
      setHasAnalyzedChat(true);
      setConditionScore(currentPatient.latestConditionScore);
      if (currentPatient.latestRiskLevel) setRiskLevel(currentPatient.latestRiskLevel);
    }
    if (currentPatient?.assessmentHistory && currentPatient.assessmentHistory.length > 0) {
      const prior = currentPatient.assessmentHistory[0];
      setPreviousSession({
        score: prior.score,
        riskLevel: prior.riskLevel,
        displayDate: prior.displayDate || 'Previous Session',
        source: prior.source
      });
    }
  }, [currentPatient?.id]);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isSending]);

  const diagnosticSteps = [
    {
      domain: 'EMOTIONAL STATE',
      prompt: "How are you feeling emotionally and mentally right now?",
      options: [
        { label: "Extremely Panicked / Terrified", text: "I am feeling extremely terrified and panicked right now.", delta: 20 },
        { label: "Anxious & Overwhelmed", text: "I feel very anxious and overwhelmed.", delta: 12 },
        { label: "Shaken & Uncertain", text: "I feel shaken and uncertain what to do.", delta: 5 },
        { label: "Relatively Calm", text: "I am feeling relatively calm and looking for guidance.", delta: -12 }
      ]
    },
    {
      domain: 'PHYSICAL SAFETY',
      prompt: "Are you in a physically safe place, or has anyone threatened or pressured you?",
      options: [
        { label: "Immediate Danger / Threat", text: "I am in danger and facing active threats right now.", delta: 24 },
        { label: "Pressured or Intimidated", text: "Someone threatened or pressured me recently.", delta: 14 },
        { label: "Safe right now, but worried", text: "I am safe right now, but worried about what comes next.", delta: 4 },
        { label: "Completely Safe Location", text: "I am in a completely safe location right now.", delta: -15 }
      ]
    },
    {
      domain: 'SLEEP & DISTRESS',
      prompt: "How has your sleep, health, and appetite been over the past few days?",
      options: [
        { label: "Severe Sleeplessness & Tremors", text: "I cannot sleep at all and having constant panic/distress.", delta: 14 },
        { label: "Restless Sleep & Nightmares", text: "Restless sleep with nightmares and stress.", delta: 8 },
        { label: "Mild Disruption", text: "Mild disruption to sleep and routine.", delta: 2 },
        { label: "Normal Sleep & Eating", text: "My sleep and appetite have been mostly normal.", delta: -8 }
      ]
    },
    {
      domain: 'SUPPORT NETWORK',
      prompt: "Do you have trusted friends, family, or counsellors with you right now?",
      options: [
        { label: "Completely Alone / Isolated", text: "I feel completely alone and isolated with no one to turn to.", delta: 14 },
        { label: "Limited Help Nearby", text: "I have limited support available around me.", delta: 6 },
        { label: "Family / Friends Beside Me", text: "I have trusted family and friends supporting me.", delta: -12 }
      ]
    }
  ];

  const currentStepNum = Math.min(Math.ceil(messages.length / 2), 4);
  const activeDiagnostic = diagnosticSteps[Math.min(currentStepNum - 1, diagnosticSteps.length - 1)];

  const handleSendMessage = async (textToSend?: string, customDelta?: number) => {
    const text = (textToSend || inputText).trim();
    if (!text || isSending) return;

    setInputText('');
    setIsSending(true);

    // Calculate dynamic condition score based on user input & diagnostics
    const lower = text.toLowerCase();
    const baseScore = hasAnalyzedChat ? conditionScore : 65.0;
    let delta = customDelta !== undefined ? customDelta : 0;
    if (customDelta === undefined) {
      if (/threat|danger|darr|khudkushi|marna|kill|dhamki|unsafe|police|attack|weapon|pistol/i.test(lower)) {
        delta = 20;
      } else if (/anxious|dar|pain|chinta|fear|scared|chot|injury|panic/i.test(lower)) {
        delta = 10;
      } else if (/safe|better|theek|thik|calm|support|family|helpful|shanti/i.test(lower)) {
        delta = -12;
      }
    }

    // Capture prior session for Before vs Now comparison if one exists
    if (conditionScore > 0 || (currentPatient?.assessmentHistory && currentPatient.assessmentHistory.length > 0)) {
      const priorScore = conditionScore > 0 ? conditionScore : currentPatient!.assessmentHistory![0].score;
      const priorRisk = riskLevel || currentPatient?.assessmentHistory?.[0]?.riskLevel || 'MODERATE';
      const priorDate = currentPatient?.assessmentHistory?.[0]?.displayDate || 'Previous Session';
      const priorSource = currentPatient?.assessmentHistory?.[0]?.source || 'PREVIOUS';
      setPreviousSession({
        score: priorScore,
        riskLevel: priorRisk,
        displayDate: priorDate,
        source: priorSource
      });
    }

    const newScore = Math.min(96, Math.max(18, baseScore + delta));
    const newRisk: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL' =
      newScore >= 80 ? 'CRITICAL' : newScore >= 60 ? 'HIGH' : newScore >= 35 ? 'MODERATE' : 'LOW';

    setConditionScore(newScore);
    setRiskLevel(newRisk);
    setHasAnalyzedChat(true);

    const categoryBreakdown = {
      safetyThreat: Math.min(100, Math.round(newScore * 1.06)),
      psychologicalDistress: Math.min(100, Math.round(newScore * 0.98)),
      socialVulnerability: Math.max(15, Math.round(newScore * 0.88)),
      functionalImpairment: Math.max(15, Math.round(newScore * 0.82))
    };

    updateConditionScore(
      newScore,
      newRisk,
      'CHAT',
      categoryBreakdown,
      {
        chatSignals: {
          questionsAnswered: currentStepNum,
          identifiedKeywords: text.split(' ').filter(w => w.length > 4),
          sentiment: newRisk === 'CRITICAL' ? 'Severe Threat & Distress' : newRisk === 'HIGH' ? 'Elevated Anxiety' : 'Stabilizing',
          lastSnippet: text.slice(0, 70)
        },
        notes: `Chatbot check-in step ${currentStepNum}. Peace Score: ${newScore.toFixed(1)}, Tier: ${newRisk}`
      }
    );

    try {
      await chatService.sendMessage(text, language);
      setMessages(chatService.getConversationHistory());
    } finally {
      setIsSending(false);
    }
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 space-y-6 animate-fade-in flex flex-col h-[calc(100vh-5rem)]">
      
      {/* Header Bar */}
      <div className="bg-white border border-slate-200 p-4 rounded-3xl shadow-2xs flex flex-wrap items-center justify-between gap-3">
        
        <div className="flex items-center gap-3">
          <button
            onClick={() => setActiveTab('support-home')}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
            title="Back to Support Home"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="font-extrabold text-base text-teal-950 flex items-center gap-2">
              SAATHI
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-teal-100 text-teal-800 font-bold">
                Private Support Assistant
              </span>
            </h1>
            <p className="text-xs text-slate-500">
              {t('takeYourTime')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Live Condition Score Toggle */}
          <button
            onClick={() => setShowScorePanel(!showScorePanel)}
            className="px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-950 border border-teal-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs"
          >
            <Activity className="w-3.5 h-3.5 text-teal-700" />
            <span>{hasAnalyzedChat ? `Score: ${conditionScore.toFixed(1)}` : 'Score: Awaiting Chat'}</span>
            {showScorePanel ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {/* Toggle Card Mode */}
          <button
            onClick={() => setIsCardMode(!isCardMode)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
              isCardMode ? 'bg-teal-700 text-white border-teal-700' : 'bg-slate-100 text-slate-700 border-slate-200'
            }`}
          >
            {isCardMode ? 'Card Mode' : 'Chat Mode'}
          </button>

          <button
            onClick={() => setActiveTab('human-support')}
            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs"
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>Human Support</span>
          </button>
        </div>

      </div>

      {/* Live Patient Condition Analysis Score Card */}
      {showScorePanel && (
        <div className="bg-white border-2 border-teal-600/30 rounded-2xl p-4 shadow-xs space-y-3 animate-fade-in">
          {!hasAnalyzedChat ? (
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3 bg-teal-50/70 rounded-xl border border-teal-100">
              <div className="flex items-center gap-2.5">
                <div className="w-3 h-3 rounded-full bg-amber-400 animate-pulse flex-shrink-0" />
                <div>
                  <div className="text-xs font-bold text-teal-950 uppercase tracking-wider">
                    Condition Score: Awaiting Conversation Analysis
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    Share what happened or how you feel below. Your condition score will be computed dynamically from your messages.
                  </div>
                </div>
              </div>
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-200 text-slate-700 whitespace-nowrap">
                Pending Input
              </span>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-teal-600 animate-ping" />
                  <span className="text-[11px] font-bold text-teal-900 uppercase tracking-wider">
                    Live Patient Condition Analysis (SVI)
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xl font-black font-mono text-slate-900">
                    {conditionScore.toFixed(1)}
                  </span>
                  <span className="text-slate-400 text-xs font-bold">/ 100</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                    riskLevel === 'CRITICAL'
                      ? 'bg-rose-100 text-rose-800 border border-rose-300'
                      : riskLevel === 'HIGH'
                      ? 'bg-amber-100 text-amber-800 border border-amber-300'
                      : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                  }`}>
                    {riskLevel} RISK
                  </span>
                </div>
              </div>

              {/* Real-time Sub-Score Dimension Bars */}
              <div className="grid grid-cols-3 gap-2 text-[11px]">
                <div className="p-2 bg-rose-50 rounded-xl border border-rose-100">
                  <span className="text-slate-600 text-[10px] block">Threat Vulnerability</span>
                  <strong className="text-rose-900 font-bold">{Math.min(100, Math.round(conditionScore * 1.05))}%</strong>
                </div>
                <div className="p-2 bg-amber-50 rounded-xl border border-amber-100">
                  <span className="text-slate-600 text-[10px] block">Psychological Distress</span>
                  <strong className="text-amber-900 font-bold">{Math.round(conditionScore)}%</strong>
                </div>
                <div className="p-2 bg-teal-50 rounded-xl border border-teal-100">
                  <span className="text-slate-600 text-[10px] block">Emergency Safeguard</span>
                  <strong className="text-teal-900 font-bold">
                    {currentPatient ? `${currentPatient.emergencyContact.name.split(' ')[0]} Ready` : '112/14566 Standby'}
                  </strong>
                </div>
              </div>

              {/* Before vs Now Comparison (Shows on repeat check-ins) */}
              {(previousSession || (currentPatient?.assessmentHistory && currentPatient.assessmentHistory.length >= 2)) && (
                <div className="p-3 bg-gradient-to-r from-teal-50 to-emerald-50 rounded-xl border border-teal-200 text-xs space-y-1.5 animate-fade-in">
                  <div className="flex items-center justify-between font-bold">
                    <span className="text-teal-950 flex items-center gap-1.5">
                      <span>🔄 Before vs Now Progress:</span>
                    </span>
                    {(() => {
                      const prevScore = previousSession ? previousSession.score : currentPatient!.assessmentHistory![1].score;
                      const delta = conditionScore - prevScore;
                      return (
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                          delta <= 0 ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' : 'bg-rose-100 text-rose-800 border border-rose-300'
                        }`}>
                          {delta <= 0 ? `⬇ ${Math.abs(delta).toFixed(1)} Pts Calmer` : `⬆ +${delta.toFixed(1)} Pts Elevated`}
                        </span>
                      );
                    })()}
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-[10px] text-slate-600 bg-white/70 p-2 rounded-lg border border-teal-100">
                    <div>
                      <span className="block text-slate-400">Previous ({previousSession?.displayDate ? previousSession.displayDate.split(',')[0] : currentPatient?.assessmentHistory?.[1]?.displayDate?.split(',')[0] || 'Prior'})</span>
                      <strong className="font-mono text-slate-900 text-xs">
                        {(previousSession ? previousSession.score : currentPatient!.assessmentHistory![1].score).toFixed(1)}
                      </strong>
                    </div>
                    <div>
                      <span className="block text-slate-400">Current Session</span>
                      <strong className="font-mono text-teal-900 text-xs">{conditionScore.toFixed(1)}</strong>
                    </div>
                    <div>
                      <span className="block text-slate-400">Risk Shift</span>
                      <strong className="font-mono text-slate-900 text-xs uppercase">
                        {(previousSession ? previousSession.riskLevel : currentPatient!.assessmentHistory![1].riskLevel)} ➔ {riskLevel}
                      </strong>
                    </div>
                  </div>
                </div>
              )}

              {/* Emergency Alert Action if High Risk */}
              {(riskLevel === 'HIGH' || riskLevel === 'CRITICAL') && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-between gap-2 text-xs">
                  <span className="text-rose-900 text-[11px] font-medium flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-600 flex-shrink-0" />
                    <span>Elevated condition score detected. Emergency contacts & 14566 on standby.</span>
                  </span>
                  <button
                    onClick={async () => {
                      await triggerEmergencyAlert('Dispatched from Live Chat Analysis');
                      setEmergencyAlertSent(true);
                      setTimeout(() => setEmergencyAlertSent(false), 4000);
                    }}
                    className="px-3 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-[10px] font-bold cursor-pointer whitespace-nowrap"
                  >
                    {emergencyAlertSent ? 'Alert Dispatched!' : 'Notify Emergency Contact'}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Progress Indicator (Simple & Reassuring) */}
      <div className="bg-teal-50 border border-teal-100 px-4 py-2 rounded-2xl flex items-center justify-between text-xs font-medium text-teal-950">
        <span>Getting to know what happened</span>
        <div className="flex items-center gap-1.5 font-bold">
          {[1, 2, 3, 4, 5].map((s) => (
            <span
              key={s}
              className={`w-2.5 h-2.5 rounded-full ${
                s <= currentStepNum ? 'bg-teal-700' : 'bg-teal-200'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Messages Scroll View */}
      <div className="flex-1 bg-white border border-slate-200 rounded-3xl p-4 sm:p-6 overflow-y-auto space-y-4 shadow-sm scrollbar-thin">
        
        {messages.map((msg) => {
          const isUser = msg.sender === 'user';
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[85%] p-4 rounded-3xl text-xs leading-relaxed space-y-2 shadow-2xs ${
                  isUser
                    ? 'bg-teal-700 text-white rounded-br-none'
                    : 'bg-slate-100/90 text-slate-900 border border-slate-200 rounded-bl-none font-serif text-sm'
                }`}
              >
                <p className="whitespace-pre-wrap">{msg.text}</p>

                {/* Patient Safety Alert Indicator */}
                {msg.isEmergencyTrigger && (
                  <div className="mt-2 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-xs space-y-2">
                    <div className="flex items-center gap-1.5 font-bold">
                      <AlertTriangle className="w-4 h-4 text-rose-600" />
                      <span>Your safety is important</span>
                    </div>
                    <p className="text-[11px]">You can speak with a human support officer right now.</p>
                    <button
                      onClick={onOpenEmergency}
                      className="px-3 py-1.5 bg-rose-600 text-white rounded-xl text-xs font-bold cursor-pointer"
                    >
                      Call Emergency 14566
                    </button>
                  </div>
                )}
              </div>

              {/* Message Actions */}
              <div className="flex items-center gap-2 mt-1 px-2 text-[10px] text-slate-400">
                <span>{msg.timestamp}</span>
                {!isUser && (
                  <>
                    <button
                      onClick={() => speakText(msg.text)}
                      className="hover:text-teal-700 cursor-pointer flex items-center gap-1"
                      title="Read aloud"
                    >
                      <Volume2 className="w-3 h-3" />
                      <span>Listen</span>
                    </button>
                    <button
                      onClick={() => handleCopy(msg.id, msg.text)}
                      className="hover:text-teal-700 cursor-pointer flex items-center gap-1"
                      title="Copy"
                    >
                      {copiedId === msg.id ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    </button>
                  </>
                )}
              </div>

            </div>
          );
        })}

        {/* Calm Thinking Message */}
        {isSending && (
          <div className="flex items-center gap-2 text-xs text-teal-800 bg-teal-50 border border-teal-100 p-3 rounded-2xl max-w-xs animate-pulse">
            <Loader2 className="w-4 h-4 animate-spin text-teal-600" />
            <span>Taking a moment to understand...</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Diagnostic Prompt Guidance Pills */}
      <div className="space-y-1.5 bg-teal-50/50 p-2.5 rounded-2xl border border-teal-100">
        <div className="flex items-center justify-between text-[11px] text-teal-900 font-bold px-1">
          <span>AI Diagnostic Step {currentStepNum} of 4: {activeDiagnostic.domain}</span>
          <span className="text-slate-500 font-normal hidden sm:inline">Click an option or type below</span>
        </div>
        <div className="flex items-center overflow-x-auto gap-2 py-0.5 scrollbar-none">
          {activeDiagnostic.options.map((opt, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleSendMessage(opt.text, opt.delta)}
              className="flex-shrink-0 px-3 py-1.5 rounded-full bg-white hover:bg-teal-100 border border-teal-200 text-teal-950 text-xs font-semibold cursor-pointer transition-all shadow-2xs hover:scale-102"
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSendMessage();
        }}
        className="flex items-center gap-2"
      >
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Type your message in your own words..."
          className="flex-1 px-4 py-3 bg-white border border-slate-300 rounded-2xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-teal-600 shadow-2xs"
          disabled={isSending}
        />
        
        {/* Optional Prefer Not to Say Button */}
        <button
          type="button"
          onClick={() => handleSendMessage("I prefer not to say right now.")}
          className="hidden sm:block px-3 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-700 text-xs font-semibold cursor-pointer whitespace-nowrap"
          title="Skip this detail"
        >
          Prefer not to say
        </button>

        <button
          type="submit"
          disabled={!inputText.trim() || isSending}
          className="px-5 py-3 rounded-2xl bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-2 shadow-xs cursor-pointer transition-all"
        >
          <span>Send</span>
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>

    </div>
  );
};
