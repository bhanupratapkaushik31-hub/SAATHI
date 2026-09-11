import React from 'react';
import { useLanguage } from '../context/LanguageContext';
import {
  Heart, PhoneCall, Shield, FileText,
  Lock, Globe, Sparkles, UserCheck, ArrowRight, Eye, User
} from 'lucide-react';

interface Props {
  setActiveTab: (tab: string) => void;
  onOpenEmergency: () => void;
  onOpenLogin: () => void;
}

export const LandingPage: React.FC<Props> = ({
  setActiveTab,
  onOpenEmergency,
  onOpenLogin,
}) => {
  const { t } = useLanguage();

  return (
    <div className="relative overflow-hidden bg-gradient-to-b from-teal-50/60 via-slate-50 to-emerald-50/40 text-slate-800 min-h-screen">
      
      {/* Subtle Background Particles / Animated Glow Shapes */}
      <div className="absolute top-10 left-1/2 -translate-x-1/2 w-[600px] h-[350px] bg-teal-200/30 blur-3xl rounded-full pointer-events-none -z-10 animate-pulse" />
      <div className="absolute top-1/3 left-10 w-[400px] h-[400px] bg-emerald-200/25 blur-3xl rounded-full pointer-events-none -z-10" />

      {/* Hero Section */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-16 text-center space-y-8">
        
        {/* Trust Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-teal-100/80 border border-teal-200 text-teal-900 text-xs font-bold shadow-2xs">
          <Heart className="w-4 h-4 text-teal-700 fill-teal-700" />
          <span>{t('trustBadge', 'Government Support & Atrocity Victim Well-being Platform • 100% Confidential')}</span>
        </div>

        {/* Empathy Headline */}
        <div className="space-y-4 max-w-3xl mx-auto">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-teal-950 tracking-tight leading-tight font-serif">
            {t('heroMessage')}
          </h1>
          <p className="text-lg sm:text-xl text-slate-600 leading-relaxed font-medium">
            {t('heroSubtitle')}
          </p>
        </div>

        {/* Main CTA Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
          
          {/* Primary CTA: FIRST CONTACT ASSESSMENT */}
          <button
            onClick={() => setActiveTab('first-contact')}
            className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-gradient-to-r from-teal-700 to-emerald-700 hover:from-teal-800 hover:to-emerald-800 text-white text-base font-extrabold flex items-center justify-center gap-3 shadow-lg shadow-teal-700/25 hover:shadow-xl transition-all hover:scale-[1.02] cursor-pointer"
          >
            <Sparkles className="w-5 h-5 text-teal-200" />
            <span>{t('btnInstantStressCheck', 'Instant Stress & Trauma Check')}</span>
            <ArrowRight className="w-5 h-5 text-teal-200" />
          </button>

          {/* Citizen Login & Emergency Contact Registration */}
          <button
            onClick={() => setActiveTab('auth')}
            className="w-full sm:w-auto px-6 py-4 rounded-2xl bg-teal-900 hover:bg-slate-950 text-white border border-teal-700 text-base font-bold flex items-center justify-center gap-2.5 shadow-sm transition-all cursor-pointer"
          >
            <User className="w-5 h-5 text-teal-300" />
            <span>{t('btnEmergencyProfile', 'Emergency Profile & Login')}</span>
          </button>

          {/* Secondary CTA: GET SUPPORT */}
          <button
            onClick={() => setActiveTab('support-home')}
            className="w-full sm:w-auto px-6 py-4 rounded-2xl bg-white hover:bg-teal-50/80 text-teal-900 border border-teal-200 text-base font-bold flex items-center justify-center gap-2.5 shadow-xs transition-all cursor-pointer"
          >
            <span>{t('btnGetSupport', 'GET SUPPORT')}</span>
          </button>

          {/* Tertiary CTA: CHECK MY CASE */}
          <button
            onClick={() => setActiveTab('case')}
            className="w-full sm:w-auto px-6 py-4 rounded-2xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-base font-bold flex items-center justify-center gap-2.5 shadow-xs transition-all cursor-pointer"
          >
            <FileText className="w-5 h-5 text-slate-500" />
            <span>{t('btnCheckCase', 'CHECK MY CASE & REPORT')}</span>
          </button>

        </div>

        {/* Emergency Alert Strip */}
        <div className="pt-2">
          <div className="inline-flex flex-wrap items-center justify-center gap-3 p-3 px-6 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-xs font-semibold shadow-2xs">
            <span className="flex items-center gap-1.5 font-bold">
              <PhoneCall className="w-4 h-4 text-rose-600 animate-pulse" />
              {t('inImmediateDanger', 'In immediate danger?')}
            </span>
            <span>{t('callHelplinesBanner', 'Call NHAA Helpline 14566 or Police 112 immediately')}</span>
            <button
              onClick={onOpenEmergency}
              className="underline font-bold hover:text-rose-800 cursor-pointer ml-1"
            >
              {t('getEmergencyNumbers', 'Get Emergency Numbers')}
            </button>
          </div>
        </div>

      </section>

      {/* How SAATHI Helps Section (4 Simple Steps) */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-teal-950 font-serif">
            How SAATHI Supports You
          </h2>
          <p className="text-sm text-slate-600 mt-2">
            A safe four-step process created to protect your privacy and provide genuine help.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-3 hover:border-teal-200 transition-all">
            <div className="w-12 h-12 rounded-xl bg-teal-100 text-teal-800 flex items-center justify-center font-bold text-lg">
              1
            </div>
            <h3 className="font-bold text-slate-900 text-base">1. Listen</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Express your feelings by voice or typing in any of 22 Indian languages without pressure.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-3 hover:border-teal-200 transition-all">
            <div className="w-12 h-12 rounded-xl bg-teal-100 text-teal-800 flex items-center justify-center font-bold text-lg">
              2
            </div>
            <h3 className="font-bold text-slate-900 text-base">2. Understand</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              SAATHI gently gathers what support you need—such as safety, counselling, or legal aid.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-3 hover:border-teal-200 transition-all">
            <div className="w-12 h-12 rounded-xl bg-teal-100 text-teal-800 flex items-center justify-center font-bold text-lg">
              3
            </div>
            <h3 className="font-bold text-slate-900 text-base">3. Connect</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              You are connected with trained human counsellors and official protection officers.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-3 hover:border-teal-200 transition-all">
            <div className="w-12 h-12 rounded-xl bg-teal-100 text-teal-800 flex items-center justify-center font-bold text-lg">
              4
            </div>
            <h3 className="font-bold text-slate-900 text-base">4. Follow Up</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Continuous care ensuring you receive timely assistance and ongoing peace of mind.
            </p>
          </div>

        </div>
      </section>

      {/* Trust & Privacy Section */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-gradient-to-r from-teal-900 via-teal-950 to-slate-900 text-white rounded-3xl p-8 sm:p-12 shadow-xl space-y-8">
          
          <div className="max-w-3xl">
            <span className="text-xs font-bold uppercase tracking-wider text-teal-300">
              Built For Your Safety
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold font-serif mt-2">
              Private, Respectful, and Human-Supervised
            </h2>
            <p className="text-sm text-teal-100/90 mt-3 leading-relaxed">
              SAATHI is not an autonomous diagnostic robot. AI tools assist human counsellors so you receive compassionate, confidential, and accurate support.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 pt-2">
            
            <div className="flex items-start gap-3">
              <Lock className="w-5 h-5 text-teal-300 flex-shrink-0 mt-0.5" />
              <div>
                <strong className="text-sm block">Private by Design</strong>
                <span className="text-xs text-teal-200/80">Your information is protected under strict privacy guidelines.</span>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <UserCheck className="w-5 h-5 text-emerald-300 flex-shrink-0 mt-0.5" />
              <div>
                <strong className="text-sm block">Human-Supervised</strong>
                <span className="text-xs text-teal-200/80">Decisions and assistance are guided by trained professionals.</span>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Globe className="w-5 h-5 text-teal-300 flex-shrink-0 mt-0.5" />
              <div>
                <strong className="text-sm block">22 Indian Languages</strong>
                <span className="text-xs text-teal-200/80">Speak or text in your native language with confidence.</span>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Eye className="w-5 h-5 text-amber-300 flex-shrink-0 mt-0.5" />
              <div>
                <strong className="text-sm block">Easy & Accessible</strong>
                <span className="text-xs text-teal-200/80">Large text, audio instructions, and simplified modes for everyone.</span>
              </div>
            </div>

          </div>

        </div>
      </section>

      {/* Visually Separated Staff Portal Entrance */}
      <section className="max-w-5xl mx-auto px-4 py-8 text-center border-t border-slate-200/80">
        <div className="inline-flex items-center gap-3 p-4 px-6 rounded-2xl bg-white border border-slate-200 shadow-2xs">
          <Shield className="w-4 h-4 text-slate-500" />
          <span className="text-xs text-slate-600">Are you a Counsellor or District Officer?</span>
          <button
            onClick={onOpenLogin}
            className="text-xs font-bold text-teal-800 hover:text-teal-950 hover:underline cursor-pointer ml-1"
          >
            Authorized Staff Portal Login →
          </button>
        </div>
      </section>

    </div>
  );
};
