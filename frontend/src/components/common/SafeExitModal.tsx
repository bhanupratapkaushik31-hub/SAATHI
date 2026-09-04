import React from 'react';
import { XCircle, ExternalLink } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export const SafeExitModal: React.FC<Props> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const handleQuickExit = () => {
    // Instantly replace window location with neutral public service portal
    window.location.replace('https://www.google.com');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in duration-150">
        <div className="flex items-center gap-3 text-rose-600 mb-3">
          <XCircle className="w-6 h-6 flex-shrink-0" />
          <h3 className="text-lg font-bold text-slate-900">Safe Exit (सुरक्षित निकास)</h3>
        </div>
        <p className="text-sm text-slate-600 mb-4 leading-relaxed">
          If someone is monitoring your screen or you feel unsafe, clicking &quot;Exit Now&quot; will immediately close this portal and redirect your browser to a benign neutral search page.
        </p>
        <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 text-xs text-slate-500 mb-5">
          Tip: You can also use private/incognito browsing or clear browser history afterwards.
        </div>
        <div className="flex items-center justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
          >
            Cancel (रद्द करें)
          </button>
          <button
            onClick={handleQuickExit}
            className="px-4 py-2 text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-sm flex items-center gap-1.5 transition-colors"
          >
            <ExternalLink className="w-4 h-4" />
            Exit Now (तुरंत बाहर निकलें)
          </button>
        </div>
      </div>
    </div>
  );
};
