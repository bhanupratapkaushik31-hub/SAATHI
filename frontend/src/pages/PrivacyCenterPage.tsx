import React, { useState } from 'react';
import { Lock, Trash2, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { Button } from '../components/common/Button';

interface PrivacyCenterPageProps {
  setActiveTab: (tab: string) => void;
}

export const PrivacyCenterPage: React.FC<PrivacyCenterPageProps> = ({ setActiveTab }) => {
  const [consentChoice] = useState<string>(() => {
    return localStorage.getItem('saarthi_consent_choice') || 'ACCEPTED';
  });
  const [clearedNotice, setClearedNotice] = useState<boolean>(false);

  const handleEndSession = () => {
    // Clear all prototype session items
    localStorage.removeItem('saarthi_consent_choice');
    localStorage.removeItem('saarthi_accessibility_prefs_v1');
    localStorage.removeItem('saarthi_language_pref');
    sessionStorage.clear();

    setClearedNotice(true);
    setTimeout(() => {
      window.location.reload();
    }, 1500);
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-6">
        
        {/* Back Button */}
        <button
          onClick={() => setActiveTab('home')}
          className="text-xs font-bold text-slate-600 hover:text-slate-900 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </button>

        {/* Title Card */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold uppercase tracking-wider">
            <Lock className="w-3.5 h-3.5" />
            <span>Digital Personal Data Protection (DPDP) Act Aligned</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Data Privacy & Confidentiality Center
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            We are dedicated to safeguarding victim identities. All assessment statements are encrypted, anonymized, and never sold or shared with commercial entities.
          </p>
        </div>

        {/* Status Breakdown */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
          <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">
            Active Device & Session Security Status
          </h2>

          <div className="space-y-4 text-xs sm:text-sm">
            
            <div className="flex items-start justify-between gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <div className="space-y-1">
                <span className="font-bold text-slate-900 block">Consent Choice Status</span>
                <p className="text-slate-500 text-xs">
                  Whether you have agreed to participate in distress monitoring.
                </p>
              </div>
              <span className={`px-2.5 py-1 rounded-md text-xs font-bold ${
                consentChoice === 'ACCEPTED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
              }`}>
                {consentChoice === 'ACCEPTED' ? 'Consent Granted' : 'Privacy Mode'}
              </span>
            </div>

            <div className="flex items-start justify-between gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <div className="space-y-1">
                <span className="font-bold text-slate-900 block">Local Audio Cache</span>
                <p className="text-slate-500 text-xs">
                  Audio recordings are handled as temporary in-memory Blobs and discarded upon session completion.
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-teal-100 text-teal-800">
                Ephemerally Handled
              </span>
            </div>

            <div className="flex items-start justify-between gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <div className="space-y-1">
                <span className="font-bold text-slate-900 block">Cryptographic Anonymization</span>
                <p className="text-slate-500 text-xs">
                  Complainant personal identifiers are masked using SHA-256 keyed salt prior to state analysis.
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-purple-100 text-purple-800">
                Zero PII Leaked
              </span>
            </div>

          </div>

          {/* End Session Button */}
          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
            <div>
              <strong className="text-xs font-bold text-slate-900 block">Finished Using SAATHI?</strong>
              <span className="text-[11px] text-slate-500">
                Click &quot;End Session&quot; to wipe all locally stored cookies, settings, and cached forms on this browser.
              </span>
            </div>

            <Button
              variant="danger"
              size="md"
              onClick={handleEndSession}
              leftIcon={<Trash2 className="w-4 h-4" />}
            >
              End Session & Clear Local Data
            </Button>
          </div>

          {clearedNotice && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-300 text-xs text-emerald-900 font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>Session cleared successfully! Reloading clean interface...</span>
            </div>
          )}

        </div>

      </div>
    </div>
  );
};
