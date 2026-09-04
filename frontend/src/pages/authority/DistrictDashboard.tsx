import React, { useState, useEffect } from 'react';
import { analyticsService } from '../../services/analyticsService';
import type { DistrictDetailedInfo } from '../../mock/mockDistricts';
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import {
  Building, Filter
} from 'lucide-react';

export const DistrictDashboard: React.FC = () => {
  const [selectedDistrictName, setSelectedDistrictName] = useState<string>('Varanasi');
  const [districtData, setDistrictData] = useState<DistrictDetailedInfo>(() => {
    return analyticsService.getDistrictDetailedInfo('Varanasi');
  });

  const districtsList = analyticsService.getAllDistricts();

  useEffect(() => {
    setDistrictData(analyticsService.getDistrictDetailedInfo(selectedDistrictName));
  }, [selectedDistrictName]);

  const riskBarData = [
    { name: 'Low', count: districtData.risk_distribution.LOW, fill: '#10b981' },
    { name: 'Moderate', count: districtData.risk_distribution.MODERATE, fill: '#f59e0b' },
    { name: 'High', count: districtData.risk_distribution.HIGH, fill: '#f97316' },
    { name: 'Critical', count: districtData.risk_distribution.CRITICAL, fill: '#e11d48' }
  ];

  return (
    <div className="space-y-6">
      
      {/* Header with District Selector & Filters */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 bg-blue-50 text-blue-700 rounded-xl">
              <Building className="w-5 h-5" />
            </span>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              District Operational Intelligence Desk
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            District-level triage oversight, SLA response compliance, and protection intervention routing.
          </p>
        </div>

        {/* Filter Bar */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-600 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" />
            <span>Select District:</span>
          </span>
          <select
            value={selectedDistrictName}
            onChange={(e) => setSelectedDistrictName(e.target.value)}
            className="text-xs font-bold bg-slate-100 border border-slate-300 rounded-xl px-3 py-2 text-slate-900 outline-none cursor-pointer"
          >
            {districtsList.map(d => (
              <option key={d.district_name} value={d.district_name}>
                {d.district_name} ({d.state})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-xs font-semibold text-slate-500 block">Active Monitored Cases</span>
          <div className="text-3xl font-black text-slate-900">{districtData.total_cases}</div>
          <span className="text-[11px] text-teal-700 font-semibold block">Under continuous watch</span>
        </div>

        <div className="bg-rose-50 p-5 rounded-2xl border border-rose-200 shadow-xs space-y-1">
          <span className="text-xs font-semibold text-rose-800 block">Critical Risk (SVI &gt; 75)</span>
          <div className="text-3xl font-black text-rose-700">{districtData.critical_count}</div>
          <span className="text-[11px] text-rose-600 font-semibold block">Urgent SLA dispatch active</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-xs font-semibold text-slate-500 block">Mean Response Time</span>
          <div className="text-3xl font-black text-slate-900">{districtData.mean_response_hours}h</div>
          <span className="text-[11px] text-emerald-600 font-semibold block">Target: Under 4.0 hours</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-xs font-semibold text-slate-500 block">Pending Interventions</span>
          <div className="text-3xl font-black text-slate-900">
            {districtData.counselling_pending + districtData.protection_pending}
          </div>
          <span className="text-[11px] text-slate-400 block">
            {districtData.protection_pending} Protection • {districtData.counselling_pending} Counselling
          </span>
        </div>

      </div>

      {/* Charts Row: Risk Distribution & Monthly SVI Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Risk Distribution Chart (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Risk Tier Distribution</h3>
            <p className="text-xs text-slate-500">
              Active cases in {districtData.district_name} categorized by Saathi Vulnerability Index.
            </p>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={riskBarData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderRadius: '8px', color: '#fff', fontSize: '11px' }}
                />
                <Bar dataKey="count" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Distress Progression Trend (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">District Distress Progression Trend</h3>
            <p className="text-xs text-slate-500">
              Longitudinal average SVI index tracking over the last 4 reporting months.
            </p>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={districtData.monthly_trend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis domain={[30, 80]} tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderRadius: '8px', color: '#fff', fontSize: '11px' }}
                />
                <Line
                  type="monotone"
                  dataKey="avg_svi"
                  stroke="#0f766e"
                  strokeWidth={3}
                  dot={{ r: 5, fill: '#0f766e' }}
                  name="Mean SVI Score"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* Institutional Resource Allocation & Duty Roster */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between border-b border-slate-100 pb-3 gap-2">
          <h3 className="text-sm font-bold text-slate-900">
            District Workload Capacity & Resource Allocation Roster ({districtData.district_name})
          </h3>
          <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
            RESOURCE PRESSURE WATCH: DLSA Legal Capacity at 95%
          </span>
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
            <span className="text-slate-400 block uppercase font-mono">Special SC/ST Police Station</span>
            <strong className="text-slate-900 font-bold block text-sm">Varanasi Cantt Police Desk</strong>
            <span className="text-slate-500 block">Patrol Vehicles: 3 Active • Protection Capacity: 70%</span>
            <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
              <div className="bg-teal-600 h-full rounded-full" style={{ width: '70%' }} />
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-300 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-amber-800 block uppercase font-mono font-bold">District Legal Services Authority</span>
              <span className="text-[10px] font-black text-rose-700 bg-rose-100 px-1.5 py-0.5 rounded">95% FULL</span>
            </div>
            <strong className="text-slate-900 font-bold block text-sm">DLSA District Court Compound</strong>
            <span className="text-slate-600 block">Panel Advocates: 8 Assigned • Workload Pressure Active</span>
            <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
              <div className="bg-rose-600 h-full rounded-full" style={{ width: '95%' }} />
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
            <span className="text-slate-400 block uppercase font-mono">District Mental Health Unit</span>
            <strong className="text-slate-900 font-bold block text-sm">Kabir Chaura Hospital</strong>
            <span className="text-slate-500 block">Counsellors Active: 80% Utilization (12/15 active cases)</span>
            <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
              <div className="bg-teal-600 h-full rounded-full" style={{ width: '80%' }} />
            </div>
          </div>
        </div>
      </div>

    </div>
  );
};
