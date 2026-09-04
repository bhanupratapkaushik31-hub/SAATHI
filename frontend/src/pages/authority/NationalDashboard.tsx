import React, { useState } from 'react';
import { Globe } from 'lucide-react';
import { IndiaMapVisualizer } from '../../components/common/IndiaMapVisualizer';
import { MOCK_STATES } from '../../mock/mockDistricts';
import type { StateSummaryInfo } from '../../mock/mockDistricts';

export const NationalDashboard: React.FC = () => {
  const [selectedState, setSelectedState] = useState<string>('All India');
  const [selectedStateData, setSelectedStateData] = useState<StateSummaryInfo | null>(null);

  const states = MOCK_STATES;

  return (
    <div className="space-y-6">
      
      {/* National Command Center Header */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-teal-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-500/20 text-teal-300 text-xs font-bold uppercase tracking-wider mb-2">
            <Globe className="w-3.5 h-3.5" />
            <span>Pan-India Executive Command Center • NHAA 14566</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            National Atrocities Early-Warning & Distress Intelligence
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-2xl mt-1">
            Aggregated, privacy-preserving nationwide monitoring for the Ministry of Social Justice and Empowerment and National Human Rights Commissions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 rounded-full bg-slate-800 text-teal-400 text-xs font-mono font-bold border border-slate-700">
            States: 28 • UTs: 8
          </span>
        </div>
      </div>

      {/* National KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-xs font-semibold text-slate-500 block">Total Monitored Cases</span>
          <div className="text-3xl font-black text-slate-900">1,695</div>
          <span className="text-[11px] text-teal-700 font-semibold block">Continuous longitudinal tracking</span>
        </div>

        <div className="bg-rose-50 p-5 rounded-2xl border border-rose-200 shadow-xs space-y-1">
          <span className="text-xs font-semibold text-rose-800 block">Critical Risk (SVI &gt; 75)</span>
          <div className="text-3xl font-black text-rose-700">194</div>
          <span className="text-[11px] text-rose-600 font-semibold block">Under 4-hour SLA watch</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-xs font-semibold text-slate-500 block">National Mean SVI</span>
          <div className="text-3xl font-black text-slate-900">56.8</div>
          <span className="text-[11px] text-slate-400 block">National baseline: 50.0</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-xs font-semibold text-slate-500 block">National SLA Compliance</span>
          <div className="text-3xl font-black text-emerald-700">92.4%</div>
          <span className="text-[11px] text-emerald-600 font-semibold block">Statutory protection adherence</span>
        </div>
      </div>

      {/* Interactive Map & State Performance Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* India Map Visualizer (7 cols) */}
        <div className="lg:col-span-7">
          <IndiaMapVisualizer
            selectedStateName={selectedState}
            onSelectState={(st) => {
              setSelectedState(st.state_name);
              setSelectedStateData(st);
            }}
          />
        </div>

        {/* State Breakdown Ranking (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-900">
              State-wise Risk Distribution
            </h3>
            <span className="text-xs text-slate-400 font-mono">Aggregated</span>
          </div>

          <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
            {states.map(s => {
              const isSelected = selectedState.toLowerCase() === s.state_name.toLowerCase();

              return (
                <div
                  key={s.state_name}
                  onClick={() => {
                    setSelectedState(s.state_name);
                    setSelectedStateData(s);
                  }}
                  className={`p-3.5 rounded-2xl border transition-all cursor-pointer space-y-2 ${
                    isSelected
                      ? 'border-teal-600 bg-teal-50/50 shadow-xs'
                      : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <strong className="text-xs font-bold text-slate-900">{s.state_name}</strong>
                    <span className="font-mono text-xs font-bold text-teal-800">
                      {s.active_cases} Cases
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>Critical: <strong className="text-rose-600">{s.critical_cases}</strong></span>
                    <span>High: <strong className="text-orange-600">{s.high_cases}</strong></span>
                    <span>Mean SVI: <strong>{s.average_svi}</strong></span>
                    <span>SLA: <strong className="text-emerald-700">{s.sla_compliance_pct}%</strong></span>
                  </div>
                </div>
              );
            })}
          </div>

          {selectedStateData && (
            <div className="p-3 bg-teal-50 rounded-xl border border-teal-200 text-[11px] text-teal-900">
              <strong>Selected Hub ({selectedStateData.state_name}):</strong> {selectedStateData.total_districts} Districts • {selectedStateData.active_cases} Active Cases • SVI {selectedStateData.average_svi}
            </div>
          )}

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-[11px] text-slate-500">
            <strong>Confidentiality Assurance:</strong> Zero personal complainant identifying information (PII) is aggregated or transmitted to national dashboards.
          </div>
        </div>

      </div>

    </div>
  );
};
