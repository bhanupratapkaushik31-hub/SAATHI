import React from 'react';
import type { ConfidenceLevel } from '../../types';
import { ShieldCheck, Info } from 'lucide-react';

interface Props {
  confidence?: ConfidenceLevel | string;
  completenessPct?: number;
}

export const ConfidencePill: React.FC<Props> = ({ confidence = 'MODERATE', completenessPct = 85 }) => {
  const confColor: Record<string, string> = {
    HIGH: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    MODERATE: 'text-blue-700 bg-blue-50 border-blue-200',
    LOW: 'text-amber-700 bg-amber-50 border-amber-200'
  };

  return (
    <div className="inline-flex items-center gap-2 text-xs">
      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border ${confColor[confidence] || confColor.MODERATE}`}>
        <ShieldCheck className="w-3.5 h-3.5" />
        <span>Confidence: <strong>{confidence}</strong></span>
      </span>
      <span className="inline-flex items-center gap-1 text-slate-500 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
        <Info className="w-3 h-3 text-slate-400" />
        <span>Completeness: <strong>{completenessPct}%</strong></span>
      </span>
    </div>
  );
};
