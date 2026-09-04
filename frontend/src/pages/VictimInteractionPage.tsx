import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useAccessibility } from '../context/AccessibilityContext';
import {
  Mic, MessageSquare, Accessibility, HeartHandshake,
  PhoneCall, ArrowRight, Volume2, Lock
} from 'lucide-react';

interface VictimInteractionPageProps {
  setActiveTab: (tab: string) => void;
  onOpenEmergency: () => void;
}

export const VictimInteractionPage: React.FC<VictimInteractionPageProps> = ({
  setActiveTab,
  onOpenEmergency
}) => {
  const { language } = useLanguage();
  const { speakText, isReadingAloud } = useAccessibility();
  const [anonymousSessionId] = useState<string>(() => `ANON-SES-${Math.floor(100000 + Math.random() * 900000)}`);

  const handleReadAloudWelcome = () => {
    const text = language === 'hi'
      ? 'सारथी में आपका स्वागत है। आपकी पहचान गोपनीय है। आप बोलकर बता सकते हैं, संदेश टाइप कर सकते हैं, सुलभता मोड चुन सकते हैं, या मानवीय सहायता मांग सकते हैं।'
      : 'Welcome to SAATHI. Your session is confidential. You can talk to SAATHI, type a message, use accessible mode, or request human assistance.';
    speakText(text, language === 'hi' ? 'hi-IN' : 'en-IN');
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-6">
        
        {/* Top Session Security Banner */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-900">Confidential Session:</span>
                <span className="font-mono text-xs font-bold text-teal-800 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                  {anonymousSessionId}
                </span>
              </div>
              <span className="text-[11px] text-slate-500">
                End-to-end encrypted • Zero personal data exposed without consent
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleReadAloudWelcome}
              className="text-xs text-teal-700 hover:text-teal-900 font-semibold inline-flex items-center gap-1 bg-teal-50 px-3 py-1.5 rounded-lg border border-teal-200 cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>{isReadingAloud ? 'Stop Audio' : 'Listen Instructions'}</span>
            </button>
            <button
              onClick={onOpenEmergency}
              className="text-xs text-rose-700 hover:text-rose-900 font-bold inline-flex items-center gap-1 bg-rose-50 px-3 py-1.5 rounded-lg border border-rose-200 cursor-pointer"
            >
              <PhoneCall className="w-3.5 h-3.5 animate-pulse" />
              <span>Emergency Help</span>
            </button>
          </div>
        </div>

        {/* Calm Heading */}
        <div className="text-center py-4 space-y-2">
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            How Would You Like to Connect Today?
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 max-w-xl mx-auto">
            Choose the option most comfortable for you. You can speak in your mother tongue, type securely, or speak directly with an on-duty human counsellor.
          </p>
        </div>

        {/* 4 Primary Big Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
          
          {/* Option 1: Talk to SAATHI */}
          <div
            onClick={() => setActiveTab('voice')}
            className="bg-white rounded-3xl border-2 border-slate-200 hover:border-teal-600 hover:shadow-md p-6 sm:p-8 transition-all cursor-pointer space-y-4 group flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center group-hover:scale-105 transition-transform">
                <Mic className="w-7 h-7" />
              </div>
              <h2 className="text-lg sm:text-xl font-black text-slate-900">
                Talk to SAATHI
              </h2>
              <p className="text-xs text-slate-500 leading-relaxed">
                Speak naturally in your mother tongue. Our voice assistant listens without judgement, understands regional phrasing, and notes how you are feeling.
              </p>
            </div>
            <div className="pt-2 flex items-center text-xs font-bold text-teal-700 group-hover:translate-x-1 transition-transform">
              <span>[ Open Voice Assistant ]</span>
              <ArrowRight className="w-4 h-4 ml-1" />
            </div>
          </div>

          {/* Option 2: Type Your Message */}
          <div
            onClick={() => setActiveTab('chat')}
            className="bg-white rounded-3xl border-2 border-slate-200 hover:border-teal-600 hover:shadow-md p-6 sm:p-8 transition-all cursor-pointer space-y-4 group flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center group-hover:scale-105 transition-transform">
                <MessageSquare className="w-7 h-7" />
              </div>
              <h2 className="text-lg sm:text-xl font-black text-slate-900">
                Type Your Message
              </h2>
              <p className="text-xs text-slate-500 leading-relaxed">
                Chat securely with our accessible assistant. Ask questions about your legal rights under the SC/ST Act, track your case, or share your concerns at your own pace.
              </p>
            </div>
            <div className="pt-2 flex items-center text-xs font-bold text-blue-700 group-hover:translate-x-1 transition-transform">
              <span>[ Open Support Chatbot ]</span>
              <ArrowRight className="w-4 h-4 ml-1" />
            </div>
          </div>

          {/* Option 3: Use Accessible Mode */}
          <div
            onClick={() => setActiveTab('accessibility')}
            className="bg-white rounded-3xl border-2 border-slate-200 hover:border-purple-600 hover:shadow-md p-6 sm:p-8 transition-all cursor-pointer space-y-4 group flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-purple-50 text-purple-700 flex items-center justify-center group-hover:scale-105 transition-transform">
                <Accessibility className="w-7 h-7" />
              </div>
              <h2 className="text-lg sm:text-xl font-black text-slate-900">
                Use Accessible Mode
              </h2>
              <p className="text-xs text-slate-500 leading-relaxed">
                High contrast, large buttons, simplified language mode, dyslexia-friendly spacing, and full screen-reader voice guidance for elderly or disabled citizens.
              </p>
            </div>
            <div className="pt-2 flex items-center text-xs font-bold text-purple-700 group-hover:translate-x-1 transition-transform">
              <span>[ Configure Accessibility ]</span>
              <ArrowRight className="w-4 h-4 ml-1" />
            </div>
          </div>

          {/* Option 4: Request Human Assistance */}
          <div
            onClick={onOpenEmergency}
            className="bg-white rounded-3xl border-2 border-slate-200 hover:border-rose-500 hover:shadow-md p-6 sm:p-8 transition-all cursor-pointer space-y-4 group flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-700 flex items-center justify-center group-hover:scale-105 transition-transform">
                <HeartHandshake className="w-7 h-7" />
              </div>
              <h2 className="text-lg sm:text-xl font-black text-slate-900">
                Request Human Assistance
              </h2>
              <p className="text-xs text-slate-500 leading-relaxed">
                Speak directly with a certified trauma counsellor, DLSA legal advocate, or district protection officer. You will not have to interact with an AI system.
              </p>
            </div>
            <div className="pt-2 flex items-center text-xs font-bold text-rose-700 group-hover:translate-x-1 transition-transform">
              <span>[ Connect to Duty Officer ]</span>
              <ArrowRight className="w-4 h-4 ml-1" />
            </div>
          </div>

        </div>

        {/* Trauma-informed Agency Notice */}
        <div className="bg-slate-100 rounded-2xl p-4 text-xs text-slate-600 text-center space-y-1">
          <span className="font-semibold text-slate-800">Your Rights & Choices:</span>
          <p>
            You do not have to recount distressing assault details repeatedly. You can exit this platform at any time without losing assigned case records.
          </p>
        </div>

      </div>
    </div>
  );
};
