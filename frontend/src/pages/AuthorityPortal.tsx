import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import type { AuthorityDashboardStats } from '../types';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import {
  TrendingUp,
  MapPin
} from 'lucide-react';

export const AuthorityPortal: React.FC = () => {
  const [level, setLevel] = useState<'district' | 'state' | 'national'>('district');
  const [stats, setStats] = useState<AuthorityDashboardStats | null>(null);

  useEffect(() => {
    api.getAuthorityStats(level).then(res => setStats(res));
  }, [level]);

  // Transform risk distribution for chart
  const riskChartData = stats ? [
    { name: 'Low', count: stats.risk_distribution.LOW || 0, fill: '#10b981' },
    { name: 'Moderate', count: stats.risk_distribution.MODERATE || 0, fill: '#f59e0b' },
    { name: 'High', count: stats.risk_distribution.HIGH || 0, fill: '#f97316' },
    { name: 'Critical', count: stats.risk_distribution.CRITICAL || 0, fill: '#e11d48' }
  ] : [];

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">

        {/* Header with Level Selector */}
        <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              State & District Public Authority Intelligence
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Aggregated, anonymized decision-support metrics and near-term institutional support forecasting.
            </p>
          </div>

          <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-semibold">
            {(['district', 'state', 'national'] as const).map(lvl => (
              <button
                key={lvl}
                onClick={() => setLevel(lvl)}
                className={`px-3 py-1.5 rounded-lg capitalize transition-all ${
                  level === lvl
                    ? 'bg-teal-700 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {lvl} View
              </button>
            ))}
          </div>
        </div>

        {/* High-level KPIs */}
        {stats && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-xs font-semibold text-slate-500 block mb-1">Total Active Cases</span>
              <span className="text-3xl font-black text-slate-900">{stats.total_cases}</span>
              <span className="text-[11px] text-slate-400 block mt-1">Under continuous monitoring</span>
            </div>

            <div className="bg-rose-50 p-5 rounded-2xl border border-rose-200 shadow-xs">
              <span className="text-xs font-semibold text-rose-800 block mb-1">Escalating Watch Active</span>
              <span className="text-3xl font-black text-rose-700">{stats.escalating_watch_count}</span>
              <span className="text-[11px] text-rose-600 block mt-1">Consecutive distress increases</span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-xs font-semibold text-slate-500 block mb-1">Mean SLA Response</span>
              <span className="text-3xl font-black text-slate-900">{stats.avg_intervention_response_hours}h</span>
              <span className="text-[11px] text-emerald-600 font-medium block mt-1">✓ Within target SLA</span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-xs font-semibold text-slate-500 block mb-1">Support Backlog</span>
              <span className="text-3xl font-black text-slate-900">{stats.support_backlog_count}</span>
              <span className="text-[11px] text-slate-400 block mt-1">Awaiting counsellor review</span>
            </div>
          </div>
        )}

        {/* Charts Row: Risk Distribution & Operational Forecast */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Risk Distribution Bar Chart (5 cols) */}
          <div className="lg:col-span-5 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <span>Risk Tier Distribution</span>
            </h3>
            <p className="text-xs text-slate-500">
              Anonymized active cases grouped by current Saathi Vulnerability Index (SVI).
            </p>

            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={riskChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                  <YAxis stroke="#94a3b8" fontSize={11} />
                  <Tooltip />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Futuristic Feature: Support Demand Forecast (7 cols) */}
          <div className="lg:col-span-7 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-teal-50 text-teal-700">
                  <TrendingUp className="w-4 h-4" />
                </span>
                <h3 className="text-sm font-bold text-slate-900">
                  Support Demand Forecast (Workload Projection)
                </h3>
              </div>
              <span className="text-[10px] uppercase font-bold text-teal-800 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                Operational Planning Only
              </span>
            </div>

            <p className="text-xs text-slate-500">
              Estimates upcoming institutional support capacity based on current case acceleration velocities. Does not predict crime or human behavior.
            </p>

            <div className="space-y-3 pt-2">
              {stats?.demand_forecast.map((df, idx) => (
                <div
                  key={idx}
                  className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <h4 className="font-bold text-slate-900">{df.support_type}</h4>
                    <span className="text-[11px] text-slate-500">Current load: {df.current_demand}</span>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 block uppercase">Next 7 Days</span>
                      <strong className="text-sm font-bold text-teal-800">~{df.projected_7d}</strong>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 block uppercase">Next 14 Days</span>
                      <strong className="text-sm font-bold text-slate-700">~{df.projected_14d}</strong>
                    </div>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      df.urgency_level === 'CRITICAL' ? 'bg-rose-100 text-rose-800' : 'bg-teal-100 text-teal-800'
                    }`}>
                      {df.urgency_level}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* District Comparison Table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-6 border-b border-slate-200">
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-teal-700" />
              <span>Inter-District Vulnerability & SLA Comparison</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Comparative metrics across pilot districts in Uttar Pradesh.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left text-slate-700">
              <thead className="bg-slate-50 text-slate-500 uppercase font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-6 py-3">District</th>
                  <th className="px-6 py-3">Active Cases</th>
                  <th className="px-6 py-3">Critical</th>
                  <th className="px-6 py-3">High Priority</th>
                  <th className="px-6 py-3">Escalating Watch</th>
                  <th className="px-6 py-3">Avg SLA Response</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-medium">
                {stats?.district_comparison.map((d, i) => (
                  <tr key={i} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-6 py-3.5 font-bold text-slate-900">{d.district_name}</td>
                    <td className="px-6 py-3.5">{d.total_cases}</td>
                    <td className="px-6 py-3.5 text-rose-700 font-bold">{d.critical_count}</td>
                    <td className="px-6 py-3.5 text-orange-700">{d.high_count}</td>
                    <td className="px-6 py-3.5">
                      {d.escalating_count > 0 ? (
                        <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-800 font-bold text-[11px]">
                          {d.escalating_count} Cases
                        </span>
                      ) : (
                        <span className="text-slate-400">None</span>
                      )}
                    </td>
                    <td className="px-6 py-3.5 font-mono">{d.mean_response_hours} hrs</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
};
