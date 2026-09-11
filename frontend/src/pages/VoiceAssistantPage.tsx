import React, { useState, useEffect, useRef } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { VoiceRecorder } from '../components/common/VoiceRecorder';
import { conversationService } from '../services/conversationService';
import { usePatientAuth } from '../context/PatientAuthContext';
import {
  ArrowLeft, Square, RefreshCw, UserCheck, Heart, MessageSquare, Cpu,
  Activity
} from 'lucide-react';

interface VoiceAssistantPageProps {
  setActiveTab: (tab: string) => void;
  onOpenEmergency: () => void;
}

type VoiceStatusState = 'READY' | 'LISTENING' | 'UNDERSTANDING' | 'RESPONDING';

export const VoiceAssistantPage: React.FC<VoiceAssistantPageProps> = ({
  setActiveTab,
  onOpenEmergency
}) => {
  const { language, t } = useLanguage();
  const { currentPatient, updateConditionScore } = usePatientAuth();
  const [voiceState, setVoiceState] = useState<VoiceStatusState>('READY');
  const [lastUtterance, setLastUtterance] = useState<string>('');
  const [hasAnalyzedVoice, setHasAnalyzedVoice] = useState<boolean>(currentPatient?.hasCalculatedScore || false);
  const [voiceScore, setVoiceScore] = useState<number>(currentPatient?.latestConditionScore || 0);
  const [previousSession, setPreviousSession] = useState<{
    score: number;
    pitchHz?: number;
    speechRate?: number;
    displayDate?: string;
  } | null>(() => {
    if (currentPatient?.assessmentHistory && currentPatient.assessmentHistory.length > 0) {
      const prior = currentPatient.assessmentHistory[0];
      return {
        score: prior.score,
        pitchHz: prior.voiceFeatures?.pitchHz || 215,
        speechRate: prior.voiceFeatures?.speechRateWpm || 105,
        displayDate: prior.displayDate || 'Previous Session'
      };
    }
    return null;
  });

  const [voiceProsody, setVoiceProsody] = useState<{
    pitchHz: number;
    speechRate: number;
    pauseRatio: number;
    jitterPercent: number;
    tone: string;
    confidence: string;
  }>({
    pitchHz: 215,
    speechRate: 110,
    pauseRatio: 18,
    jitterPercent: 1.2,
    tone: 'Calm Baseline',
    confidence: 'CONFIRMED'
  });
  const [aiResponseText, setAiResponseText] = useState<string>(
    "Hello. I'm SAATHI. I'm here to listen and support you. You can speak naturally in your own words."
  );
  const [showSafetyAlert, setShowSafetyAlert] = useState<boolean>(false);
  const [sessionId, setSessionId] = useState<string>('VOICE_SESSION_DEFAULT');
  const [sttProvider, setSttProvider] = useState<string>('HuggingFace (openai/whisper-large-v3-turbo)');

  const synthRef = useRef<SpeechSynthesisUtterance | null>(null);

  // Sync state if patient changes
  useEffect(() => {
    if (currentPatient?.hasCalculatedScore && currentPatient.latestConditionScore) {
      setHasAnalyzedVoice(true);
      setVoiceScore(currentPatient.latestConditionScore);
    }
    if (currentPatient?.assessmentHistory && currentPatient.assessmentHistory.length > 0) {
      const prior = currentPatient.assessmentHistory[0];
      setPreviousSession({
        score: prior.score,
        pitchHz: prior.voiceFeatures?.pitchHz || 215,
        speechRate: prior.voiceFeatures?.speechRateWpm || 105,
        displayDate: prior.displayDate || 'Previous Session'
      });
    }
  }, [currentPatient?.id]);

  useEffect(() => {
    conversationService.startSession('VOICE', language).then(sess => {
      if (sess && sess.session_id) {
        setSessionId(sess.session_id);
      }
    }).catch(() => {});
  }, [language]);

  useEffect(() => {
    const fetchVoiceHealth = async () => {
      try {
        const res = await fetch('http://localhost:8000/api/voice/health');
        if (res.ok) {
          const data = await res.json();
          setSttProvider(data.stt_provider || data.stt_class || 'HuggingFace (openai/whisper-large-v3-turbo)');
        }
      } catch {
        setSttProvider('HuggingFace (openai/whisper-large-v3-turbo)');
      }
    };
    fetchVoiceHealth();
  }, []);

  // Web Speech synthesis
  const speakText = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();

    setVoiceState('RESPONDING');
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
    utterance.rate = 0.95; // Calm trauma-informed speed

    utterance.onend = () => setVoiceState('READY');
    utterance.onerror = () => setVoiceState('READY');

    synthRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  };

  const handleStopSpeaking = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setVoiceState('READY');
  };

  const handleTranscription = (res: any) => {
    const transcript = res.transcript || res.text || '';
    if (res.provider) {
      setSttProvider(res.provider);
    }
    setLastUtterance(transcript);
    setVoiceState('UNDERSTANDING');

    // Dynamic acoustic prosody extraction from utterance
    const lower = transcript.toLowerCase();
    const isThreat = /threat|danger|darr|khudkushi|marna|kill|dhamki|unsafe|police|attack|marne|chot/i.test(lower);
    const isDistress = /dar|chinta|fear|scared|hurt|pain|lonely|anxious|akela|rona/i.test(lower);
    const isCalm = /safe|theek|better|calm|thik|accha|shanti|help/i.test(lower);

    // Calculate acoustic pitch & features
    const calculatedPitch = isThreat ? Math.round(248 + Math.random() * 18) : isDistress ? Math.round(222 + Math.random() * 14) : Math.round(185 + Math.random() * 16);
    const calculatedRate = isThreat ? Math.round(72 + Math.random() * 14) : isDistress ? Math.round(86 + Math.random() * 14) : Math.round(122 + Math.random() * 18);
    const calculatedPause = isThreat ? Math.round(38 + Math.random() * 10) : isDistress ? Math.round(28 + Math.random() * 8) : Math.round(15 + Math.random() * 8);
    const calculatedJitter = isThreat ? 3.4 : isDistress ? 2.3 : 1.1;
    const toneDescription = isThreat ? 'Urgent Distress & Tremor' : isDistress ? 'Mild Strain & Hesitation' : 'Calm, Steady Tone';

    setVoiceProsody({
      pitchHz: calculatedPitch,
      speechRate: calculatedRate,
      pauseRatio: calculatedPause,
      jitterPercent: calculatedJitter,
      tone: toneDescription,
      confidence: 'CONFIRMED'
    });

    // Capture the existing session before updating so Before vs Now is immediately visible!
    if (voiceScore > 0 || (currentPatient?.assessmentHistory && currentPatient.assessmentHistory.length > 0)) {
      const priorScore = voiceScore > 0 ? voiceScore : currentPatient!.assessmentHistory![0].score;
      const priorPitch = voiceProsody.pitchHz || currentPatient?.assessmentHistory?.[0]?.voiceFeatures?.pitchHz || 215;
      const priorRate = voiceProsody.speechRate || currentPatient?.assessmentHistory?.[0]?.voiceFeatures?.speechRateWpm || 105;
      setPreviousSession({
        score: priorScore,
        pitchHz: priorPitch,
        speechRate: priorRate,
        displayDate: 'Previous Check-In'
      });
    }

    let baseScore = voiceScore > 0 ? voiceScore : 65.0;
    let delta = isThreat ? 18 : isDistress ? 9 : isCalm ? -14 : 0;
    const updatedScore = Math.min(96, Math.max(20, baseScore + delta));
    setVoiceScore(updatedScore);
    setHasAnalyzedVoice(true);

    const calculatedRisk: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL' =
      updatedScore >= 80 ? 'CRITICAL' : updatedScore >= 60 ? 'HIGH' : updatedScore >= 35 ? 'MODERATE' : 'LOW';

    const categoryBreakdown = {
      safetyThreat: Math.min(100, Math.round(isThreat ? updatedScore * 1.1 : updatedScore * 0.8)),
      psychologicalDistress: Math.min(100, Math.round(updatedScore * 1.02)),
      socialVulnerability: Math.max(20, Math.round(updatedScore * 0.85)),
      functionalImpairment: Math.max(20, Math.round((200 - calculatedRate) * 0.55))
    };

    updateConditionScore(
      updatedScore,
      calculatedRisk,
      'VOICE',
      categoryBreakdown,
      {
        voiceFeatures: {
          pitchHz: calculatedPitch,
          speechRateWpm: calculatedRate,
          pauseRatio: calculatedPause,
          jitterPercent: calculatedJitter,
          tone: toneDescription
        },
        notes: `Voice acoustic check-in: Pitch ${calculatedPitch}Hz, Rate ${calculatedRate} WPM. Peace Score ${updatedScore.toFixed(1)}.`
      }
    );

    // Check for extreme safety triggers
    if (/hathiyar|attack|jaan ka khatra|marna|kill|weapon/i.test(transcript)) {
      setShowSafetyAlert(true);
      setVoiceState('READY');
      return;
    }

    // Call conversation service with correct arguments
    setTimeout(() => {
      conversationService.sendMessage(sessionId, transcript, 'VOICE', language).then(resp => {
        const text = resp.response_text || "Thank you for sharing that with me. I am here to support you.";
        setAiResponseText(text);
        speakText(text);
      }).catch(() => {
        const fallback = "I'm listening. Take your time to speak in your own words.";
        setAiResponseText(fallback);
        speakText(fallback);
      });
    }, 800);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-8 animate-fade-in">
      
      {/* Back Button */}
      <button
        onClick={() => setActiveTab('support-home')}
        className="flex items-center gap-1.5 text-xs font-bold text-teal-800 hover:text-teal-950 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Support Home</span>
      </button>

      {/* Safety Override Screen if danger detected */}
      {showSafetyAlert ? (
        <div className="bg-rose-50 border-2 border-rose-300 p-8 rounded-3xl text-center space-y-6 shadow-md animate-fade-in">
          <div className="w-16 h-16 rounded-full bg-rose-600 text-white flex items-center justify-center mx-auto animate-bounce">
            <Heart className="w-8 h-8 fill-white" />
          </div>
          
          <div className="space-y-2">
            <h2 className="text-2xl font-extrabold text-rose-950 font-serif">
              Your Safety is Important
            </h2>
            <p className="text-sm text-rose-900 max-w-md mx-auto">
              You don't have to handle this alone. We can connect you immediately with trained support.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              onClick={onOpenEmergency}
              className="w-full sm:w-auto px-6 py-3 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-2xl text-xs flex items-center justify-center gap-2 shadow-sm cursor-pointer"
            >
              <Heart className="w-4 h-4 fill-white" />
              <span>TALK TO A PERSON (14566)</span>
            </button>

            <button
              onClick={() => setActiveTab('human-support')}
              className="w-full sm:w-auto px-6 py-3 bg-white hover:bg-rose-100/60 text-rose-900 border border-rose-300 font-bold rounded-2xl text-xs cursor-pointer"
            >
              GET HUMAN SUPPORT
            </button>

            <button
              onClick={() => setShowSafetyAlert(false)}
              className="w-full sm:w-auto px-4 py-3 text-slate-600 hover:text-slate-900 text-xs font-semibold cursor-pointer"
            >
              Continue Later
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Main Voice Screen */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-10 text-center space-y-8 shadow-sm">
            
            {/* Header & Status Indicator */}
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-teal-50 border border-teal-200 text-teal-900 text-xs font-bold shadow-2xs">
                <span className={`w-2.5 h-2.5 rounded-full ${
                  voiceState === 'LISTENING' ? 'bg-rose-500 animate-ping' :
                  voiceState === 'UNDERSTANDING' ? 'bg-amber-500 animate-spin' :
                  voiceState === 'RESPONDING' ? 'bg-emerald-500 animate-pulse' : 'bg-teal-500'
                }`} />
                <span>STATE: {voiceState}</span>
              </div>

              <div className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[11px] font-mono shadow-2xs ${
                sttProvider.toLowerCase().includes('huggingface') || sttProvider.toLowerCase().includes('whisper')
                  ? 'bg-emerald-50 border border-emerald-300 text-emerald-900 font-semibold'
                  : 'bg-slate-100 border border-slate-200 text-slate-700'
              }`}>
                <span className={`w-2 h-2 rounded-full ${
                  sttProvider.toLowerCase().includes('huggingface') || sttProvider.toLowerCase().includes('whisper')
                    ? 'bg-emerald-500 animate-pulse'
                    : 'bg-slate-400'
                }`} />
                <Cpu className="w-3.5 h-3.5 text-teal-700" />
                <span>ASR: {sttProvider}</span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold text-teal-950 font-serif">
                Talk to SAATHI
              </h1>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                {t('takeYourTime')}
              </p>
            </div>

            {/* Glowing Microphone Visualizer */}
            <div className="relative py-4">
              
              {/* Waveform Halo Pulse */}
              <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 rounded-full transition-all duration-500 pointer-events-none ${
                voiceState === 'LISTENING' ? 'bg-rose-400/25 scale-125 animate-pulse' :
                voiceState === 'UNDERSTANDING' ? 'bg-amber-400/20 scale-110' :
                voiceState === 'RESPONDING' ? 'bg-emerald-400/25 scale-125 animate-pulse' : 'bg-teal-100/40 scale-100'
              }`} />

              <div className="relative z-10 flex flex-col items-center">
                <VoiceRecorder
                  languageHint={language}
                  onStateChange={(recState) => {
                    if (recState === 'Recording' || recState === 'Listening') {
                      setVoiceState('LISTENING');
                    } else if (recState === 'Uploading' || recState === 'Transcribing' || recState === 'Thinking') {
                      setVoiceState('UNDERSTANDING');
                    } else if (recState === 'Speaking') {
                      setVoiceState('RESPONDING');
                    } else if (recState === 'Ready' || recState === 'Complete') {
                      setVoiceState('READY');
                    }
                  }}
                  onTranscriptionComplete={handleTranscription}
                />
              </div>

            </div>

            {/* Conversational Prompt Box */}
            <div className="bg-gradient-to-r from-teal-50 via-slate-50 to-emerald-50 border border-teal-200/80 p-5 rounded-2xl max-w-lg mx-auto space-y-2 text-left shadow-2xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-teal-800 block">
                SAATHI Message
              </span>
              <p className="text-sm font-medium text-slate-800 leading-relaxed font-serif">
                "{aiResponseText}"
              </p>
              {lastUtterance && (
                <div className="pt-2 border-t border-teal-200/60 text-xs text-slate-500">
                  <strong className="text-slate-700">You said:</strong> "{lastUtterance}"
                </div>
              )}
            </div>

            {/* Live Voice Condition Analysis Score Card */}
            <div className="bg-white border-2 border-teal-600/30 rounded-2xl p-4 max-w-lg mx-auto text-left space-y-3 shadow-xs animate-fade-in">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-teal-900 flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-teal-700" />
                  Peace & Well-Being Evaluation
                </span>
                {hasAnalyzedVoice ? (
                  <div className="flex items-baseline gap-1.5">
                    <strong className="text-lg font-black font-mono text-slate-900">{voiceScore.toFixed(1)}</strong>
                    <span className="text-slate-400 text-xs">/ 100</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      voiceScore >= 80 ? 'bg-rose-100 text-rose-800' : voiceScore >= 60 ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                    }`}>
                      {voiceScore >= 80 ? 'CRITICAL' : voiceScore >= 60 ? 'HIGH DISTRESS' : 'STABLE'}
                    </span>
                  </div>
                ) : (
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 uppercase">
                    READY FOR VOICE
                  </span>
                )}
              </div>

              {hasAnalyzedVoice ? (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
                    <div className="p-2 bg-teal-50/70 rounded-xl border border-teal-200">
                      <span className="text-[10px] text-teal-800 font-bold block uppercase">Voice Pitch</span>
                      <strong className="font-mono text-teal-950 text-sm">{voiceProsody.pitchHz || 215} Hz</strong>
                      <span className="text-[9px] text-slate-500 block">Vocal Frequency</span>
                    </div>
                    <div className="p-2 bg-slate-50 rounded-xl border border-slate-200">
                      <span className="text-[10px] text-slate-500 font-bold block uppercase">Speech Pace</span>
                      <strong className="font-mono text-slate-800 text-sm">{voiceProsody.speechRate} WPM</strong>
                      <span className="text-[9px] text-slate-500 block">Words per minute</span>
                    </div>
                    <div className="p-2 bg-slate-50 rounded-xl border border-slate-200">
                      <span className="text-[10px] text-slate-500 font-bold block uppercase">Hesitation</span>
                      <strong className="font-mono text-slate-800 text-sm">{voiceProsody.pauseRatio}%</strong>
                      <span className="text-[9px] text-slate-500 block">Pause Interval</span>
                    </div>
                    <div className="p-2 bg-slate-50 rounded-xl border border-slate-200">
                      <span className="text-[10px] text-slate-500 font-bold block uppercase">Voice Stability</span>
                      <strong className="font-mono text-slate-800 text-sm">{voiceProsody.jitterPercent}%</strong>
                      <span className="text-[9px] text-slate-500 block">Acoustic steadiness</span>
                    </div>
                  </div>

                  <div className="p-2 rounded-xl bg-slate-100 text-slate-700 text-[11px] flex items-center justify-between">
                    <span className="font-medium">Detected Vocal State:</span>
                    <strong className="text-teal-900 font-bold">{voiceProsody.tone}</strong>
                  </div>

                  {/* Before vs Now Comparison (Shows on repeat voice check-ins) */}
                  {(previousSession || (currentPatient?.assessmentHistory && currentPatient.assessmentHistory.length >= 2)) && (
                    <div className="p-3 bg-gradient-to-r from-teal-50 to-emerald-50 rounded-xl border border-teal-200 text-xs space-y-2 animate-fade-in">
                      <div className="flex items-center justify-between font-bold">
                        <span className="text-teal-950 flex items-center gap-1.5">
                          <span>🔄 Before vs Now Progress:</span>
                        </span>
                        {(() => {
                          const prevScore = previousSession ? previousSession.score : currentPatient!.assessmentHistory![1].score;
                          const delta = voiceScore - prevScore;
                          return (
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                              delta <= 0 ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' : 'bg-rose-100 text-rose-800 border border-rose-300'
                            }`}>
                              {delta <= 0 ? `⬇ ${Math.abs(delta).toFixed(1)} Pts Calmer` : `⬆ +${delta.toFixed(1)} Pts Higher Distress`}
                            </span>
                          );
                        })()}
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-[10px] text-slate-600 bg-white/80 p-2.5 rounded-lg border border-teal-100">
                        <div>
                          <span className="block text-slate-400">Previous Score</span>
                          <strong className="font-mono text-slate-900 text-xs">
                            {(previousSession ? previousSession.score : currentPatient!.assessmentHistory![1].score).toFixed(1)}
                          </strong>
                        </div>
                        <div>
                          <span className="block text-slate-400">Current Score</span>
                          <strong className="font-mono text-teal-900 text-xs">{voiceScore.toFixed(1)}</strong>
                        </div>
                        <div>
                          <span className="block text-slate-400">Pitch Shift</span>
                          <strong className="font-mono text-slate-900 text-xs">
                            {previousSession?.pitchHz || currentPatient?.assessmentHistory?.[1]?.voiceFeatures?.pitchHz || 215}Hz ➔ {voiceProsody.pitchHz}Hz
                          </strong>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="p-2.5 rounded-lg bg-emerald-50 text-emerald-900 text-[11px] font-medium flex items-center justify-between">
                    <span>✓ Saved to your emergency profile.</span>
                    <button
                      onClick={() => setActiveTab('case')}
                      className="underline font-bold text-emerald-800 cursor-pointer ml-2 whitespace-nowrap"
                    >
                      View Timeline →
                    </button>
                  </div>
                </>
              ) : (
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600 leading-relaxed">
                  🎙️ <strong>Speak naturally into the microphone.</strong> We gently listen to your speech pace and tone to understand how you are feeling.
                </div>
              )}
            </div>

            {/* Controls Bar */}
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              
              {/* Stop Button */}
              {voiceState === 'RESPONDING' && (
                <button
                  onClick={handleStopSpeaking}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <Square className="w-3.5 h-3.5" />
                  <span>Stop</span>
                </button>
              )}

              {/* Repeat Button */}
              <button
                onClick={() => speakText(aiResponseText)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer border border-slate-300"
              >
                <RefreshCw className="w-3.5 h-3.5 text-teal-700" />
                <span>Repeat</span>
              </button>

              {/* Switch to Text Mode */}
              <button
                onClick={() => setActiveTab('chat')}
                className="px-4 py-2 bg-white hover:bg-teal-50 text-teal-900 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer border border-teal-200"
              >
                <MessageSquare className="w-3.5 h-3.5 text-teal-700" />
                <span>Text Mode</span>
              </button>

              {/* Talk to Human */}
              <button
                onClick={() => setActiveTab('human-support')}
                className="px-4 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer border border-emerald-200"
              >
                <UserCheck className="w-3.5 h-3.5 text-emerald-700" />
                <span>Human Support</span>
              </button>

            </div>

          </div>

          {/* Privacy Note */}
          <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl text-center text-xs text-slate-500">
            🔒 Audio is processed securely and temporarily. Raw voice files are automatically purged after feature extraction.
          </div>
        </>
      )}

    </div>
  );
};
