import React, { useState } from 'react';
import { reportService } from '../../services/reportService';
import type { ReportItem } from '../../types';
import { FileText, Download, Printer, Plus, CheckCircle2 } from 'lucide-react';
import { Button } from '../../components/common/Button';

export const ReportsPage: React.FC = () => {
  const [reports, setReports] = useState<ReportItem[]>(reportService.getReports());
  const [selectedType, setSelectedType] = useState<ReportItem['type']>('WEEKLY');
  const [jurisdictionInput, setJurisdictionInput] = useState<string>('District Varanasi');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);

  const handleGenerate = () => {
    setIsGenerating(true);
    setTimeout(() => {
      reportService.generateReport(selectedType, jurisdictionInput);
      setReports(reportService.getReports());
      setIsGenerating(false);
      setSuccessNotice(`New ${selectedType} report generated successfully!`);
      setTimeout(() => setSuccessNotice(null), 3500);
    }, 600);
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 bg-teal-50 text-teal-800 rounded-xl">
              <FileText className="w-5 h-5" />
            </span>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Reports & Audit Documentation Center
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Generate and export statutory monitoring summaries, SLA performance reports, and district demand audits.
          </p>
        </div>

        {/* Generate Report Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value as any)}
            className="text-xs font-bold bg-slate-100 border border-slate-300 rounded-xl px-3 py-2 text-slate-900 outline-none cursor-pointer"
          >
            <option value="DAILY">Daily Executive Summary</option>
            <option value="WEEKLY">Weekly Protection Review</option>
            <option value="MONTHLY">Monthly Demand Forecast</option>
            <option value="DISTRICT">District Audit Report</option>
            <option value="STATE">State Comprehensive Log</option>
            <option value="INTERVENTION">Intervention SLA Audit</option>
          </select>

          <input
            type="text"
            value={jurisdictionInput}
            onChange={(e) => setJurisdictionInput(e.target.value)}
            placeholder="Jurisdiction (e.g. District Varanasi)"
            className="text-xs font-semibold bg-slate-100 border border-slate-300 rounded-xl px-3 py-2 text-slate-900 outline-none"
          />

          <Button
            variant="primary"
            size="sm"
            onClick={handleGenerate}
            isLoading={isGenerating}
            leftIcon={<Plus className="w-3.5 h-3.5" />}
          >
            Generate Report
          </Button>
        </div>
      </div>

      {successNotice && (
        <div className="p-4 bg-emerald-50 border border-emerald-300 text-xs font-semibold text-emerald-900 rounded-2xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{successNotice}</span>
        </div>
      )}

      {/* Reports List */}
      <div className="space-y-4">
        {reports.map(rep => (
          <div
            key={rep.id}
            className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-teal-800 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                    {rep.id}
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700 uppercase">
                    {rep.type}
                  </span>
                  <span className="text-xs font-semibold text-slate-500">
                    📍 {rep.jurisdiction}
                  </span>
                </div>
                <h3 className="text-base font-extrabold text-slate-900 mt-1">
                  {rep.title}
                </h3>
              </div>

              <div className="text-right text-xs text-slate-400 font-mono">
                <span>{rep.generatedAt}</span>
              </div>
            </div>

            {/* Metrics Snapshot */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">Total Cases</span>
                <span className="text-sm font-bold text-slate-900 mt-0.5 block">{rep.totalCases}</span>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">Critical Risk</span>
                <span className="text-sm font-bold text-rose-700 mt-0.5 block">{rep.criticalCases}</span>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">Mean SVI</span>
                <span className="text-sm font-bold text-slate-900 mt-0.5 block">{rep.avgSviScore}</span>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">SLA Adherence</span>
                <span className="text-sm font-bold text-emerald-700 mt-0.5 block">{rep.slaAdherencePct}%</span>
              </div>
            </div>

            {/* Summary Text */}
            <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-100">
              <strong>Executive Summary:</strong> {rep.summary}
            </p>

            {/* Export Buttons */}
            <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
              <Button
                variant="outline"
                size="sm"
                onClick={() => reportService.exportCSV(rep)}
                leftIcon={<Download className="w-3.5 h-3.5" />}
              >
                Export CSV
              </Button>

              <Button
                variant="gov"
                size="sm"
                onClick={() => reportService.exportPDF(rep)}
                leftIcon={<Printer className="w-3.5 h-3.5" />}
              >
                Export PDF / Print
              </Button>
            </div>
          </div>
        ))}
      </div>

    </div>
  );
};
