import React, { useState, useEffect } from 'react';
import { safeFetch } from '../services/apiClient';
import {
  PhoneCall, Volume2, Send, Smartphone,
  Mic, ShieldAlert, CheckCircle2,
  RefreshCw, PhoneOff
} from 'lucide-react';

export const IVRSDemoPage: React.FC = () => {
  const [callActive, setCallActive] = useState<boolean>(true);
  const [currentPrompt, setCurrentPrompt] = useState<string>(
    'सारथी में आपका स्वागत है। अपने मौजूदा मामले को जारी रखने के लिए 1 दबाएं या "कंटिन्यू" कहें। नई शिकायत के लिए 2 दबाएं। सुरक्षा सहायता के लिए 3 दबाएं। अधिकारी से बात करने के लिए 4 दबाएं। भाषा बदलने के लिए 5 दबाएं। दोबारा सुनने के लिए 9 दबाएं, कॉल समाप्त करने के लिए 0 दबाएं।'
  );
  const [lastInput, setLastInput] = useState<{ mode: string; value: string } | null>(null);
  const [spokenText, setSpokenText] = useState<string>('');
  const [isEmergency, setIsEmergency] = useState<boolean>(false);
  const [menuLevel, setMenuLevel] = useState<number>(1);
  const caseNumber = 'SAATHI-IND-2026-0001042';
  const pendingStage = 'SAFETY';
  const [sessionId] = useState<string>('ivrs_call_demo_7788');

  // SMS Simulator states
  const [smsPhone, setSmsPhone] = useState<string>('+91 98765 43210');
  const [smsResult, setSmsResult] = useState<any>(null);
  const [isSendingSms, setIsSendingSms] = useState<boolean>(false);

  // Initialize IVRS webhook on mount
  useEffect(() => {
    safeFetch<any>('/v1/ivrs/webhook', {
      method: 'POST',
      body: JSON.stringify({
        CallSid: 'CA-DEMO-7788',
        From: smsPhone,
        To: '14566'
      })
    }, null).then(res => {
      if (res?.prompt_text) {
        setCurrentPrompt(res.prompt_text);
      }
    }).catch(() => {});
  }, [smsPhone]);

  const sendInputToIVRS = async (inputType: 'DTMF' | 'SPEECH', digits?: string, speechText?: string) => {
    if (!callActive) return;
    setLastInput({ mode: inputType, value: digits || speechText || '' });

    try {
      const res = await safeFetch<any>('/v1/ivrs/input', {
        method: 'POST',
        body: JSON.stringify({
          session_id: sessionId,
          input_type: inputType,
          digits,
          speech_text: speechText
        })
      }, null);

      if (res) {
        setCurrentPrompt(res.prompt_text);
        setMenuLevel(res.current_menu_level);
        setIsEmergency(res.is_emergency);
        if (res.hangup) {
          setCallActive(false);
        }
      }
    } catch {
      // Offline fallback handling
      if (digits === '3' || (speechText && speechText.toLowerCase().includes('khatra'))) {
        setIsEmergency(true);
        setCurrentPrompt('आपकी सुरक्षा हमारी सर्वोच्च प्राथमिकता है। तत्काल सहायता अधिकारी को सूचित कर दिया गया है।');
      } else if (digits === '1' || (speechText && speechText.toLowerCase().includes('continue'))) {
        setCurrentPrompt(`मूल्यांकन जारी है। वर्तमान चरण: ${pendingStage}। क्या आप अभी सुरक्षित हैं?`);
        setMenuLevel(2);
      } else if (digits === '0') {
        setCurrentPrompt('सारथी हेल्पलाइन पर संपर्क करने के लिए धन्यवाद। सुरक्षित रहें। नमस्ते।');
        setCallActive(false);
      }
    }
  };

  const handleKeyPress = (digit: string) => {
    sendInputToIVRS('DTMF', digit, undefined);
  };

  const handleSpokenSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!spokenText.trim()) return;
    sendInputToIVRS('SPEECH', undefined, spokenText.trim());
    setSpokenText('');
  };

  const handleQuickSpokenPhrase = (phrase: string) => {
    sendInputToIVRS('SPEECH', undefined, phrase);
  };

  const handleRestartCall = () => {
    setCallActive(true);
    setIsEmergency(false);
    setMenuLevel(1);
    setLastInput(null);
    setCurrentPrompt(
      'सारथी में आपका स्वागत है। अपने मौजूदा मामले को जारी रखने के लिए 1 दबाएं या "कंटिन्यू" कहें। नई शिकायत के लिए 2 दबाएं। सुरक्षा सहायता के लिए 3 दबाएं। अधिकारी से बात करने के लिए 4 दबाएं।'
    );
  };

  const handleSendSMS = async () => {
    setIsSendingSms(true);
    try {
      const res = await safeFetch<any>('/v1/conversation/verify-case', {
        method: 'POST',
        body: JSON.stringify({ phone_or_ref: smsPhone })
      }, {
        status: 'CHALLENGE_ISSUED',
        delivery_channel: 'SMS_DISPATCH',
        hint: 'Verification OTP sent to +91 98765 43210 (Demo: 14566)'
      });
      setSmsResult(res);
    } finally {
      setIsSendingSms(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-6">

        {/* Page Header */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-teal-50 text-teal-700">
                <PhoneCall className="w-5 h-5" />
              </span>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                IVRS Telephony & Speech-First Helpline (NHAA 14566)
              </h1>
            </div>
            <p className="text-xs text-slate-500">
              Interactive Voice Response System simulation for rural, low-literacy, and non-smartphone users. Supports Speech-First vernacular AI and DTMF keypad fallback.
            </p>
          </div>

          <div className="flex items-center gap-2 bg-teal-50 text-teal-900 px-3.5 py-1.5 rounded-2xl border border-teal-200 text-xs font-bold">
            <span>Case Linked:</span>
            <span className="font-mono text-teal-700">{caseNumber}</span>
          </div>
        </div>

        {/* Main Grid: Virtual Phone Mockup + Telephony Controls */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          
          {/* Left Column: Virtual Telephony Screen (7 cols) */}
          <div className="md:col-span-7 bg-white p-6 rounded-3xl border border-slate-200 shadow-md space-y-6">
            
            {/* Phone Screen Mockup */}
            <div className="bg-slate-950 text-white rounded-2xl p-5 border border-slate-800 shadow-inner space-y-4">
              <div className="flex items-center justify-between text-xs text-slate-400 border-b border-slate-800 pb-2">
                <span className="flex items-center gap-1.5 font-semibold">
                  <span className={`w-2.5 h-2.5 rounded-full ${callActive ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'}`}></span>
                  {callActive ? 'Active Call • NHAA Toll-Free 14566' : 'Call Terminated'}
                </span>
                <span className="font-mono text-teal-400">01:14</span>
              </div>

              {/* Emergency Banner during call */}
              {isEmergency && (
                <div className="p-3 rounded-xl bg-rose-950 border border-rose-600 text-rose-200 text-xs flex items-center gap-2 animate-pulse">
                  <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0" />
                  <div>
                    <strong className="block">Immediate Safety Protocol Triggered!</strong>
                    <span>Emergency alert dispatched to district police liaison and counsellor.</span>
                  </div>
                </div>
              )}

              {/* Spoken Voice Prompt Box */}
              <div className="bg-slate-900/90 p-4 rounded-xl border border-slate-800 text-xs space-y-2">
                <div className="flex items-center justify-between text-teal-300 font-bold">
                  <span className="flex items-center gap-1.5">
                    <Volume2 className="w-4 h-4 text-teal-400 animate-pulse" />
                    <span>IVRS Voice Prompt (सारथी आवाज़):</span>
                  </span>
                  <span className="text-[10px] text-slate-400 uppercase font-mono">Menu Level {menuLevel}</span>
                </div>
                <p className="text-slate-100 leading-relaxed italic text-[13px]">
                  &quot;{currentPrompt}&quot;
                </p>
              </div>

              {/* Registered Input Feedback */}
              {lastInput && (
                <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs flex items-center justify-between">
                  <span className="text-slate-400">Last Input Received:</span>
                  <span className="font-bold text-teal-300 font-mono">
                    [{lastInput.mode}] &quot;{lastInput.value}&quot;
                  </span>
                </div>
              )}
            </div>

            {/* Speech-First Vernacular Interaction Box (Req 16) */}
            <div className="p-4 rounded-2xl bg-teal-50/70 border border-teal-200 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-teal-900 uppercase flex items-center gap-1.5">
                  <Mic className="w-4 h-4 text-teal-700" />
                  <span>Speech-First Option: &quot;Speak Your Choice&quot;</span>
                </span>
                <span className="text-[10px] text-teal-700 bg-teal-100 px-2 py-0.5 rounded-md font-bold">
                  NLP Voice Parser
                </span>
              </div>

              <form onSubmit={handleSpokenSubmit} className="flex gap-2">
                <input
                  type="text"
                  value={spokenText}
                  onChange={(e) => setSpokenText(e.target.value)}
                  placeholder='Speak or type: e.g. "Mujhe apna case continue karna hai"'
                  disabled={!callActive}
                  className="flex-1 px-3.5 py-2 text-xs rounded-xl border border-teal-300 bg-white text-slate-900 outline-none focus:ring-2 focus:ring-teal-600 disabled:opacity-50"
                />
                <button
                  type="submit"
                  disabled={!callActive || !spokenText.trim()}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-teal-700 text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
                >
                  Speak / Submit
                </button>
              </form>

              {/* Quick Spoken Vernacular Buttons */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => handleQuickSpokenPhrase('Mujhe apna case continue karna hai')}
                  disabled={!callActive}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white text-slate-700 border border-teal-200 hover:border-teal-400 cursor-pointer"
                >
                  &quot;Mujhe continue karna hai&quot; (Key 1)
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickSpokenPhrase('Bohot bada khatra hai, bachao')}
                  disabled={!callActive}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-rose-50 text-rose-800 border border-rose-200 hover:border-rose-400 cursor-pointer"
                >
                  &quot;Bohot khatra hai&quot; (Emergency Key 3)
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickSpokenPhrase('Mujhe officer se baat karni hai')}
                  disabled={!callActive}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white text-slate-700 border border-teal-200 hover:border-teal-400 cursor-pointer"
                >
                  &quot;Officer se baat karni hai&quot; (Key 4)
                </button>
              </div>
            </div>

            {/* DTMF Keypad (Req 15) */}
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-500 font-bold">
                <span>Fallback: DTMF Feature Phone Keypad</span>
                <span>Touch tone simulator</span>
              </div>

              <div className="grid grid-cols-3 gap-3">
                {[
                  { num: '1', label: 'Continue Case' },
                  { num: '2', label: 'Report Concern' },
                  { num: '3', label: 'Safety (SOS)' },
                  { num: '4', label: 'Support Staff' },
                  { num: '5', label: 'Change Lang' },
                  { num: '6', label: 'MNO / Info' },
                  { num: '7', label: 'Status' },
                  { num: '8', label: 'Resources' },
                  { num: '9', label: 'Repeat Menu' },
                  { num: '*', label: 'Back' },
                  { num: '0', label: 'Exit Call' },
                  { num: '#', label: 'Help' },
                ].map((k) => (
                  <button
                    key={k.num}
                    onClick={() => handleKeyPress(k.num)}
                    disabled={!callActive}
                    className={`p-3 rounded-2xl border text-center transition-all cursor-pointer ${
                      k.num === '3'
                        ? 'bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100'
                        : k.num === '1'
                        ? 'bg-teal-50 border-teal-200 text-teal-800 hover:bg-teal-100'
                        : 'bg-slate-50 border-slate-200 text-slate-800 hover:bg-slate-100'
                    } disabled:opacity-40 disabled:cursor-not-allowed`}
                  >
                    <span className="text-base font-black block">{k.num}</span>
                    <span className="text-[10px] text-slate-500 block truncate">{k.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Call Action Bar */}
            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <button
                onClick={handleRestartCall}
                className="px-4 py-2 rounded-xl text-xs font-bold border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Restart Call</span>
              </button>

              <button
                onClick={() => setCallActive(false)}
                disabled={!callActive}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <PhoneOff className="w-4 h-4" />
                <span>Hang Up</span>
              </button>
            </div>
          </div>

          {/* Right Column: Case Continuity & SMS Gateway Simulation (5 cols) */}
          <div className="md:col-span-5 space-y-6">
            
            {/* Omnichannel Case Context Card */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <CheckCircle2 className="w-4 h-4 text-teal-700" />
                <h2 className="text-sm font-bold text-slate-900">Omnichannel Case Continuity</h2>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                When the victim called from their registered number, SAATHI automatically resolved their <strong>SAATHI Case ID</strong> without requiring re-registration.
              </p>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Case ID:</span>
                  <span className="font-mono font-bold text-slate-900">{caseNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Origin Channel:</span>
                  <span className="font-bold text-teal-700">WEB (Complainant Portal)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Unresolved Stage:</span>
                  <span className="font-bold text-amber-700">{pendingStage} (HPI / Threat)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Current Channel:</span>
                  <span className="font-bold text-indigo-700">IVRS (Helpline 14566)</span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-teal-50 border border-teal-200 text-teal-900 text-xs">
                <strong>Continuity Behavior:</strong> Pressing <strong>1</strong> or speaking <em>&quot;Continue&quot;</em> automatically continues the assessment from the pending HPI threat stage without asking for baseline personal questions again.
              </div>
            </div>

            {/* SMS Dispatch & OTP Simulator */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <Smartphone className="w-4 h-4 text-teal-700" />
                <h2 className="text-sm font-bold text-slate-900">SMS Verification Simulator</h2>
              </div>
              <p className="text-xs text-slate-600">
                Tests out-of-band text message verification for cross-channel authentication (MockOTPProvider).
              </p>

              <div className="space-y-2">
                <label className="text-[11px] font-bold text-slate-500 uppercase block">Complainant Phone:</label>
                <input
                  type="text"
                  value={smsPhone}
                  onChange={(e) => setSmsPhone(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-200 bg-slate-50 text-slate-900 outline-none"
                />
              </div>

              <button
                onClick={handleSendSMS}
                disabled={isSendingSms}
                className="w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50 inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isSendingSms ? 'Dispatching...' : 'Dispatch SMS Verification Code'}</span>
              </button>

              {smsResult && (
                <div className="p-3 rounded-xl bg-slate-900 text-white text-xs space-y-1 font-mono">
                  <span className="text-teal-400 font-bold block">✓ SMS Dispatched via Mock Gateway</span>
                  <p className="text-[11px] text-slate-300">
                    &quot;SAATHI: Your statutory verification code is 14566. Valid for 10 minutes. Do not share.&quot;
                  </p>
                </div>
              )}
            </div>

          </div>

        </div>

      </div>
    </div>
  );
};
