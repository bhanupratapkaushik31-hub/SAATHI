import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useAccessibility } from '../context/AccessibilityContext';
import {
  ShieldCheck, Volume2, ArrowLeft, CheckCircle2,
  Lock
} from 'lucide-react';
import { Button } from '../components/common/Button';

interface ConsentPageProps {
  setActiveTab: (tab: string) => void;
  onConsentGiven: () => void;
  onConsentDeclined: () => void;
}

export const ConsentPage: React.FC<ConsentPageProps> = ({
  setActiveTab,
  onConsentGiven,
  onConsentDeclined
}) => {
  const { language, t } = useLanguage();
  const { speakText, isReadingAloud, stopSpeaking } = useAccessibility();

  const [consentStatus, setConsentStatus] = useState<'PENDING' | 'ACCEPTED' | 'DECLINED'>(() => {
    return (localStorage.getItem('saarthi_consent_choice') as any) || 'PENDING';
  });

  const fullConsentNarration = language === 'hi'
    ? 'सारथी सहमति सूचना। यह प्रणाली केवल आपके संकट स्तर को समझने और प्रशिक्षित परामर्शदाता से जोड़ने के लिए बनाई गई है। यह कोई चिकित्सा निदान या पुलिस एफआईआर का विकल्प नहीं है। आप किसी भी प्रश्न को छोड़ सकते हैं या सहमति बिना भी सुरक्षित बाहर निकल सकते हैं।'
    : 'SAATHI Informed Consent Notice. This system is designed solely to understand well-being trends and connect you with human support professionals. It is not an automated medical diagnosis. You may skip any question or continue without consent at any time.';

  const handleReadAloud = () => {
    if (isReadingAloud) {
      stopSpeaking();
    } else {
      speakText(fullConsentNarration, language === 'hi' ? 'hi-IN' : 'en-IN');
    }
  };

  const handleGiveConsent = () => {
    setConsentStatus('ACCEPTED');
    localStorage.setItem('saarthi_consent_choice', 'ACCEPTED');
    onConsentGiven();
  };

  const handleDeclineConsent = () => {
    setConsentStatus('DECLINED');
    localStorage.setItem('saarthi_consent_choice', 'DECLINED');
    onConsentDeclined();
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-6">
        
        {/* Back Button */}
        <button
          onClick={() => setActiveTab('victim')}
          className="text-xs font-bold text-slate-600 hover:text-slate-900 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Support Options</span>
        </button>

        {/* Card Header */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
          
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-6">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 text-teal-800 text-xs font-bold uppercase tracking-wider">
                <Lock className="w-3.5 h-3.5" />
                <span>Zero Dark Patterns • Informed Agency</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                {t('consentHeading')}
              </h1>
              <p className="text-xs text-slate-500">
                Please review how information is handled before participating in well-being check-ins.
              </p>
            </div>

            {/* Audio Explanation Button */}
            <button
              onClick={handleReadAloud}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 border transition-all cursor-pointer ${
                isReadingAloud
                  ? 'bg-rose-600 text-white border-rose-500 animate-pulse'
                  : 'bg-teal-50 text-teal-800 hover:bg-teal-100 border-teal-200'
              }`}
            >
              <Volume2 className="w-4 h-4" />
              <span>{isReadingAloud ? 'Stop Narration' : t('explainAloud')}</span>
            </button>
          </div>

          {/* Core Consent Disclosures */}
          <div className="space-y-4 text-xs sm:text-sm text-slate-700 leading-relaxed">
            
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
              <h2 className="font-bold text-slate-900 flex items-center gap-2 text-xs uppercase tracking-wider">
                <CheckCircle2 className="w-4 h-4 text-teal-600" />
                <span>1. What Information Is Collected</span>
              </h2>
              <p className="text-slate-600">
                Self-reported well-being ratings, optional spoken voice recordings, and answers regarding current situational safety. We do <strong>not</strong> require graphic details of past assaults.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
              <h2 className="font-bold text-slate-900 flex items-center gap-2 text-xs uppercase tracking-wider">
                <CheckCircle2 className="w-4 h-4 text-teal-600" />
                <span>2. Why It Is Collected & How It Is Used</span>
              </h2>
              <p className="text-slate-600">
                To calculate longitudinal distress velocity (Saathi Vulnerability Index), generate early warning alerts, and prioritize human support officers (DLSA legal advocates, DMHP counsellors, and witness protection).
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
              <h2 className="font-bold text-slate-900 flex items-center gap-2 text-xs uppercase tracking-wider">
                <CheckCircle2 className="w-4 h-4 text-teal-600" />
                <span>3. Who May Access It</span>
              </h2>
              <p className="text-slate-600">
                Only credentialed, duty-bound professionals (assigned district counsellors, Protection Officers under the SC/ST PoA Act, and authorized magistrates). Public or commercial entities have zero access.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
              <h2 className="font-bold text-slate-900 flex items-center gap-2 text-xs uppercase tracking-wider">
                <CheckCircle2 className="w-4 h-4 text-teal-600" />
                <span>4. Retention Period & Your Right to Withdraw</span>
              </h2>
              <p className="text-slate-600">
                Data is retained strictly during the active monitoring lifecycle. You may request deletion or withdraw consent at any time by selecting &quot;Continue Without Consent&quot; or notifying your duty counsellor.
              </p>
            </div>

          </div>

          {/* Current Status Feedback */}
          {consentStatus !== 'PENDING' && (
            <div className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center justify-between ${
              consentStatus === 'ACCEPTED'
                ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                : 'bg-amber-50 text-amber-900 border-amber-300'
            }`}>
              <span>
                Current Status: <strong>{consentStatus === 'ACCEPTED' ? 'Consent Granted' : 'Operating in Non-Consenting Privacy Mode'}</strong>
              </span>
              <button
                onClick={() => setConsentStatus('PENDING')}
                className="underline hover:text-slate-900 cursor-pointer"
              >
                Change Choice
              </button>
            </div>
          )}

          {/* 3 Explicit Action Buttons */}
          <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            
            <button
              onClick={handleDeclineConsent}
              className="px-4 py-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs sm:text-sm text-center cursor-pointer transition-colors"
            >
              {t('consentDecline')}
            </button>

            <button
              onClick={handleReadAloud}
              className="px-4 py-3 rounded-xl border border-teal-300 bg-teal-50/60 hover:bg-teal-100 text-teal-900 font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <Volume2 className="w-4 h-4" />
              <span>{t('explainAloud')}</span>
            </button>

            <Button
              variant="primary"
              size="md"
              onClick={handleGiveConsent}
              leftIcon={<ShieldCheck className="w-4 h-4" />}
            >
              {t('consentGive')}
            </Button>

          </div>

        </div>

      </div>
    </div>
  );
};
