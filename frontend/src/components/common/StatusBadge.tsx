import React from 'react';
import { Clock, CheckCircle2, AlertCircle, ArrowUpRight, ShieldCheck } from 'lucide-react';

interface StatusBadgeProps {
  status: 'NEW' | 'ASSIGNED' | 'ACKNOWLEDGED' | 'IN_PROGRESS' | 'RESOLVED' | 'FOLLOW_UP_DUE' | 'ESCALATED' | string;
  size?: 'sm' | 'md';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'sm' }) => {
  const norm = status.toUpperCase();

  let label = status;
  let bg = 'bg-slate-100 text-slate-700 border-slate-300';
  let Icon = Clock;

  if (norm === 'NEW') {
    label = 'New Alert';
    bg = 'bg-blue-50 text-blue-700 border-blue-200';
    Icon = AlertCircle;
  } else if (norm === 'ASSIGNED') {
    label = 'Assigned';
    bg = 'bg-purple-50 text-purple-700 border-purple-200';
    Icon = Clock;
  } else if (norm === 'ACKNOWLEDGED') {
    label = 'SLA Logged';
    bg = 'bg-teal-50 text-teal-700 border-teal-200';
    Icon = ShieldCheck;
  } else if (norm === 'IN_PROGRESS') {
    label = 'In Progress';
    bg = 'bg-amber-50 text-amber-700 border-amber-200';
    Icon = Clock;
  } else if (norm === 'RESOLVED') {
    label = 'Resolved';
    bg = 'bg-emerald-50 text-emerald-700 border-emerald-200';
    Icon = CheckCircle2;
  } else if (norm === 'ESCALATED') {
    label = 'Escalated';
    bg = 'bg-rose-50 text-rose-700 border-rose-200';
    Icon = ArrowUpRight;
  } else if (norm === 'FOLLOW_UP_DUE') {
    label = 'Follow-up Due';
    bg = 'bg-amber-50 text-amber-800 border-amber-300';
    Icon = AlertCircle;
  }

  const pad = size === 'sm' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs';

  return (
    <span
      className={`inline-flex items-center gap-1 font-semibold rounded-md border tracking-wide uppercase ${pad} ${bg}`}
    >
      <Icon className={size === 'sm' ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
      <span>{label}</span>
    </span>
  );
};
