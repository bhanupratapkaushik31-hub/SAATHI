import type { ReportItem } from '../types';
import { MOCK_REPORTS } from '../mock/mockReports';

let localReports: ReportItem[] = [...MOCK_REPORTS];

export const reportService = {
  getReports(): ReportItem[] {
    return [...localReports];
  },

  generateReport(type: ReportItem['type'], jurisdiction: string): ReportItem {
    const newRep: ReportItem = {
      id: `rep-${Date.now()}`,
      title: `${jurisdiction} ${type} Distress & Protection Report`,
      type,
      generatedAt: new Date().toLocaleString(),
      period: 'Past Period Review',
      jurisdiction,
      totalCases: type === 'NATIONAL' ? 1695 : type === 'STATE' ? 486 : 42,
      criticalCases: type === 'NATIONAL' ? 194 : type === 'STATE' ? 58 : 6,
      avgSviScore: 58.2,
      slaAdherencePct: 93.6,
      summary: `Automated ${type.toLowerCase()} audit compiled for ${jurisdiction}. All priority alerts accounted for within statutory response SLAs.`
    };
    localReports.unshift(newRep);
    return newRep;
  },

  exportCSV(report: ReportItem): void {
    const csvContent = [
      'Report ID,Title,Type,Jurisdiction,Generated At,Period,Total Cases,Critical Cases,Avg SVI,SLA Adherence %',
      `"${report.id}","${report.title}","${report.type}","${report.jurisdiction}","${report.generatedAt}","${report.period}",${report.totalCases},${report.criticalCases},${report.avgSviScore},${report.slaAdherencePct}%`
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `${report.id}_export.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  },

  exportPDF(report: ReportItem): void {
    // Open a clean printable view for the report
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${report.title} - Government of India</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 30px; color: #1e293b; line-height: 1.6; }
            .header { border-bottom: 2px solid #0f766e; padding-bottom: 15px; margin-bottom: 20px; }
            .badge { display: inline-block; padding: 4px 8px; background: #f1f5f9; border-radius: 4px; font-size: 12px; font-weight: bold; }
            .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 15px; margin: 20px 0; }
            .card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; }
            .val { font-size: 24px; font-weight: bold; color: #0f172a; }
            .lbl { font-size: 11px; color: #64748b; text-transform: uppercase; }
            .disclaimer { margin-top: 30px; font-size: 11px; color: #64748b; border-top: 1px solid #e2e8f0; padding-top: 10px; }
          </style>
        </head>
        <body>
          <div class="header">
            <h2>SAATHI (सारथी) • Official Protection & Distress Report</h2>
            <p><strong>${report.title}</strong> • Jurisdiction: ${report.jurisdiction}</p>
            <p style="font-size: 12px; color: #64748b;">Generated on: ${report.generatedAt} | Review Period: ${report.period}</p>
          </div>

          <div class="grid">
            <div class="card"><div class="lbl">Total Monitored Cases</div><div class="val">${report.totalCases}</div></div>
            <div class="card"><div class="lbl">Critical Risk (SVI &gt; 75)</div><div class="val" style="color: #b91c1c;">${report.criticalCases}</div></div>
            <div class="card"><div class="lbl">Average Distress (SVI)</div><div class="val">${report.avgSviScore}</div></div>
            <div class="card"><div class="lbl">SLA Response Adherence</div><div class="val" style="color: #047857;">${report.slaAdherencePct}%</div></div>
          </div>

          <h3>Executive Summary</h3>
          <p>${report.summary}</p>

          <div class="disclaimer">
            CONFIDENTIAL • FOR AUTHORIZED HUMAN PROFESSIONAL USE ONLY.<br/>
            SAATHI provides longitudinal decision support and early warning triage. It does not provide medical diagnoses.
          </div>
          <script>
            window.onload = function() { window.print(); }
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  }
};
