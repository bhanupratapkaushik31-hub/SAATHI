import React from 'react';
import type { RiskCategory, TrajectoryDirection } from '../../types';
import { AlertTriangle, ArrowUpRight, ArrowDownRight, Minus, Flame } from 'lucide-react';

interface Props {
  category: RiskCategory | string;
  direction?: TrajectoryDirection | string | null;
  score?: number | null;
  size?: 'sm' | 'md' | 'lg';
}

export const RiskBadge: React.FC<Props> = ({ category, direction, score, size = 'md' }) => {
  const cat = (category || 'LOW').toUpperCase();

  const colorStyles: Record<string, { bg: string; text: string; border: string; label: string }> = {
    LOW: {
      bg: 'bg-emerald-50',
      text: 'text-emerald-800',
      border: 'border-emerald-200',
      label: 'Low Vulnerability (Routine)'
    },
    MODERATE: {
      bg: 'bg-amber-50',
      text: 'text-amber-900',
      border: 'border-amber-200',
      label: 'Moderate Vulnerability (Monitored)'
    },
    HIGH: {
      bg: 'bg-orange-50',
      text: 'text-orange-950',
      border: 'border-orange-200',
      label: 'High (Priority Review)'
    },
    CRITICAL: {
      bg: 'bg-rose-50',
      text: 'text-rose-950',
      border: 'border-rose-300',
      label: 'Critical (Immediate Review)'
    }
  };

  const current = colorStyles[cat] || colorStyles.LOW;

  const sizeClasses = {
    sm: 'text-xs px-2 py-0.5',
    md: 'text-xs sm:text-sm px-2.5 py-1',
    lg: 'text-sm sm:text-base px-3.5 py-1.5 font-semibold'
  };

  const isEscalating = direction === 'ESCALATING';

  return (
    <div className="inline-flex items-center gap-1.5">
      <span
        className={`inline-flex items-center gap-1.5 rounded-md border font-medium ${current.bg} ${current.text} ${current.border} ${sizeClasses[size]}`}
      >
        {cat === 'CRITICAL' && <AlertTriangle className="w-3.5 h-3.5 text-rose-600 animate-pulse" />}
        <span>{current.label}</span>
        {score !== undefined && score !== null && (
          <span className="font-mono font-semibold ml-1 opacity-90">SVI: {score.toFixed(1)}</span>
        )}
      </span>

      {isEscalating && (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-red-100 text-red-900 border border-red-300 text-xs font-semibold animate-pulse">
          <Flame className="w-3 h-3 text-red-600" />
          Escalating Watch
        </span>
      )}

      {direction && !isEscalating && (
        <span className="inline-flex items-center text-xs text-slate-500 font-medium ml-1">
          {direction === 'RISING' && <ArrowUpRight className="w-3.5 h-3.5 text-orange-600 inline mr-0.5" />}
          {direction === 'IMPROVING' && <ArrowDownRight className="w-3.5 h-3.5 text-emerald-600 inline mr-0.5" />}
          {direction === 'STABLE' && <Minus className="w-3.5 h-3.5 text-slate-400 inline mr-0.5" />}
          <span className="capitalize">{direction.toLowerCase()}</span>
        </span>
      )}
    </div>
  );
};
