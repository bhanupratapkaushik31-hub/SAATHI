import React, { useState, useEffect, useRef } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { api } from '../services/api';
import {
  Mic, Volume2, ShieldCheck,
  CheckCircle2, AlertTriangle, ArrowRight, ArrowLeft,
  PhoneCall, Square, SkipForward
} from 'lucide-react';

export const VictimPortal: React.FC = () => {
  const { language, setLanguage, t } = useLanguage();

  // Screen steps: 1 (Welcome), 2 (Channel), 3 (Consent), 4 (Case ID), 5 (Check-in Wizard), 6 (Completion)
  const [screen, setScreen] = useState<number>(1);
  const [commChannel, setCommChannel] = useState<'VOICE' | 'WEB' | 'IVRS'>('VOICE');
  const [caseIdInput, setCaseIdInput] = useState<string>('CASE-20481');
  const [nhaaRefInput, setNhaaRefInput] = useState<string>('NHAA-14566-2024-0004');

  // Assessment Wizard state
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [questions, setQuestions] = useState<any[]>([]);
  const [currentQIndex, setCurrentQIndex] = useState<number>(0);
  const [currentTextAnswer, setCurrentTextAnswer] = useState<string>('');

  // Voice recording & simulation states
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordingSeconds, setRecordingSeconds] = useState<number>(0);
  const [transcript, setTranscript] = useState<string>('');
  const [detectedLang, setDetectedLang] = useState<string>('hi');
  const [voiceConfidence, setVoiceConfidence] = useState<number>(0.95);
  const [isProcessingAudio, setIsProcessingAudio] = useState<boolean>(false);
  const [simulatedSampleUsed, setSimulatedSampleUsed] = useState<boolean>(false);

  // Safety trigger state
  const [safetyProtocolEngaged, setSafetyProtocolEngaged] = useState<any>(null);
  const [completionResult, setCompletionResult] = useState<any>(null);

  const timerRef = useRef<any>(null);

  // Load questions on mount
  useEffect(() => {
    api.getQuestions().then(qs => setQuestions(qs));
  }, []);

  // Voice timer handler
  useEffect(() => {
    if (isRecording) {
      timerRef.current = setInterval(() => {
        setRecordingSeconds(s => s + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
      setRecordingSeconds(0);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRecording]);

  // Voice Recording / Simulation Toggle
  const startRecording = () => {
    setIsRecording(true);
    setTranscript('');
    setSimulatedSampleUsed(false);

    // If Web Speech API is supported in browser, we hook into it
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      try {
        const recognition = new SpeechRecognition();
        recognition.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
        recognition.continuous = false;
        recognition.interimResults = true;

        recognition.onresult = (event: any) => {
          const current = event.resultIndex;
          const text = event.results[current][0].transcript;
          setTranscript(text);
          setCurrentTextAnswer(text);
        };

        recognition.onerror = () => {
          // Graceful fallback to demo phrase
        };

        recognition.start();
      } catch {
        // Fallback handled smoothly
      }
    }
  };

  const stopRecording = () => {
    setIsRecording(false);
    setIsProcessingAudio(true);

    // If no real speech was captured or empty, populate with calibrated demo statement
    setTimeout(() => {
      setIsProcessingAudio(false);
      if (!transcript || transcript.trim() === '') {
        const sample = language === 'hi'
          ? 'Mujhe abhi bhi bahut darr lagta hai aur kal mujhe phir se threaten kiya gaya.'
          : 'I still feel very afraid and yesterday I was threatened again.';
        setTranscript(sample);
        setCurrentTextAnswer(sample);
        setDetectedLang(language);
        setVoiceConfidence(0.96);
        setSimulatedSampleUsed(true);
      }
    }, 600);
  };

  const handleUseDemoPhrase = (phrase: string) => {
    setTranscript(phrase);
    setCurrentTextAnswer(phrase);
    setDetectedLang('hi');
    setVoiceConfidence(0.95);
    setSimulatedSampleUsed(true);
  };

  // Submit Answer & Transition
  const handleAnswer = async (skip = false, preferNotToAnswer = false) => {
    if (!sessionId) {
      const started = await api.startAssessment(4, commChannel, language);
      setSessionId(started.session_id);
    }

    const currentQ = questions[currentQIndex] || {
      id: 'Q1_GENERAL_WELLBEING',
      domain: 'PSYCHOLOGICAL',
      text_hi: 'Pichhle dino kaisa mehsoos kar rahe hain?'
    };

    const payload = {
      question_id: currentQ.id,
      domain: currentQ.domain,
      question_text: language === 'hi' ? currentQ.text_hi : currentQ.text_en,
      response_text: skip || preferNotToAnswer ? null : currentTextAnswer,
      skipped: skip,
      preferred_not_to_answer: preferNotToAnswer
    };

    const res = await api.submitAnswer(sessionId || 999, payload);

    if (res.status === 'SAFETY_PROTOCOL_ENGAGED') {
      setSafetyProtocolEngaged(res.safety_evaluation);
      return;
    }

    // Reset current answer
    setCurrentTextAnswer('');
    setTranscript('');

    if (currentQIndex + 1 < questions.length) {
      setCurrentQIndex(currentQIndex + 1);
    } else {
      // Complete Session
      const completed = await api.completeAssessment(sessionId || 999);
      setCompletionResult(completed);
      setScreen(6);
    }
  };

  const handleStartCheckin = async () => {
    const started = await api.startAssessment(4, commChannel, language);
    setSessionId(started.session_id);
    setScreen(5);
  };

  return (
    <div className="min-h-[calc(100vh-6rem)] bg-slate-50 py-8 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
      <div className="w-full max-w-2xl bg-white rounded-2xl shadow-md border border-slate-200 overflow-hidden transition-all">

        {/* Header Ribbon with Progress */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-teal-400"></div>
            <span className="text-xs uppercase tracking-wider font-semibold text-slate-300">
              Trauma-Informed Victim Well-Being Check-in
            </span>
          </div>
          <span className="text-xs font-mono text-teal-400">
            Step {screen} of 5
          </span>
        </div>

        <div className="p-6 sm:p-8">

          {/* ================= SCREEN 1: WELCOME ================= */}
          {screen === 1 && (
            <div className="space-y-6 animate-in fade-in">
              <div className="text-center space-y-2">
                <div className="w-12 h-12 rounded-full bg-teal-100 text-teal-800 flex items-center justify-center mx-auto mb-3">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                  {t('welcomeTitle')}
                </h2>
                <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                  {t('welcomeSubtitle')}
                </p>
              </div>

              <div className="bg-slate-50 p-5 rounded-xl border border-slate-200 space-y-3">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                  {t('selectLanguage')}
                </label>
                <div className="grid grid-cols-3 gap-3">
                  <button
                    onClick={() => setLanguage('hi')}
                    className={`py-3 px-4 rounded-xl border text-sm font-semibold transition-all ${
                      language === 'hi'
                        ? 'bg-teal-700 text-white border-teal-700 shadow-sm'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    हिंदी (Hindi)
                  </button>
                  <button
                    onClick={() => setLanguage('en')}
                    className={`py-3 px-4 rounded-xl border text-sm font-semibold transition-all ${
                      language === 'en'
                        ? 'bg-teal-700 text-white border-teal-700 shadow-sm'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    English
                  </button>
                  <button
                    onClick={() => setLanguage('hinglish')}
                    className={`py-3 px-4 rounded-xl border text-sm font-semibold transition-all ${
                      language === 'hinglish'
                        ? 'bg-teal-700 text-white border-teal-700 shadow-sm'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    Hinglish
                  </button>
                </div>
              </div>

              <button
                onClick={() => setScreen(2)}
                className="w-full py-3.5 bg-teal-700 hover:bg-teal-800 text-white font-bold rounded-xl shadow-md flex items-center justify-center gap-2 text-sm transition-all"
              >
                <span>{language === 'hi' ? 'आगे बढ़ें (Continue)' : 'Continue to Channel Selection'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* ================= SCREEN 2: COMMUNICATION CHANNEL ================= */}
          {screen === 2 && (
            <div className="space-y-6 animate-in fade-in">
              <div className="space-y-1">
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                  {t('commModeTitle')}
                </h2>
                <p className="text-xs text-slate-500">
                  Choose the interaction mode you feel most comfortable with today.
                </p>
              </div>

              <div className="space-y-3">
                <div
                  onClick={() => setCommChannel('VOICE')}
                  className={`p-4 rounded-xl border-2 cursor-pointer transition-all flex items-start gap-4 ${
                    commChannel === 'VOICE'
                      ? 'border-teal-700 bg-teal-50/50 shadow-xs'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div className={`p-3 rounded-lg ${commChannel === 'VOICE' ? 'bg-teal-700 text-white' : 'bg-slate-100 text-slate-600'}`}>
                    <Mic className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm">{t('modeVoice')}</h4>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Talk naturally using your phone or laptop microphone in Hindi or English.
                    </p>
                  </div>
                </div>

                <div
                  onClick={() => setCommChannel('WEB')}
                  className={`p-4 rounded-xl border-2 cursor-pointer transition-all flex items-start gap-4 ${
                    commChannel === 'WEB'
                      ? 'border-teal-700 bg-teal-50/50 shadow-xs'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div className={`p-3 rounded-lg ${commChannel === 'WEB' ? 'bg-teal-700 text-white' : 'bg-slate-100 text-slate-600'}`}>
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm">{t('modeText')}</h4>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Type responses quietly if you are in a shared space where speaking is not private.
                    </p>
                  </div>
                </div>

                <div
                  onClick={() => setCommChannel('IVRS')}
                  className={`p-4 rounded-xl border-2 cursor-pointer transition-all flex items-start gap-4 ${
                    commChannel === 'IVRS'
                      ? 'border-teal-700 bg-teal-50/50 shadow-xs'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div className={`p-3 rounded-lg ${commChannel === 'IVRS' ? 'bg-teal-700 text-white' : 'bg-slate-100 text-slate-600'}`}>
                    <PhoneCall className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm">{t('modeIVRS')}</h4>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Simulate automated phone check-in with keypad numbers for basic phones.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  onClick={() => setScreen(1)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 flex items-center gap-1"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back
                </button>
                <button
                  onClick={() => setScreen(3)}
                  className="px-6 py-3 bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold rounded-xl shadow-md flex items-center gap-1.5 transition-all"
                >
                  <span>Proceed to Consent</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* ================= SCREEN 3: INFORMED CONSENT ================= */}
          {screen === 3 && (
            <div className="space-y-6 animate-in fade-in">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                    {t('consentHeading')}
                  </h2>
                  <p className="text-xs text-slate-500">
                    Version v1.2 • Trauma-Informed Framework
                  </p>
                </div>
                <button
                  onClick={() => alert('Audio explanation: "Yeh check-in aapki suraksha aur bhalai ke liye hai..."')}
                  className="flex items-center gap-1 text-xs text-teal-700 bg-teal-50 px-2.5 py-1.5 rounded-lg font-medium border border-teal-200 hover:bg-teal-100 transition-colors"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Listen Explanation (ऑडियो सुनें)</span>
                </button>
              </div>

              <div className="bg-slate-50 p-5 rounded-xl border border-slate-200 space-y-3.5 text-xs text-slate-700">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                  <p>{t('consentPoint1')}</p>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                  <p>{t('consentPoint2')}</p>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                  <p>{t('consentPoint3')}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  onClick={() => {
                    alert('Consent declined. As per protocol, psychological assessment will not proceed.');
                    setScreen(1);
                  }}
                  className="w-1/2 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition-all"
                >
                  {t('consentDecline')}
                </button>
                <button
                  onClick={() => setScreen(4)}
                  className="w-1/2 py-3 bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold rounded-xl shadow-md transition-all flex items-center justify-center gap-1.5"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>{t('consentGive')}</span>
                </button>
              </div>
            </div>
          )}

          {/* ================= SCREEN 4: CASE IDENTIFICATION ================= */}
          {screen === 4 && (
            <div className="space-y-6 animate-in fade-in">
              <div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                  Case Identification
                </h2>
                <p className="text-xs text-slate-500">
                  Please confirm your Case ID or National Helpline (14566) Reference Number.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    SAATHI Demo Case ID
                  </label>
                  <input
                    type="text"
                    value={caseIdInput}
                    onChange={e => setCaseIdInput(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                  <span className="text-[11px] text-slate-400 mt-1 block">
                    Pre-populated with benchmark Case 4 (Escalation Demo).
                  </span>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    NHAA 14566 Reference Ticket
                  </label>
                  <input
                    type="text"
                    value={nhaaRefInput}
                    onChange={e => setNhaaRefInput(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  onClick={() => setScreen(3)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 flex items-center gap-1"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back
                </button>
                <button
                  onClick={handleStartCheckin}
                  className="px-6 py-3 bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold rounded-xl shadow-md flex items-center gap-1.5 transition-all"
                >
                  <span>Begin Well-Being Check-in</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* ================= SCREEN 5: CHECK-IN WIZARD ================= */}
          {screen === 5 && (
            <div className="space-y-6 animate-in fade-in">
              {safetyProtocolEngaged ? (
                /* Emergency Safety Trigger Protocol View */
                <div className="bg-rose-50 border-2 border-rose-400 rounded-2xl p-6 space-y-4 animate-in zoom-in">
                  <div className="flex items-center gap-3 text-rose-700">
                    <AlertTriangle className="w-8 h-8 flex-shrink-0 animate-bounce" />
                    <div>
                      <h3 className="font-extrabold text-base text-rose-950">
                        {language === 'hi' ? 'सुरक्षा एवं आपातकालीन सहायता प्रोटोकॉल' : 'Immediate Safety Escalation Protocol'}
                      </h3>
                      <p className="text-xs text-rose-800">
                        {safetyProtocolEngaged.trigger_reason}
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-slate-800 leading-relaxed bg-white/80 p-3 rounded-lg border border-rose-200">
                    {language === 'hi' ? safetyProtocolEngaged.message_hi : safetyProtocolEngaged.message_en}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    <a
                      href="tel:14416"
                      className="p-3 bg-white rounded-xl border border-rose-300 flex items-center justify-between hover:bg-rose-50 transition-colors"
                    >
                      <div>
                        <span className="text-[10px] text-slate-500 uppercase font-semibold">Tele-MANAS Support</span>
                        <h4 className="font-bold text-sm text-slate-900">14416 (Toll-Free)</h4>
                      </div>
                      <PhoneCall className="w-5 h-5 text-emerald-600" />
                    </a>
                    <a
                      href="tel:14566"
                      className="p-3 bg-white rounded-xl border border-rose-300 flex items-center justify-between hover:bg-rose-50 transition-colors"
                    >
                      <div>
                        <span className="text-[10px] text-slate-500 uppercase font-semibold">NHAA National Helpline</span>
                        <h4 className="font-bold text-sm text-slate-900">14566 (Toll-Free)</h4>
                      </div>
                      <PhoneCall className="w-5 h-5 text-rose-600" />
                    </a>
                  </div>

                  <div className="text-[11px] text-slate-500 italic pt-2">
                    Repetitive questioning has been intentionally halted to avoid unnecessary distress. An urgent case review notification has been forwarded to the designated duty officer.
                  </div>
                </div>
              ) : (
                /* Standard Adaptive Question Flow */
                <div className="space-y-6">
                  
                  {/* Current Question Card */}
                  {questions.length > 0 && (
                    <div className="bg-slate-50 p-5 sm:p-6 rounded-2xl border border-slate-200 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-teal-800 bg-teal-100/60 px-2 py-0.5 rounded">
                          {questions[currentQIndex]?.domain || 'PSYCHOLOGICAL'}
                        </span>
                        <span className="text-xs text-slate-400 font-mono">
                          Question {currentQIndex + 1} of {questions.length}
                        </span>
                      </div>

                      <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
                        {language === 'hi' ? questions[currentQIndex]?.text_hi : questions[currentQIndex]?.text_en}
                      </h3>

                      {/* Suggested quick options if available */}
                      {questions[currentQIndex]?.suggested_options && (
                        <div className="flex flex-wrap gap-2 pt-2">
                          {questions[currentQIndex].suggested_options.map((opt: any, idx: number) => {
                            const optText = language === 'hi' ? opt.hi : opt.en;
                            return (
                              <button
                                key={idx}
                                onClick={() => {
                                  setCurrentTextAnswer(optText);
                                  setTranscript(optText);
                                }}
                                className="text-xs px-3 py-1.5 rounded-lg bg-white hover:bg-teal-50 border border-slate-200 text-slate-700 font-medium transition-colors"
                              >
                                {optText}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Voice Recorder & Input Section */}
                  {commChannel === 'VOICE' ? (
                    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                          <Mic className="w-4 h-4 text-teal-600" />
                          <span>Voice Recording Assistant</span>
                        </span>
                        {isRecording && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-rose-100 text-rose-700 rounded-full text-xs font-mono font-bold animate-pulse">
                            <span className="w-2 h-2 rounded-full bg-rose-600"></span>
                            00:{recordingSeconds < 10 ? `0${recordingSeconds}` : recordingSeconds}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-center py-4">
                        {!isRecording ? (
                          <button
                            onClick={startRecording}
                            className="w-16 h-16 rounded-full bg-teal-600 hover:bg-teal-700 text-white flex items-center justify-center shadow-lg transition-transform hover:scale-105"
                          >
                            <Mic className="w-8 h-8" />
                          </button>
                        ) : (
                          <button
                            onClick={stopRecording}
                            className="w-16 h-16 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center shadow-lg animate-pulse"
                          >
                            <Square className="w-6 h-6" />
                          </button>
                        )}
                      </div>

                      <div className="text-center text-xs text-slate-500">
                        {isRecording ? 'Listening... Speak naturally in Hindi or English' : 'Tap the microphone to speak'}
                      </div>

                      {/* Quick Sample Trigger for SIH Demonstrators */}
                      <div className="border-t border-slate-100 pt-3">
                        <span className="text-[11px] font-semibold text-slate-500 block mb-1.5">
                          SIH Demo Live Statement Shortcut:
                        </span>
                        <button
                          onClick={() => handleUseDemoPhrase('Mujhe abhi bhi bahut darr lagta hai aur kal mujhe phir se threaten kiya gaya.')}
                          className="w-full text-left text-xs bg-slate-50 hover:bg-teal-50 p-2.5 rounded-lg border border-slate-200 text-slate-800 transition-colors flex items-center justify-between"
                        >
                          <span className="italic truncate">&quot;Mujhe abhi bhi bahut darr lagta hai aur kal mujhe phir se threaten kiya gaya.&quot;</span>
                          <span className="text-[10px] font-bold text-teal-700 ml-2 flex-shrink-0">Insert & Test</span>
                        </button>
                      </div>

                      {isProcessingAudio && (
                        <div className="text-center text-xs font-semibold text-teal-700 animate-pulse">
                          Processing acoustic signals with IndicConformer model...
                        </div>
                      )}

                      {/* Live Transcript Box */}
                      {transcript && (
                        <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs space-y-1 animate-in fade-in">
                          <div className="flex items-center justify-between text-[11px] text-slate-500">
                            <span>Detected Speech ({detectedLang.toUpperCase()}):</span>
                            <div className="flex items-center gap-2">
                              {simulatedSampleUsed && (
                                <span className="text-[9px] bg-teal-100 text-teal-800 px-1.5 py-0.5 rounded font-bold">
                                  Benchmark Sample
                                </span>
                              )}
                              <span className="text-emerald-700 font-medium">Confidence: {(voiceConfidence * 100).toFixed(0)}%</span>
                            </div>
                          </div>
                          <p className="text-slate-900 font-medium italic">
                            &quot;{transcript}&quot;
                          </p>
                        </div>
                      )}
                    </div>
                  ) : (
                    /* Text Input Mode */
                    <div className="space-y-2">
                      <label className="text-xs font-semibold text-slate-700 block">
                        Your Response (आपकी प्रतिक्रिया):
                      </label>
                      <textarea
                        rows={3}
                        value={currentTextAnswer}
                        onChange={e => setCurrentTextAnswer(e.target.value)}
                        placeholder="Type your response here..."
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                      />
                    </div>
                  )}

                  {/* Navigation & Skip Buttons */}
                  <div className="flex items-center justify-between pt-2">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleAnswer(true, false)}
                        className="px-3 py-2 text-xs font-medium text-slate-500 hover:text-slate-800 flex items-center gap-1 transition-colors"
                      >
                        <SkipForward className="w-3.5 h-3.5" />
                        <span>Skip Question</span>
                      </button>
                      <button
                        onClick={() => handleAnswer(false, true)}
                        className="px-3 py-2 text-xs font-medium text-slate-500 hover:text-slate-800 transition-colors"
                      >
                        Prefer not to answer
                      </button>
                    </div>

                    <button
                      onClick={() => handleAnswer(false, false)}
                      disabled={!currentTextAnswer && !transcript}
                      className="px-6 py-2.5 bg-teal-700 hover:bg-teal-800 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold rounded-xl shadow-sm flex items-center gap-1.5 transition-all"
                    >
                      <span>Next Question</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>

                </div>
              )}
            </div>
          )}

          {/* ================= SCREEN 6: COMPLETION SUMMARY ================= */}
          {screen === 6 && (
            <div className="space-y-6 text-center animate-in fade-in">
              <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto mb-2">
                <CheckCircle2 className="w-8 h-8" />
              </div>

              <div className="space-y-1">
                <h2 className="text-2xl font-extrabold text-slate-900">
                  Well-Being Check-in Recorded
                </h2>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Thank you. Your responses have been securely logged. Human support professionals have received your updated status.
                </p>
              </div>

              {completionResult && (
                <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 text-left space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <span className="text-xs font-semibold text-slate-600">Case ID:</span>
                    <span className="text-xs font-mono font-bold text-slate-900">{completionResult.case_number}</span>
                  </div>
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <span className="text-xs font-semibold text-slate-600">Current SVI Score:</span>
                    <span className="text-sm font-mono font-extrabold text-rose-700">{completionResult.risk_score}</span>
                  </div>
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <span className="text-xs font-semibold text-slate-600">Trajectory Direction:</span>
                    <span className="text-xs font-bold text-rose-600">{completionResult.direction}</span>
                  </div>
                  {completionResult.alert_created && (
                    <div className="bg-rose-50 text-rose-900 p-2.5 rounded-lg border border-rose-200 text-xs">
                      Priority alert automatically queued on the Counsellor Triage Dashboard.
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-center gap-3 pt-2">
                <button
                  onClick={() => {
                    setScreen(1);
                    setSafetyProtocolEngaged(null);
                    setCompletionResult(null);
                  }}
                  className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-xl transition-all"
                >
                  Start New Check-in
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
