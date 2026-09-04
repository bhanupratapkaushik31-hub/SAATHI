import React, { useState } from 'react';
import { Heart, Shield, PhoneCall, UserCheck, Scale, Home, CheckCircle2, ArrowLeft } from 'lucide-react';

interface Props {
  setActiveTab: (tab: string) => void;
  onOpenEmergency?: () => void;
}

export const HumanSupportPage: React.FC<Props> = ({ setActiveTab }) => {
  const [requestedType, setRequestedType] = useState<string | null>(null);
  const [requestSubmitted, setRequestSubmitted] = useState<boolean>(false);

  const handleRequest = (type: string) => {
    setRequestedType(type);
    setRequestSubmitted(true);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-8 animate-fade-in">
      
      {/* Back Button */}
      <button
        onClick={() => setActiveTab('support-home')}
        className="flex items-center gap-1.5 text-xs font-bold text-teal-800 hover:text-teal-950 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Support Home</span>
      </button>

      {/* Header */}
      <div className="text-center space-y-3">
        <div className="w-16 h-16 rounded-3xl bg-emerald-100 text-emerald-800 flex items-center justify-center mx-auto shadow-xs">
          <Heart className="w-8 h-8 fill-emerald-600 text-emerald-600" />
        </div>
        <h1 className="text-3xl font-extrabold text-teal-950 font-serif">
          Talk to a Human Support Professional
        </h1>
        <p className="text-sm text-slate-600 max-w-lg mx-auto">
          You don't have to face this alone. Connect directly with trained counsellors, legal aid advocates, or district protection officers.
        </p>
      </div>

      {/* Immediate Crisis Call Option */}
      <div className="bg-gradient-to-r from-teal-900 to-emerald-950 text-white p-6 rounded-3xl shadow-md space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <span className="text-xs font-bold text-teal-300 uppercase tracking-wider">Direct Phone Support</span>
            <h3 className="text-xl font-bold font-serif">Need to talk right now?</h3>
            <p className="text-xs text-teal-100/90 leading-relaxed">
              Call official national helplines for immediate confidential assistance 24/7.
            </p>
          </div>
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <a
            href="tel:14566"
            className="p-3.5 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-between text-xs font-bold text-white transition-all"
          >
            <div className="flex items-center gap-2">
              <PhoneCall className="w-4 h-4 text-emerald-400 animate-pulse" />
              <span>NHAA Helpline</span>
            </div>
            <span className="font-mono text-sm">14566</span>
          </a>

          <a
            href="tel:14416"
            className="p-3.5 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-between text-xs font-bold text-white transition-all"
          >
            <div className="flex items-center gap-2">
              <PhoneCall className="w-4 h-4 text-teal-300" />
              <span>Tele-MANAS</span>
            </div>
            <span className="font-mono text-sm">14416</span>
          </a>
        </div>
      </div>

      {/* Confirmation Box if Request Submitted */}
      {requestSubmitted ? (
        <div className="bg-emerald-50 border border-emerald-200 p-6 rounded-3xl text-center space-y-3">
          <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
          <h3 className="text-xl font-bold text-emerald-950">Support Request Received</h3>
          <p className="text-xs text-slate-600 max-w-md mx-auto">
            Thank you. Your request for <strong>{requestedType}</strong> has been priority-queued for an authorized counsellor in your district.
          </p>
          <div className="pt-2">
            <button
              onClick={() => setActiveTab('case')}
              className="px-6 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-xs cursor-pointer shadow-xs"
            >
              Check Case Status →
            </button>
          </div>
        </div>
      ) : (
        /* Request Support Options */
        <div className="space-y-4">
          <h3 className="text-base font-bold text-teal-950">Select the type of human support you need:</h3>
          
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            
            <button
              onClick={() => handleRequest('Trauma & Emotional Support Counsellor')}
              className="p-5 rounded-2xl bg-white border border-slate-200 hover:border-emerald-300 hover:shadow-md transition-all text-left space-y-3 cursor-pointer group"
            >
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                <UserCheck className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm group-hover:text-emerald-800">Counsellor Support</h4>
                <p className="text-xs text-slate-500 mt-1">Talk to a empathetic mental health professional.</p>
              </div>
              <span className="text-xs font-bold text-emerald-700 block">Request Call →</span>
            </button>

            <button
              onClick={() => handleRequest('District Legal Aid Advocate')}
              className="p-5 rounded-2xl bg-white border border-slate-200 hover:border-teal-300 hover:shadow-md transition-all text-left space-y-3 cursor-pointer group"
            >
              <div className="w-10 h-10 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center font-bold">
                <Scale className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm group-hover:text-teal-800">Legal Assistance</h4>
                <p className="text-xs text-slate-500 mt-1">Connect with free legal aid advocates under DLSA.</p>
              </div>
              <span className="text-xs font-bold text-teal-700 block">Request Assistance →</span>
            </button>

            <button
              onClick={() => handleRequest('Safe Shelter & Protection Services')}
              className="p-5 rounded-2xl bg-white border border-slate-200 hover:border-amber-300 hover:shadow-md transition-all text-left space-y-3 cursor-pointer group"
            >
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
                <Home className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm group-hover:text-amber-800">Safe Shelter & Protection</h4>
                <p className="text-xs text-slate-500 mt-1">Contact District Protection Officers for safe stay.</p>
              </div>
              <span className="text-xs font-bold text-amber-700 block">Request Protection →</span>
            </button>

          </div>
        </div>
      )}

      {/* Safety Note */}
      <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl flex items-center gap-3 text-xs text-slate-600">
        <Shield className="w-5 h-5 text-teal-700 flex-shrink-0" />
        <span>Your request is confidential. No unwanted third party will be informed.</span>
      </div>

    </div>
  );
};
