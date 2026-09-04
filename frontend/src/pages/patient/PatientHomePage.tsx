import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import {
  Mic, MessageSquare, Heart, FileText, Globe, Eye,
  ArrowRight, Shield, Check
} from 'lucide-react';
import { SUPPORTED_INDIAN_LANGUAGES } from '../../services/languageService';

interface Props {
  setActiveTab: (tab: string) => void;
}

export const PatientHomePage: React.FC<Props> = ({ setActiveTab }) => {
  const { language, t } = useLanguage();
  const [showLanguagePrompt, setShowLanguagePrompt] = useState<boolean>(true);

  const currentLangObj = SUPPORTED_INDIAN_LANGUAGES.find(l => l.code === language) || SUPPORTED_INDIAN_LANGUAGES[0];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-8 animate-fade-in">
      
      {/* Return Language Confirmation Prompt */}
      {showLanguagePrompt && (
        <div className="bg-gradient-to-r from-teal-50 to-emerald-50 border border-teal-200 p-4 rounded-2xl flex flex-wrap items-center justify-between gap-4 shadow-2xs">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-teal-600 text-white flex items-center justify-center font-bold text-xs">
              <Globe className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium">Selected Language / चुनी गई भाषा</p>
              <strong className="text-sm text-teal-950 font-bold">
                Continue in {currentLangObj.nativeName} ({currentLangObj.name})?
              </strong>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowLanguagePrompt(false)}
              className="px-4 py-2 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer transition-all shadow-2xs"
            >
              <Check className="w-3.5 h-3.5" />
              <span>YES</span>
            </button>
            <button
              onClick={() => setActiveTab('language')}
              className="px-4 py-2 bg-white hover:bg-teal-100/60 text-teal-900 border border-teal-200 rounded-xl text-xs font-bold cursor-pointer transition-all"
            >
              Change Language
            </button>
          </div>
        </div>
      )}

      {/* Greeting Banner */}
      <div className="text-center space-y-2 py-2">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-teal-950 font-serif">
          How can we help you today?
        </h1>
        <p className="text-sm sm:text-base text-slate-600 max-w-xl mx-auto">
          Choose any option below to begin. Everything you share is private and safe.
        </p>
      </div>

      {/* 5-6 Large Action Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        
        {/* Action 1: Talk to SAATHI (Voice) */}
        <button
          onClick={() => setActiveTab('voice')}
          className="group text-left p-6 sm:p-7 rounded-3xl bg-gradient-to-br from-teal-700 to-teal-900 text-white shadow-md hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5 border border-teal-700 cursor-pointer flex flex-col justify-between space-y-4"
        >
          <div className="flex items-center justify-between">
            <div className="w-14 h-14 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center text-white">
              <Mic className="w-8 h-8 text-teal-200 group-hover:scale-110 transition-transform" />
            </div>
            <span className="px-3 py-1 bg-white/20 rounded-full text-[11px] font-bold uppercase tracking-wider text-teal-100">
              ✓ Voice Available
            </span>
          </div>
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              🗣 {t('actionTalk')}
            </h2>
            <p className="text-xs text-teal-100/90 mt-1.5 leading-relaxed">
              {t('actionTalkDesc')}
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-bold text-teal-200 group-hover:text-white pt-2">
            <span>Start Speaking</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </button>

        {/* Action 2: Chat with SAATHI */}
        <button
          onClick={() => setActiveTab('chat')}
          className="group text-left p-6 sm:p-7 rounded-3xl bg-white hover:bg-slate-50/80 text-slate-900 shadow-sm hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 border border-slate-200/90 cursor-pointer flex flex-col justify-between space-y-4"
        >
          <div className="flex items-center justify-between">
            <div className="w-14 h-14 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center">
              <MessageSquare className="w-7 h-7 text-teal-700 group-hover:scale-110 transition-transform" />
            </div>
            <span className="px-3 py-1 bg-teal-50 rounded-full text-[11px] font-bold text-teal-800 border border-teal-100">
              Private Chat
            </span>
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              💬 {t('actionChat')}
            </h2>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              {t('actionChatDesc')}
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-bold text-teal-700 group-hover:text-teal-900 pt-2">
            <span>Start Chatting</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </button>

        {/* Action 3: Talk to a Person (Human Support) */}
        <button
          onClick={() => setActiveTab('human-support')}
          className="group text-left p-6 rounded-3xl bg-emerald-50/90 hover:bg-emerald-100/70 border border-emerald-200 text-slate-900 shadow-2xs hover:shadow-sm transition-all duration-200 cursor-pointer flex flex-col justify-between space-y-4"
        >
          <div className="flex items-center justify-between">
            <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center">
              <Heart className="w-6 h-6 fill-white text-white" />
            </div>
            <span className="px-2.5 py-1 bg-emerald-200/60 text-emerald-950 rounded-full text-[11px] font-bold">
              Human Counsellor
            </span>
          </div>
          <div>
            <h2 className="text-lg font-bold text-emerald-950 flex items-center gap-2">
              🤝 {t('actionHuman')}
            </h2>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              {t('actionHumanDesc')}
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 pt-1">
            <span>Request Support</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </button>

        {/* Action 4: My Case Status */}
        <button
          onClick={() => setActiveTab('case')}
          className="group text-left p-6 rounded-3xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-900 shadow-2xs hover:shadow-sm transition-all duration-200 cursor-pointer flex flex-col justify-between space-y-4"
        >
          <div className="flex items-center justify-between">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center">
              <FileText className="w-6 h-6 text-blue-700" />
            </div>
            <span className="px-2.5 py-1 bg-slate-100 text-slate-700 rounded-full text-[11px] font-bold">
              Track Request
            </span>
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              📋 {t('actionCase')}
            </h2>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              {t('actionCaseDesc')}
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-bold text-slate-700 group-hover:text-slate-900 pt-1">
            <span>View Timeline</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </button>

        {/* Action 5: Change Language */}
        <button
          onClick={() => setActiveTab('language')}
          className="group text-left p-6 rounded-3xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-900 shadow-2xs hover:shadow-sm transition-all duration-200 cursor-pointer flex flex-col justify-between space-y-4"
        >
          <div className="flex items-center justify-between">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center">
              <Globe className="w-6 h-6 text-amber-700" />
            </div>
            <span className="px-2.5 py-1 bg-amber-100/60 text-amber-900 rounded-full text-[11px] font-bold">
              22+ Languages
            </span>
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              🌐 {t('actionLanguage')}
            </h2>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              {t('actionLanguageDesc')}
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-bold text-amber-800 pt-1">
            <span>Browse Languages</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </button>

        {/* Action 6: Easy Mode & Accessibility */}
        <button
          onClick={() => setActiveTab('accessibility')}
          className="group text-left p-6 rounded-3xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-900 shadow-2xs hover:shadow-sm transition-all duration-200 cursor-pointer flex flex-col justify-between space-y-4"
        >
          <div className="flex items-center justify-between">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-700 flex items-center justify-center">
              <Eye className="w-6 h-6 text-indigo-700" />
            </div>
            <span className="px-2.5 py-1 bg-indigo-100/60 text-indigo-900 rounded-full text-[11px] font-bold">
              Accessibility
            </span>
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              ♿ {t('actionAccessibility')}
            </h2>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              {t('actionAccessibilityDesc')}
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-bold text-indigo-800 pt-1">
            <span>Customize Features</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </button>

      </div>

      {/* Safety Notice Footer Card */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs flex items-center gap-3 text-xs text-slate-600">
        <Shield className="w-5 h-5 text-teal-700 flex-shrink-0" />
        <p>
          <strong>Your Privacy Matters:</strong> SAATHI collects only what is needed to connect you with help. You can stop or take a break at any time.
        </p>
      </div>

    </div>
  );
};
