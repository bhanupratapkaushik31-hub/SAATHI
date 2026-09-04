import React, { useState } from 'react';
import { Search, ArrowRight, X, FileText, Lock } from 'lucide-react';
import { MOCK_CASES } from '../../mock/mockCases';
import type { CaseSummary } from '../../types';

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectCase: (caseId: number) => void;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  isOpen,
  onClose,
  onSelectCase
}) => {
  const [searchTerm, setSearchTerm] = useState<string>('');

  if (!isOpen) return null;

  const trimmed = searchTerm.trim().toLowerCase();

  const results: CaseSummary[] = trimmed === '' ? [] : MOCK_CASES.filter(c => {
    return (
      c.case_number.toLowerCase().includes(trimmed) ||
      c.district.toLowerCase().includes(trimmed) ||
      c.state.toLowerCase().includes(trimmed) ||
      c.case_stage.toLowerCase().includes(trimmed) ||
      c.nhaa_reference_id.toLowerCase().includes(trimmed)
    );
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-start justify-center pt-20 p-4"
    >
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-2xl w-full overflow-hidden animate-in fade-in zoom-in-95 duration-100">
        
        {/* Search Input Box */}
        <div className="p-4 border-b border-slate-200 flex items-center gap-3 bg-slate-50">
          <Search className="w-5 h-5 text-slate-400" />
          <input
            type="text"
            autoFocus
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by Case ID (e.g. CASE-20481), District, or Status..."
            className="flex-1 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 outline-none font-medium"
          />
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Privacy & Authorization Boundary Warning */}
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 text-[11px] text-amber-900 flex items-start gap-2">
          <Lock className="w-3.5 h-3.5 text-amber-700 flex-shrink-0 mt-0.5" />
          <div>
            <strong className="font-semibold">Privacy Boundary:</strong> Direct victim names, addresses, and caste metadata are strictly hashed and masked under data protection policy. Search is authorized only by formal Case ID or administrative jurisdiction.
          </div>
        </div>

        {/* Results List */}
        <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
          {trimmed === '' ? (
            <div className="p-8 text-center text-xs text-slate-400">
              Type a Case ID (like <span className="font-mono text-teal-700">CASE-20481</span>) or District name (like <span className="font-mono text-teal-700">Varanasi</span>) to search active registry.
            </div>
          ) : results.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No matching records found for &quot;{searchTerm}&quot;. Check Case ID format or ensure jurisdictional access permissions.
            </div>
          ) : (
            results.map(c => (
              <div
                key={c.id}
                onClick={() => {
                  onSelectCase(c.id);
                  onClose();
                }}
                className="p-4 hover:bg-slate-50 transition-colors cursor-pointer flex items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-slate-100 rounded-xl text-slate-700 mt-0.5">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <strong className="text-xs font-mono font-bold text-slate-900">
                        {c.case_number}
                      </strong>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 font-semibold text-slate-700">
                        {c.district}, {c.state}
                      </span>
                      {c.latest_risk && (
                        <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
                          c.latest_risk === 'CRITICAL' ? 'bg-rose-100 text-rose-800' :
                          c.latest_risk === 'HIGH' ? 'bg-orange-100 text-orange-800' :
                          'bg-amber-100 text-amber-800'
                        }`}>
                          {c.latest_risk}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                      {c.incident_type}
                    </p>
                    <div className="text-[10px] text-slate-400 mt-1">
                      NHAA Ref: <span className="font-mono">{c.nhaa_reference_id}</span> • Stage: {c.case_stage}
                    </div>
                  </div>
                </div>

                <ArrowRight className="w-4 h-4 text-slate-400" />
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="p-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 px-4">
          <span>Protected National Incident Search</span>
          <span className="font-mono">Audit Log: ACTIVE</span>
        </div>

      </div>
    </div>
  );
};
