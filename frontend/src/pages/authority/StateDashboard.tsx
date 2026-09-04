import React from 'react';
import { analyticsService } from '../../services/analyticsService';
import { Landmark } from 'lucide-react';

export const StateDashboard: React.FC = () => {
  const districts = analyticsService.getAllDistricts();

  return (
    <div className="space-y-6">
      
      {/* State Header Banner */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 bg-purple-50 text-purple-700 rounded-xl">
              <Landmark className="w-5 h-5" />
            </span>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              State Authority Oversight (Uttar Pradesh)
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Aggregated state-wide distress monitoring across 75 districts under the SC/ST (Prevention of Atrocities) Rules.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 rounded-full bg-purple-50 text-purple-800 text-xs font-bold border border-purple-200">
            Jurisdiction: 75 Districts Monitored
          </span>
        </div>
      </div>

      {/* State High-Level KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-xs font-semibold text-slate-500 block">Total Active Cases</span>
          <div className="text-3xl font-black text-slate-900">486</div>
          <span className="text-[11px] text-teal-700 font-semibold block">Across all monitored districts</span>
        </div>

        <div className="bg-rose-50 p-5 rounded-2xl border border-rose-200 shadow-xs space-y-1">
          <span className="text-xs font-semibold text-rose-800 block">Critical Risk (SVI &gt; 75)</span>
          <div className="text-3xl font-black text-rose-700">58</div>
          <span className="text-[11px] text-rose-600 font-semibold block">High intimidation alert active</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-xs font-semibold text-slate-500 block">Statewide Mean SVI</span>
          <div className="text-3xl font-black text-slate-900">58.6</div>
          <span className="text-[11px] text-slate-400 block">Baseline stability threshold: 50.0</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-xs font-semibold text-slate-500 block">SLA Compliance Rate</span>
          <div className="text-3xl font-black text-emerald-700">93.5%</div>
          <span className="text-[11px] text-emerald-600 font-semibold block">✓ Within statutory SLA</span>
        </div>
      </div>

      {/* District Comparison & Ranking Table */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              District Comparative Vulnerability Index & Triage Ranking
            </h2>
            <p className="text-xs text-slate-500">
              Districts prioritized by critical caseload, mean distress acceleration, and pending interventions.
            </p>
          </div>
          <span className="text-xs font-mono text-slate-400">Live Telemetry</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-slate-500 uppercase font-semibold text-[10px] tracking-wider border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">District</th>
                <th className="py-3 px-4">Active Cases</th>
                <th className="py-3 px-4">Critical Tier</th>
                <th className="py-3 px-4">High Tier</th>
                <th className="py-3 px-4">Mean SVI</th>
                <th className="py-3 px-4">Escalation Rate</th>
                <th className="py-3 px-4">Pending Interventions</th>
                <th className="py-3 px-4">Mean Response</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {districts.map((d) => (
                <tr key={d.district_name} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3.5 px-4 font-bold text-slate-900">
                    {d.district_name}
                  </td>
                  <td className="py-3.5 px-4 font-semibold">
                    {d.total_cases}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="px-2 py-0.5 rounded font-bold bg-rose-100 text-rose-800">
                      {d.critical_count}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="px-2 py-0.5 rounded font-bold bg-orange-100 text-orange-800">
                      {d.high_count}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                    {d.avg_svi}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="text-rose-600 font-semibold">
                      +{((d.escalating_count / d.total_cases) * 100).toFixed(1)}%
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-slate-800">
                    {d.counselling_pending + d.protection_pending} pending
                  </td>
                  <td className="py-3.5 px-4 font-mono text-emerald-700 font-semibold">
                    {d.mean_response_hours}h
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};
