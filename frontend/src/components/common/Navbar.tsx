import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { SafeExitModal } from './SafeExitModal';
import {
  Shield, PhoneCall, Globe, LogOut, Activity,
  FileText, PhoneForwarded, Sparkles, Mic, MessageSquare,
  Search, User, HeartPulse
} from 'lucide-react';
import { SUPPORTED_INDIAN_LANGUAGES } from '../../services/languageService';

interface Props {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onOpenEmergency?: () => void;
  onOpenLogin?: () => void;
  onOpenSearch?: () => void;
  currentRoleName?: string;
}

export const Navbar: React.FC<Props> = ({
  activeTab,
  setActiveTab,
  onOpenEmergency,
  onOpenLogin,
  onOpenSearch,
  currentRoleName = 'Demo Login'
}) => {
  const { language, setLanguage } = useLanguage();
  const [showExitModal, setShowExitModal] = useState(false);

  const navItems = [
    { id: 'home', label: 'Home', icon: Activity },
    { id: 'victim', label: 'Victim Support', icon: HeartPulse },
    { id: 'voice', label: 'Voice Assistant', icon: Mic },
    { id: 'chat', label: 'Support Chat', icon: MessageSquare },
    { id: 'case', label: 'Case Status', icon: FileText },
    { id: 'authority', label: 'Authority Desk', icon: Shield },
    { id: 'ivrs', label: 'IVRS Demo', icon: PhoneForwarded },
    { id: 'demo', label: 'Judge Demo', icon: Sparkles, badge: 'Live SIH' }
  ];

  return (
    <>
      {/* Top Official Helpline Banner */}
      <header className="bg-slate-900 text-slate-200 text-xs py-1.5 px-4 sm:px-8 flex flex-wrap items-center justify-between border-b border-slate-800">
        <div className="flex items-center gap-4">
          <span className="font-semibold tracking-wide text-teal-400 flex items-center gap-1.5 text-[11px]">
            <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block animate-pulse" />
            GOVERNMENT OF INDIA • NATIONAL DECISION SUPPORT PLATFORM
          </span>
          <span className="hidden md:inline text-slate-600">|</span>
          <span className="hidden md:inline text-slate-300 font-mono text-[11px]">
            National Crisis & Distress Support Platform
          </span>
        </div>
        <div className="flex items-center gap-4 text-xs">
          <a
            href="tel:14566"
            className="flex items-center gap-1 text-slate-300 hover:text-white transition-colors"
          >
            <PhoneCall className="w-3 h-3 text-teal-400" />
            <span>NHAA Helpline: <strong className="text-white font-mono">14566</strong></span>
          </a>
          <span className="text-slate-700">|</span>
          <a
            href="tel:14416"
            className="flex items-center gap-1 text-slate-300 hover:text-white transition-colors"
          >
            <PhoneCall className="w-3 h-3 text-emerald-400" />
            <span>Tele-MANAS: <strong className="text-white font-mono">14416</strong></span>
          </a>
        </div>
      </header>

      {/* Main Navbar */}
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 gap-2">
            
            {/* Brand Title */}
            <div
              className="flex items-center gap-3 cursor-pointer select-none flex-shrink-0"
              onClick={() => setActiveTab('home')}
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-700 to-blue-900 flex items-center justify-center text-white shadow-xs">
                <Shield className="w-6 h-6 text-teal-200" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-xl tracking-tight text-slate-900">
                    SAATHI (साथी)
                  </span>
                  <span className="text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.5 bg-teal-50 text-teal-800 border border-teal-200 rounded">
                    Official Portal
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 line-clamp-1 hidden sm:block">
                  AI-Powered Distress Monitoring & Early Warning Platform
                </p>
              </div>
            </div>

            {/* Desktop Nav Items */}
            <div className="hidden xl:flex items-center gap-1">
              {navItems.map(item => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      isActive
                        ? 'bg-teal-50 text-teal-800 border border-teal-200 shadow-2xs font-bold'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-teal-700' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                    {item.badge && (
                      <span className="ml-1 px-1.5 py-0.2 bg-teal-600 text-white rounded-full text-[9px] font-bold">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Right Tools: Emergency Button, Search, Persona Switcher, Language, Safe Exit */}
            <div className="flex items-center gap-2">
              
              {/* Emergency Help Button */}
              {onOpenEmergency && (
                <button
                  onClick={onOpenEmergency}
                  className="px-2.5 sm:px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs cursor-pointer"
                  title="Emergency Helpline & Crisis Support"
                >
                  <PhoneCall className="w-3.5 h-3.5 animate-pulse" />
                  <span className="hidden sm:inline">Emergency</span>
                  <span className="font-mono text-[11px]">14566</span>
                </button>
              )}

              {/* Global Search Button */}
              {onOpenSearch && (
                <button
                  onClick={onOpenSearch}
                  aria-label="Global Case Search"
                  title="Search Cases (Ctrl+K)"
                  className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 cursor-pointer"
                >
                  <Search className="w-4 h-4" />
                </button>
              )}

              {/* Persona / Demo Login Switcher */}
              {onOpenLogin && (
                <button
                  onClick={onOpenLogin}
                  className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-300 text-xs font-bold text-slate-800 cursor-pointer"
                >
                  <User className="w-3.5 h-3.5 text-teal-700" />
                  <span className="truncate max-w-[110px]">{currentRoleName}</span>
                </button>
              )}

              {/* Language Switcher dropdown */}
              <div className="relative flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs font-medium">
                <Globe className="w-3.5 h-3.5 text-slate-500 mx-1" />
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as any)}
                  className="bg-transparent text-slate-800 text-[11px] font-bold outline-none cursor-pointer pr-1"
                >
                  {SUPPORTED_INDIAN_LANGUAGES.slice(0, 5).map(l => (
                    <option key={l.code} value={l.code}>
                      {l.nativeName}
                    </option>
                  ))}
                  <option value="bn">বাংলা</option>
                  <option value="ta">தமிழ்</option>
                  <option value="te">తెలుగు</option>
                  <option value="kn">ಕನ್ನಡ</option>
                </select>
              </div>

              {/* Safe Exit Button */}
              <button
                onClick={() => setShowExitModal(true)}
                title="Quickly exit to a neutral page"
                className="flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 hover:bg-rose-50 text-rose-700 border border-slate-200 hover:border-rose-200 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Safe Exit</span>
              </button>

            </div>

          </div>
        </div>

        {/* Secondary Sub-navigation for Medium/Mobile Screens */}
        <div className="xl:hidden flex items-center overflow-x-auto px-4 py-2 bg-slate-50 border-t border-slate-200 gap-1.5 text-xs scrollbar-none">
          {navItems.map(item => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex-shrink-0 px-2.5 py-1 rounded-md font-semibold text-xs cursor-pointer ${
                activeTab === item.id
                  ? 'bg-teal-700 text-white shadow-2xs'
                  : 'text-slate-600 bg-white border border-slate-200'
              }`}
            >
              {item.label}
            </button>
          ))}
          <button
            onClick={() => setActiveTab('resources')}
            className={`flex-shrink-0 px-2.5 py-1 rounded-md font-semibold text-xs cursor-pointer ${
              activeTab === 'resources' ? 'bg-teal-700 text-white' : 'text-slate-600 bg-white border border-slate-200'
            }`}
          >
            Resources
          </button>
          <button
            onClick={() => setActiveTab('accessibility')}
            className={`flex-shrink-0 px-2.5 py-1 rounded-md font-semibold text-xs cursor-pointer ${
              activeTab === 'accessibility' ? 'bg-teal-700 text-white' : 'text-slate-600 bg-white border border-slate-200'
            }`}
          >
            Accessibility
          </button>
          <button
            onClick={() => setActiveTab('privacy')}
            className={`flex-shrink-0 px-2.5 py-1 rounded-md font-semibold text-xs cursor-pointer ${
              activeTab === 'privacy' ? 'bg-teal-700 text-white' : 'text-slate-600 bg-white border border-slate-200'
            }`}
          >
            Privacy
          </button>
        </div>
      </nav>

      {/* Safe Exit Modal */}
      <SafeExitModal isOpen={showExitModal} onClose={() => setShowExitModal(false)} />
    </>
  );
};
