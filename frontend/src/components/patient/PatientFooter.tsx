import React from 'react';
import { Heart, PhoneCall, Shield, Eye, CheckCircle2, UserCheck } from 'lucide-react';

interface Props {
  setActiveTab: (tab: string) => void;
  onOpenStaffPortal: () => void;
}

export const PatientFooter: React.FC<Props> = ({ setActiveTab, onOpenStaffPortal }) => {
  return (
    <footer className="bg-teal-950 text-teal-200 text-xs border-t border-teal-900 py-12 px-4 sm:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Top Header Card */}
        <div className="flex flex-wrap items-center justify-between gap-6 border-b border-teal-900/80 pb-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-teal-800 flex items-center justify-center text-white font-bold">
              <Heart className="w-5 h-5 text-teal-200 fill-teal-200" />
            </div>
            <div>
              <strong className="text-white text-base block font-serif">SAATHI (सारथी)</strong>
              <span className="text-xs text-teal-300">
                You are not alone. Support is available for victims of atrocities and distress.
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs">
            <div className="flex items-center gap-2 bg-teal-900/60 px-3.5 py-2 rounded-xl border border-teal-800">
              <PhoneCall className="w-4 h-4 text-emerald-400" />
              <span>National Helpline: <strong className="text-white font-mono text-sm">14566</strong></span>
            </div>
            <div className="flex items-center gap-2 bg-teal-900/60 px-3.5 py-2 rounded-xl border border-teal-800">
              <PhoneCall className="w-4 h-4 text-teal-300" />
              <span>Tele-MANAS: <strong className="text-white font-mono text-sm">14416</strong></span>
            </div>
          </div>
        </div>

        {/* Quick Links & Trust Statements */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs text-teal-300">
          <div>
            <h4 className="text-white font-bold mb-3 text-sm flex items-center gap-2">
              <Shield className="w-4 h-4 text-teal-400" />
              Confidential & Safe
            </h4>
            <p className="text-teal-400/90 leading-relaxed">
              SAATHI is designed to protect your privacy and dignity. Your information is kept safe and only shared with authorized human support personnel to help you.
            </p>
          </div>

          <div>
            <h4 className="text-white font-bold mb-3 text-sm flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              Help Options
            </h4>
            <ul className="space-y-2">
              <li>
                <button onClick={() => setActiveTab('support-home')} className="hover:text-white transition-colors cursor-pointer">
                  Get Support & Guidance
                </button>
              </li>
              <li>
                <button onClick={() => setActiveTab('voice')} className="hover:text-white transition-colors cursor-pointer">
                  Voice Assistant (Speak Naturally)
                </button>
              </li>
              <li>
                <button onClick={() => setActiveTab('chat')} className="hover:text-white transition-colors cursor-pointer">
                  Private Support Chat
                </button>
              </li>
              <li>
                <button onClick={() => setActiveTab('case')} className="hover:text-white transition-colors cursor-pointer">
                  Check My Case Status
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-white font-bold mb-3 text-sm flex items-center gap-2">
              <Eye className="w-4 h-4 text-amber-300" />
              Privacy & Accessibility
            </h4>
            <ul className="space-y-2">
              <li>
                <button onClick={() => setActiveTab('accessibility')} className="hover:text-white transition-colors cursor-pointer">
                  Easy Mode & Accessibility Features
                </button>
              </li>
              <li>
                <button onClick={() => setActiveTab('consent')} className="hover:text-white transition-colors cursor-pointer">
                  Consent & Privacy Preferences
                </button>
              </li>
              <li>
                <button onClick={() => setActiveTab('resources')} className="hover:text-white transition-colors cursor-pointer">
                  National Support Resources
                </button>
              </li>
            </ul>
          </div>
        </div>

        {/* Separated Staff Login Link at the bottom */}
        <div className="border-t border-teal-900/60 pt-6 flex flex-wrap items-center justify-between gap-4 text-[11px] text-teal-400">
          <p>
            Smart India Hackathon Problem Statement 26094 • AI-Assisted National Support Prototype
          </p>
          
          <div className="flex items-center gap-4">
            <span className="text-teal-500">Public Victim Service</span>
            <span className="text-teal-700">•</span>
            {/* Visually separated Staff Login Button */}
            <button
              onClick={onOpenStaffPortal}
              className="px-3 py-1.5 rounded-lg bg-teal-900/90 hover:bg-teal-800 text-teal-200 border border-teal-700/80 hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <UserCheck className="w-3.5 h-3.5 text-teal-300" />
              <span>Authorized Staff Portal →</span>
            </button>
          </div>
        </div>

      </div>
    </footer>
  );
};
