import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { usePatientAuth } from '../../context/PatientAuthContext';
import { SafeExitModal } from '../common/SafeExitModal';
import {
  Heart, PhoneCall, Globe, LogOut, Mic, MessageSquare,
  FileText, HelpCircle, Sparkles, Activity, User
} from 'lucide-react';
import { SUPPORTED_INDIAN_LANGUAGES } from '../../services/languageService';

interface Props {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onOpenEmergency: () => void;
}

export const PatientNavbar: React.FC<Props> = ({
  activeTab,
  setActiveTab,
  onOpenEmergency,
}) => {
  const { language, setLanguage, t } = useLanguage();
  const { currentPatient, isAuthenticated } = usePatientAuth();
  const [showExitModal, setShowExitModal] = useState(false);

  const patientNavItems = [
    { id: 'home', label: t('navHome', 'Home'), icon: Heart },
    { id: 'first-contact', label: t('navAssessment', 'Condition Assessment'), icon: Sparkles },
    { id: 'support-home', label: t('navGetSupport', 'Get Support'), icon: HelpCircle },
    { id: 'voice', label: t('navTalk', 'Talk'), icon: Mic },
    { id: 'chat', label: t('navChat', 'Chat'), icon: MessageSquare },
    { id: 'case', label: t('navCaseScore', 'My Case & Score'), icon: FileText },
    { id: 'demo', label: t('navDemoCenter', 'Demo Center'), icon: Activity },
  ];

  return (
    <>
      {/* Top Warm Helpline Banner */}
      <header className="w-full max-w-full bg-teal-900 text-teal-100 text-xs py-2 px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between border-b border-teal-800">
        <div className="flex items-center gap-3">
          <span className="font-semibold flex items-center gap-1.5 text-teal-200">
            <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block animate-pulse" />
            {t('victimHelplineBanner', 'NATIONAL ATROCITY VICTIM SUPPORT & MENTAL WELL-BEING HELPLINE')}
          </span>
        </div>
        <div className="flex items-center gap-4 text-xs font-medium">
          <a
            href="tel:14566"
            className="flex items-center gap-1.5 text-teal-100 hover:text-white transition-colors"
          >
            <PhoneCall className="w-3.5 h-3.5 text-emerald-300" />
            <span>NHAA 24/7 Helpline: <strong className="text-white font-mono text-sm">14566</strong></span>
          </a>
          <span className="text-teal-700">|</span>
          <a
            href="tel:14416"
            className="flex items-center gap-1.5 text-teal-100 hover:text-white transition-colors"
          >
            <PhoneCall className="w-3.5 h-3.5 text-teal-300" />
            <span>Tele-MANAS: <strong className="text-white font-mono text-sm">14416</strong></span>
          </a>
        </div>
      </header>

      {/* Main Patient Navigation */}
      <nav className="w-full max-w-full bg-white border-b border-slate-200 sticky top-0 z-40 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 gap-3">

            {/* SAATHI Patient Brand Title */}
            <div
              className="flex items-center gap-3 cursor-pointer select-none flex-shrink-0"
              onClick={() => setActiveTab('home')}
            >
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-teal-600 to-emerald-700 flex items-center justify-center text-white shadow-sm">
                <Heart className="w-6 h-6 fill-teal-100 text-teal-100" />
              </div>
              <div>
                <span className="font-extrabold text-xl tracking-tight text-teal-950 block leading-none">
                  {t('brandTitle')}
                </span>
                <span className="text-xs text-teal-700 font-medium tracking-wide">
                  {t('heroMessage')}
                </span>
              </div>
            </div>

            {/* Desktop Navigation Links */}
            <div className="hidden xl:flex items-center gap-1">
              {patientNavItems.map(item => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'bg-teal-50 text-teal-900 border border-teal-200 shadow-2xs font-bold'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-teal-700' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Right Patient Tools */}
            <div className="flex items-center gap-2 flex-shrink-0">
              
              {/* Citizen Login / Emergency Profile Button */}
              <button
                onClick={() => setActiveTab('auth')}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                  isAuthenticated
                    ? 'bg-teal-100/90 text-teal-950 border border-teal-300 hover:bg-teal-200'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300'
                }`}
                title={isAuthenticated ? 'View Emergency Profile' : 'Citizen Sign In / Register Emergency Contact'}
              >
                <User className="w-3.5 h-3.5 text-teal-700" />
                <span>
                  {isAuthenticated ? (currentPatient?.fullName.split(' ')[0] || t('navLoginProfile', 'Profile')) : t('navLoginProfile', 'Citizen Login')}
                </span>
                {isAuthenticated && (
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse ml-0.5" title="Emergency Contact Active" />
                )}
              </button>

              {/* Emergency Call Button */}
              <button
                onClick={onOpenEmergency}
                className="px-2.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer transition-all hover:scale-[1.02]"
                title="Immediate Crisis & Police Assistance"
              >
                <PhoneCall className="w-3.5 h-3.5 animate-bounce" />
                <span className="hidden sm:inline">{t('navEmergency', 'Emergency Help')}</span>
                <span className="font-mono text-xs">14566</span>
              </button>

              {/* Language Dropdown Selector */}
              <div className="flex items-center bg-teal-50 px-2 py-1 rounded-xl border border-teal-200 text-xs font-medium">
                <Globe className="w-3.5 h-3.5 text-teal-700 mr-1" />
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as any)}
                  className="bg-transparent text-teal-900 font-bold outline-none cursor-pointer text-xs pr-1"
                >
                  {SUPPORTED_INDIAN_LANGUAGES.map(l => (
                    <option key={l.code} value={l.code}>
                      {l.nativeName} ({l.name})
                    </option>
                  ))}
                </select>
              </div>

              {/* Quick Safe Exit */}
              <button
                onClick={() => setShowExitModal(true)}
                title="Quickly exit to a neutral search engine"
                className="flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 hover:bg-rose-50 text-rose-700 border border-slate-200 hover:border-rose-200 rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden md:inline">{t('navSafeExit', 'Safe Exit')}</span>
              </button>

            </div>

          </div>
        </div>

        {/* Mobile / Tablet Navigation Strip */}
        <div className="xl:hidden flex items-center overflow-x-auto px-4 py-2 bg-teal-50/60 border-t border-teal-100 gap-2 text-xs scrollbar-none w-full max-w-full">
          {patientNavItems.map(item => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold text-xs cursor-pointer ${
                  isActive
                    ? 'bg-teal-700 text-white shadow-2xs font-bold'
                    : 'text-slate-700 bg-white border border-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Safe Exit Modal */}
      <SafeExitModal isOpen={showExitModal} onClose={() => setShowExitModal(false)} />
    </>
  );
};
