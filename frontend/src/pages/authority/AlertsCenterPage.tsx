import React, { useState } from 'react';
import { MOCK_ALERTS } from '../../mock/mockAlerts';
import type { DetailedAlertItem } from '../../mock/mockAlerts';
import {
  Bell, Check, Clock, CheckCircle2, ArrowRight
} from 'lucide-react';
import { Button } from '../../components/common/Button';

interface AlertsCenterPageProps {
  onSelectCase?: (caseNumber: string) => void;
}

export const AlertsCenterPage: React.FC<AlertsCenterPageProps> = ({ onSelectCase }) => {
  const [alerts, setAlerts] = useState<DetailedAlertItem[]>(MOCK_ALERTS);
  const [filterType, setFilterType] = useState<string>('ALL');
  const [ackNotice, setAckNotice] = useState<string | null>(null);

  const handleAcknowledge = (id: number) => {
    setAlerts(prev => prev.map(a => {
      if (a.id === id) {
        return {
          ...a,
          is_acknowledged: true,
          acknowledged_by: 'Duty Counsellor (You)'
        };
      }
      return a;
    }));
    setAckNotice(`Alert #${id} acknowledged. Statutory SLA response timestamp logged.`);
    setTimeout(() => setAckNotice(null), 3000);
  };

  const filtered = alerts.filter(a => {
    if (filterType === 'CRITICAL') return a.risk_level === 'CRITICAL';
    if (filterType === 'UNACKNOWLEDGED') return !a.is_acknowledged;
    return true;
  });

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 bg-rose-50 text-rose-700 rounded-xl">
              <Bell className="w-5 h-5" />
            </span>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Live Real-Time Priority Alerts Center
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Real-time telemetry of distress acceleration, intimidation threats, and statutory follow-up windows.
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-semibold">
          {(['ALL', 'CRITICAL', 'UNACKNOWLEDGED'] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilterType(f)}
              className={`px-3 py-1.5 rounded-lg capitalize transition-colors cursor-pointer ${
                filterType === f
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {f.toLowerCase()}
            </button>
          ))}
        </div>
      </div>

      {ackNotice && (
        <div className="p-4 bg-emerald-50 border border-emerald-300 text-xs font-semibold text-emerald-900 rounded-2xl flex items-center gap-2 animate-in fade-in duration-150">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{ackNotice}</span>
        </div>
      )}

      {/* Alerts Stream */}
      <div className="space-y-4">
        {filtered.map(alert => {
          const isCritical = alert.risk_level === 'CRITICAL';

          return (
            <div
              key={alert.id}
              className={`bg-white rounded-3xl border p-6 shadow-xs space-y-4 transition-all ${
                isCritical && !alert.is_acknowledged
                  ? 'border-rose-400 ring-2 ring-rose-100 bg-rose-50/20'
                  : 'border-slate-200'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                      {alert.case_number}
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                      alert.risk_level === 'CRITICAL' ? 'bg-rose-100 text-rose-800' :
                      alert.risk_level === 'HIGH' ? 'bg-orange-100 text-orange-800' :
                      'bg-amber-100 text-amber-800'
                    }`}>
                      {alert.risk_level} RISK
                    </span>
                    <span className="text-xs font-semibold text-slate-500">
                      District: {alert.district}
                    </span>
                  </div>
                  <h3 className="text-sm sm:text-base font-black text-slate-900">
                    {alert.title}
                  </h3>
                </div>

                <div className="text-right">
                  <span className="text-xs font-mono text-slate-400 block">{alert.created_at}</span>
                  {alert.is_acknowledged ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 mt-0.5">
                      <Check className="w-3 h-3" />
                      <span>Acknowledged</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 animate-pulse mt-0.5">
                      <Clock className="w-3 h-3" />
                      <span>Pending Acknowledgment</span>
                    </span>
                  )}
                </div>
              </div>

              {/* Description */}
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                {alert.description}
              </p>

              {/* Observed Threat Indicators */}
              <div className="space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                  Observed Risk Indicators:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {alert.indicators.map((ind, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700"
                    >
                      • {ind}
                    </span>
                  ))}
                </div>
              </div>

              {/* Recommended Protocol Actions */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-teal-800 block">
                  Recommended Protocol Actions:
                </span>
                <ul className="text-xs text-slate-700 space-y-1">
                  {alert.recommended_actions.map((act, idx) => (
                    <li key={idx} className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 flex-shrink-0" />
                      <span>{act}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Actions */}
              <div className="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100">
                <div className="text-[11px] text-slate-500">
                  {alert.is_acknowledged && alert.acknowledged_by && (
                    <span>Logged by: <strong>{alert.acknowledged_by}</strong></span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {!alert.is_acknowledged && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleAcknowledge(alert.id)}
                      leftIcon={<Check className="w-3.5 h-3.5" />}
                    >
                      Acknowledge SLA
                    </Button>
                  )}
                  {onSelectCase && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => onSelectCase(alert.case_number)}
                      rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                    >
                      Open Case Deep Dive
                    </Button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

    </div>
  );
};
