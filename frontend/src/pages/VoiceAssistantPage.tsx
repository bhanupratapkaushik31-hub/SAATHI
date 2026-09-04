import React, { useState, useEffect, useRef } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { VoiceRecorder } from '../components/common/VoiceRecorder';
import { conversationService } from '../services/conversationService';
import {
  ArrowLeft, Square, RefreshCw, UserCheck, Heart, MessageSquare, Cpu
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
  const [voiceState, setVoiceState] = useState<VoiceStatusState>('READY');
  const [lastUtterance, setLastUtterance] = useState<string>('');
  const [aiResponseText, setAiResponseText] = useState<string>(
    "Hello. I'm SAATHI. I'm here to listen and support you. You can speak naturally in your own words."
  );
  const [showSafetyAlert, setShowSafetyAlert] = useState<boolean>(false);
  const [sessionId, setSessionId] = useState<string>('VOICE_SESSION_DEFAULT');
  const [sttProvider, setSttProvider] = useState<string>('Mock-IndicConformer');

  const synthRef = useRef<SpeechSynthesisUtterance | null>(null);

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
          setSttProvider(data.stt_provider || data.stt_class || 'Unknown');
        }
      } catch {
        setSttProvider('Mock-IndicConformer');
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
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setVoiceState('READY');
  };

  const handleTranscription = (res: any) => {
    const transcript = res.transcript || '';
    setLastUtterance(transcript);
    setVoiceState('UNDERSTANDING');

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

              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-mono">
                <Cpu className="w-3 h-3" />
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
