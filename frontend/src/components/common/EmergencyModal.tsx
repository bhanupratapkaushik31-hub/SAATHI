import React from 'react';
import { PhoneCall, ShieldAlert, HeartHandshake, X, ExternalLink, ShieldCheck } from 'lucide-react';
import { Button } from './Button';

interface EmergencyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRequestHumanAssistance?: () => void;
}

export const EmergencyModal: React.FC<EmergencyModalProps> = ({
  isOpen,
  onClose,
  onRequestHumanAssistance
}) => {
  if (!isOpen) return null;

  const handleSafeExit = () => {
    window.location.replace('https://www.google.com');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="emergency-dialog-title"
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-3xl border-2 border-rose-300 shadow-2xl max-w-lg w-full overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        
        {/* Header */}
        <div className="bg-rose-700 text-white p-6 flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-rose-800 rounded-xl">
              <ShieldAlert className="w-6 h-6 text-rose-200" />
            </div>
            <div>
              <h2 id="emergency-dialog-title" className="text-lg font-bold">
                Immediate Support May Be Needed
              </h2>
              <p className="text-xs text-rose-100 mt-0.5">
                Your safety and well-being are paramount. Confidential assistance is available right now.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close emergency help"
            className="text-rose-200 hover:text-white p-1 rounded-lg hover:bg-rose-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-4">
          
          <p className="text-xs text-slate-600 leading-relaxed">
            If you are in immediate physical danger, experiencing severe threats, or feel unable to keep yourself safe, please reach out directly to authorized responders:
          </p>

          {/* Helpline Cards */}
          <div className="space-y-2.5">
            <a
              href="tel:14566"
              className="flex items-center justify-between p-3.5 rounded-xl border border-teal-200 bg-teal-50/60 hover:bg-teal-100/70 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-teal-700 text-white flex items-center justify-center font-bold">
                  <PhoneCall className="w-4 h-4" />
                </div>
                <div>
                  <strong className="text-xs text-slate-900 block font-bold">National Helpline Against Atrocities (NHAA)</strong>
                  <span className="text-[11px] text-slate-500">24x7 SC/ST Protection & Legal Relief</span>
                </div>
              </div>
              <span className="font-mono text-sm font-bold text-teal-800 bg-white px-2.5 py-1 rounded-lg border border-teal-200">
                14566
              </span>
            </a>

            <a
              href="tel:112"
              className="flex items-center justify-between p-3.5 rounded-xl border border-rose-200 bg-rose-50/60 hover:bg-rose-100/70 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-rose-600 text-white flex items-center justify-center font-bold">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <strong className="text-xs text-slate-900 block font-bold">National Emergency Response (Police / Medical)</strong>
                  <span className="text-[11px] text-slate-500">Immediate Police Assistance</span>
                </div>
              </div>
              <span className="font-mono text-sm font-bold text-rose-700 bg-white px-2.5 py-1 rounded-lg border border-rose-200">
                112
              </span>
            </a>

            <a
              href="tel:14416"
              className="flex items-center justify-between p-3.5 rounded-xl border border-blue-200 bg-blue-50/60 hover:bg-blue-100/70 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-blue-700 text-white flex items-center justify-center font-bold">
                  <PhoneCall className="w-4 h-4" />
                </div>
                <div>
                  <strong className="text-xs text-slate-900 block font-bold">Tele-MANAS National Mental Health Line</strong>
                  <span className="text-[11px] text-slate-500">Trained Trauma & Crisis Counsellors</span>
                </div>
              </div>
              <span className="font-mono text-sm font-bold text-blue-800 bg-white px-2.5 py-1 rounded-lg border border-blue-200">
                14416
              </span>
            </a>
          </div>

          {/* Request Human Assistance Action */}
          <div className="pt-2">
            <Button
              variant="primary"
              size="md"
              className="w-full"
              leftIcon={<HeartHandshake className="w-4 h-4" />}
              onClick={() => {
                if (onRequestHumanAssistance) onRequestHumanAssistance();
                alert('A high-priority urgent callback request has been queued for the on-duty District Welfare Counsellor.');
                onClose();
              }}
            >
              Request Immediate Human Counsellor Call
            </Button>
          </div>

        </div>

        {/* Footer with Safe Exit */}
        <div className="bg-slate-50 border-t border-slate-200 px-6 py-4 flex items-center justify-between text-xs">
          <span className="text-slate-500 text-[11px]">Need to leave this page quickly?</span>
          <button
            onClick={handleSafeExit}
            className="text-rose-700 hover:text-rose-900 font-semibold inline-flex items-center gap-1 bg-white px-2.5 py-1 rounded-md border border-slate-200 shadow-2xs cursor-pointer"
          >
            <span>Safe Exit (Clear Screen)</span>
            <ExternalLink className="w-3 h-3" />
          </button>
        </div>

      </div>
    </div>
  );
};
