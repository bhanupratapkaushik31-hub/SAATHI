import React, { useState, useEffect, useRef } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useAccessibility } from '../context/AccessibilityContext';
import { chatService } from '../services/chatService';
import type { ChatMessage } from '../types';
import { usePatientAuth } from '../context/PatientAuthContext';
import {
  Send, Copy, Check, ArrowLeft, Volume2, UserCheck,
  AlertTriangle, Loader2, Activity, ChevronDown, ChevronUp,
  FileText, Sparkles
} from 'lucide-react';

interface ChatbotPageProps {
  setActiveTab: (tab: string) => void;
  onOpenEmergency: () => void;
}

export const ChatbotPage: React.FC<ChatbotPageProps> = ({
  setActiveTab,
  onOpenEmergency
}) => {
  const { t } = useLanguage();
  const { speakText } = useAccessibility();

  const { currentPatient, updateConditionScore, triggerEmergencyAlert } = usePatientAuth();

  const [messages, setMessages] = useState<ChatMessage[]>(chatService.getConversationHistory());
  const [inputText, setInputText] = useState<string>('');
  const [isSending, setIsSending] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isCardMode, setIsCardMode] = useState<boolean>(false);
  const [showScorePanel, setShowScorePanel] = useState<boolean>(false);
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

  // Container-level scroll ref (prevents window jumping/scrolling on typing)
  const messagesContainerRef = useRef<HTMLDivElement | null>(null);
  const prevMessagesLengthRef = useRef<number>(messages.length);

  useEffect(() => {
    // Only scroll internally inside chat container when messages count changes or while thinking
    if (messages.length > prevMessagesLengthRef.current || isSending) {
      prevMessagesLengthRef.current = messages.length;
      if (messagesContainerRef.current) {
        messagesContainerRef.current.scrollTo({
          top: messagesContainerRef.current.scrollHeight,
          behavior: 'smooth'
        });
      }
    }
  }, [messages.length, isSending]);

  const diagnosticSteps = [
    {
      domain: 'EMOTIONAL STATE',
      prompt: "How are you feeling emotionally and mentally right now?",
      options: [
        { label: "Panicked / Terrified", text: "I am feeling extremely terrified and panicked right now.", delta: 20 },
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
        { label: "Unsafe Environment", text: "I feel unsafe where I am staying.", delta: 8 },
        { label: "Physically Safe Now", text: "I am in a safe location right now.", delta: -14 }
      ]
    },
    {
      domain: 'SLEEP & FUNCTIONING',
      prompt: "Have you been able to sleep, eat, or focus on daily life?",
      options: [
        { label: "Severe Sleeplessness / Trauma", text: "I have not slept or eaten and feel constant shock.", delta: 18 },
        { label: "Restless & Disturbed", text: "My sleep is very restless and I can't concentrate.", delta: 10 },
        { label: "Tired but Managing", text: "I am tired and stressed but managing basics.", delta: 2 },
        { label: "Sleeping Normally", text: "My sleep and routine are mostly okay.", delta: -10 }
      ]
    },
    {
      domain: 'COMMUNITY SUPPORT',
      prompt: "Do you have trusted people or family with you right now?",
      options: [
        { label: "Completely Isolated", text: "I am completely alone with no one to help me.", delta: 16 },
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
      const response = await chatService.sendMessage(text);
      setMessages(chatService.getConversationHistory());

      if (response.assistantMessage?.isEmergencyTrigger) {
        onOpenEmergency();
      }
    } catch (error) {
      console.error('Failed to send message:', error);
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
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-4 animate-fade-in flex flex-col">
      
      {/* Top Navigation & Status Bar */}
      <div className="bg-white border border-slate-200 p-4 rounded-3xl shadow-xs flex flex-wrap items-center justify-between gap-3">
        
        <div className="flex items-center gap-3">
          <button
            onClick={() => setActiveTab('support-home')}
            className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer transition-colors"
            title="Back to Support Home"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="font-extrabold text-base text-teal-950 flex items-center gap-2">
              <span>{t('brandTitle', 'SAATHI')}</span>
              <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-teal-100 text-teal-800 font-bold">
                {t('chatTitle', 'Private Support Assistant')}
              </span>
            </h1>
            <p className="text-xs text-slate-500">
              {t('takeYourTime', 'Take your time. We are here to listen.')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Live Condition Score Toggle Pill */}
          <button
            onClick={() => setShowScorePanel(!showScorePanel)}
            className="px-3.5 py-2 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-950 border border-teal-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs transition-all"
          >
            <Activity className="w-3.5 h-3.5 text-teal-700" />
            <span>{hasAnalyzedChat ? `${t('calculatedScore', 'Score')}: ${conditionScore.toFixed(1)} / 100` : t('awaitingInput', 'Score: Awaiting Chat')}</span>
            {showScorePanel ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {/* Quick link to Case Report */}
          <button
            onClick={() => setActiveTab('case')}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-teal-900 border border-teal-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs transition-all"
            title="Open official case report"
          >
            <FileText className="w-3.5 h-3.5 text-teal-700" />
            <span>{t('navCaseScore', 'My Case & Report')}</span>
          </button>

          {/* Toggle Card Mode */}
          <button
            onClick={() => setIsCardMode(!isCardMode)}
            className={`px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
              isCardMode ? 'bg-teal-700 text-white border-teal-700' : 'bg-slate-100 text-slate-700 border-slate-200'
            }`}
          >
            {isCardMode ? t('cardMode', 'Card Mode') : t('chatMode', 'Chat Mode')}
          </button>

          <button
            onClick={() => setActiveTab('human-support')}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs transition-all"
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>{t('btnHumanSupport', 'Human Support')}</span>
          </button>
        </div>

      </div>

      {/* Expandable Live Patient Condition Analysis Score Card */}
      {showScorePanel && (
        <div className="bg-white border-2 border-teal-600/30 rounded-2xl p-5 shadow-xs space-y-3 animate-fade-in">
          {!hasAnalyzedChat ? (
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3.5 bg-teal-50/70 rounded-xl border border-teal-100">
              <div className="flex items-center gap-2.5">
                <div className="w-3.5 h-3.5 rounded-full bg-amber-400 animate-pulse flex-shrink-0" />
                <div>
                  <div className="text-xs font-bold text-teal-950 uppercase tracking-wider">
                    {t('conditionNotAnalyzedYet', 'Condition Score: Awaiting Conversation Analysis')}
                  </div>
                  <div className="text-xs text-slate-600 mt-0.5">
                    {t('conditionNotAnalyzedDesc', 'Share what happened or how you feel below. Your condition score will be computed dynamically.')}
                  </div>
                </div>
              </div>
              <span className="text-xs font-bold px-3 py-1 rounded-full bg-slate-200 text-slate-700 whitespace-nowrap">
                {t('awaitingInput', 'Pending Input')}
              </span>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-teal-600 animate-ping" />
                  <span className="text-xs font-bold text-teal-900 uppercase tracking-wider">
                    {t('clinicalTriageMetric', 'Live Patient Condition Analysis (SVI)')}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-2xl font-black font-mono text-slate-900">
                    {conditionScore.toFixed(1)}
                  </span>
                  <span className="text-slate-400 text-xs font-bold">/ 100</span>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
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
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                <div className="p-2.5 bg-rose-50 rounded-xl border border-rose-100">
                  <span className="text-slate-600 text-[11px] block">{t('threatVulnerability', 'Threat Vulnerability')}</span>
                  <strong className="text-rose-900 font-bold text-sm">{Math.min(100, Math.round(conditionScore * 1.05))}%</strong>
                </div>
                <div className="p-2.5 bg-amber-50 rounded-xl border border-amber-100">
                  <span className="text-slate-600 text-[11px] block">{t('psychologicalDistress', 'Psychological Distress')}</span>
                  <strong className="text-amber-900 font-bold text-sm">{Math.round(conditionScore)}%</strong>
                </div>
                <div className="p-2.5 bg-teal-50 rounded-xl border border-teal-100">
                  <span className="text-slate-600 text-[11px] block">{t('emergencySafeguard', 'Emergency Safeguard')}</span>
                  <strong className="text-teal-900 font-bold text-sm">
                    {currentPatient ? `${currentPatient.emergencyContact.name.split(' ')[0]} Ready` : '112/14566 Standby'}
                  </strong>
                </div>
              </div>

              {/* Before vs Now Comparison (Shows on repeat check-ins) */}
              {(previousSession || (currentPatient?.assessmentHistory && currentPatient.assessmentHistory.length >= 2)) && (
                <div className="p-3.5 bg-gradient-to-r from-teal-50 to-emerald-50 rounded-xl border border-teal-200 text-xs space-y-2 animate-fade-in">
                  <div className="flex items-center justify-between font-bold">
                    <span className="text-teal-950 flex items-center gap-1.5">
                      <span>🔄 {t('beforeVsNowTitle', 'Before vs Now Progress')}:</span>
                    </span>
                    {(() => {
                      const prevScore = previousSession ? previousSession.score : currentPatient!.assessmentHistory![1].score;
                      const delta = conditionScore - prevScore;
                      return (
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                          delta <= 0 ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' : 'bg-rose-100 text-rose-800 border border-rose-300'
                        }`}>
                          {delta <= 0 ? `⬇ ${Math.abs(delta).toFixed(1)} Pts Calmer` : `⬆ +${delta.toFixed(1)} Pts Elevated`}
                        </span>
                      );
                    })()}
                  </div>
                  <div className="grid grid-cols-3 gap-2.5 text-xs text-slate-600 bg-white/80 p-2.5 rounded-xl border border-teal-100">
                    <div>
                      <span className="block text-slate-400 text-[10px] uppercase font-bold">{t('labelPreviousAssessment', 'Previous')}</span>
                      <strong className="font-mono text-slate-900 text-sm">
                        {(previousSession ? previousSession.score : currentPatient!.assessmentHistory![1].score).toFixed(1)}
                      </strong>
                    </div>
                    <div>
                      <span className="block text-slate-400 text-[10px] uppercase font-bold">{t('labelCurrentAssessment', 'Current Session')}</span>
                      <strong className="font-mono text-teal-900 text-sm">{conditionScore.toFixed(1)}</strong>
                    </div>
                    <div>
                      <span className="block text-slate-400 text-[10px] uppercase font-bold">Shift</span>
                      <strong className="font-mono text-slate-900 text-xs uppercase">
                        {(previousSession ? previousSession.riskLevel : currentPatient!.assessmentHistory![1].riskLevel)} ➔ {riskLevel}
                      </strong>
                    </div>
                  </div>
                </div>
              )}

              {/* Emergency Alert Action if High Risk */}
              {(riskLevel === 'HIGH' || riskLevel === 'CRITICAL') && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <span className="text-rose-900 text-xs font-medium flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                    <span>Elevated condition score detected. Emergency contacts & 14566 on standby.</span>
                  </span>
                  <button
                    onClick={async () => {
                      await triggerEmergencyAlert('Dispatched from Live Chat Analysis');
                      setEmergencyAlertSent(true);
                      setTimeout(() => setEmergencyAlertSent(false), 4000);
                    }}
                    className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap"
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
      <div className="bg-teal-50 border border-teal-100 px-4 py-2.5 rounded-2xl flex items-center justify-between text-xs font-medium text-teal-950">
        <span className="flex items-center gap-2">
          <Sparkles className="w-3.5 h-3.5 text-teal-700" />
          <span>Continuous supportive dialogue & safety analysis</span>
        </span>
        <div className="flex items-center gap-2 font-bold">
          <span className="text-[11px] text-teal-800">Step {currentStepNum} of 4</span>
          {[1, 2, 3, 4].map((s) => (
            <span
              key={s}
              className={`w-2.5 h-2.5 rounded-full transition-all ${
                s <= currentStepNum ? 'bg-teal-700' : 'bg-teal-200'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Spacious Messages Scroll Container */}
      <div
        ref={messagesContainerRef}
        tabIndex={0}
        aria-label="Chat messages list"
        className="h-[480px] sm:h-[540px] bg-white border border-slate-200 rounded-3xl p-5 sm:p-7 overflow-y-auto space-y-4 shadow-xs scrollbar-thin outline-none"
      >
        {messages.map((msg) => {
          const isUser = msg.sender === 'user';
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[85%] p-4 sm:p-5 rounded-3xl text-sm leading-relaxed space-y-2 shadow-2xs ${
                  isUser
                    ? 'bg-teal-700 text-white rounded-br-none'
                    : 'bg-slate-100/95 text-slate-900 border border-slate-200 rounded-bl-none font-serif text-[15px]'
                }`}
              >
                <p className="whitespace-pre-wrap">{msg.text}</p>

                {/* Patient Safety Alert Indicator */}
                {msg.isEmergencyTrigger && (
                  <div className="mt-2 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-xs space-y-2">
                    <div className="flex items-center gap-2 font-bold">
                      <AlertTriangle className="w-4 h-4 text-rose-600" />
                      <span>{t('safetyNotice', 'Your safety is important')}</span>
                    </div>
                    <p className="text-xs">{t('humanSupportAvailable', 'You can speak with a human support officer right now.')}</p>
                    <button
                      onClick={onOpenEmergency}
                      className="px-4 py-2 bg-rose-600 text-white rounded-xl text-xs font-bold cursor-pointer hover:bg-rose-700 transition-colors"
                    >
                      {t('callEmergencyNow', 'Call Emergency 14566')}
                    </button>
                  </div>
                )}
              </div>

              {/* Message Actions */}
              <div className="flex items-center gap-3 mt-1.5 px-3 text-[11px] text-slate-400">
                <span>{msg.timestamp}</span>
                {!isUser && (
                  <>
                    <button
                      onClick={() => speakText(msg.text)}
                      className="hover:text-teal-700 cursor-pointer flex items-center gap-1"
                      title="Read aloud"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>{t('listenButton', 'Listen')}</span>
                    </button>
                    <button
                      onClick={() => handleCopy(msg.id, msg.text)}
                      className="hover:text-teal-700 cursor-pointer flex items-center gap-1"
                      title="Copy"
                    >
                      {copiedId === msg.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{t('copyButton', 'Copy')}</span>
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
            <span>{t('understandingText', 'Taking a moment to understand...')}</span>
          </div>
        )}
      </div>

      {/* Diagnostic Prompt Guidance Pills */}
      <div className="space-y-2 bg-teal-50/60 p-3 rounded-2xl border border-teal-100">
        <div className="flex items-center justify-between text-xs text-teal-900 font-bold px-1">
          <span>AI Diagnostic Step {currentStepNum} of 4: {activeDiagnostic.domain}</span>
          <span className="text-slate-500 font-normal hidden sm:inline">Click a quick option or type freely below</span>
        </div>
        <div className="flex items-center overflow-x-auto gap-2 py-0.5 scrollbar-none">
          {activeDiagnostic.options.map((opt, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleSendMessage(opt.text, opt.delta)}
              className="flex-shrink-0 px-3.5 py-2 rounded-full bg-white hover:bg-teal-100 border border-teal-200 text-teal-950 text-xs font-semibold cursor-pointer transition-all shadow-2xs hover:scale-[1.02]"
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Spacious Input Form with Multi-language Placeholders */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSendMessage();
        }}
        className="flex items-center gap-2.5 pt-1"
      >
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder={t('chatInputPlaceholder', 'Type your message in your own words...')}
          className="flex-1 px-5 py-3.5 bg-white border border-slate-300 rounded-2xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-teal-600 shadow-2xs placeholder:text-slate-400"
          disabled={isSending}
        />
        
        {/* Optional Prefer Not to Say Button */}
        <button
          type="button"
          onClick={() => handleSendMessage("I prefer not to say right now.")}
          className="hidden sm:block px-4 py-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-700 text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors"
          title="Skip this detail"
        >
          {t('btnPreferNotToSay', 'Prefer not to say')}
        </button>

        <button
          type="submit"
          disabled={!inputText.trim() || isSending}
          className="px-6 py-3.5 rounded-2xl bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white font-bold text-sm flex items-center gap-2 shadow-xs cursor-pointer transition-all hover:scale-[1.02]"
        >
          <span>{t('btnSend', 'Send')}</span>
          <Send className="w-4 h-4" />
        </button>
      </form>

    </div>
  );
};
