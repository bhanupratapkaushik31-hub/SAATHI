import React, { useState } from 'react';
import type { AuditLogEntry } from '../../types';
import { Shield, Lock, UserCheck, Key } from 'lucide-react';

export const AdminAuditPage: React.FC = () => {
  const [logs] = useState<AuditLogEntry[]>([
    {
      id: 'AUD-9912',
      timestamp: '2024-04-18 10:18:24',
      actorName: 'Dr. Sunita Sharma',
      actorRole: 'Trauma Counsellor',
      action: 'Acknowledge RED Priority Alert',
      targetResource: 'CASE-20481 (Varanasi)',
      ipAddress: '10.24.112.44 (DMHP LAN)',
      status: 'SUCCESS'
    },
    {
      id: 'AUD-9911',
      timestamp: '2024-04-18 10:15:10',
      actorName: 'System Trigger Engine',
      actorRole: 'Automated Scoring',
      action: 'SVI Recalculation (+12.5 pts, CRITICAL)',
      targetResource: 'CASE-20481 (Varanasi)',
      ipAddress: '127.0.0.1 (Local AI Core)',
      status: 'SUCCESS'
    },
    {
      id: 'AUD-9910',
      timestamp: '2024-04-18 09:32:00',
      actorName: 'DySP Ramesh Choudhary',
      actorRole: 'District Police Cell',
      action: 'Assigned Protection Verification',
      targetResource: 'CASE-40621 (Jaipur)',
      ipAddress: '10.18.42.9 (Police WAN)',
      status: 'SUCCESS'
    },
    {
      id: 'AUD-9909',
      timestamp: '2024-04-17 16:30:15',
      actorName: 'Advocate Rajesh Mishra',
      actorRole: 'DLSA Legal Counsel',
      action: 'Drafted Protection Petition',
      targetResource: 'CASE-10303 (Varanasi)',
      ipAddress: '10.24.110.12 (Court LAN)',
      status: 'SUCCESS'
    },
    {
      id: 'AUD-9908',
      timestamp: '2024-04-17 14:10:00',
      actorName: 'External Query Monitor',
      actorRole: 'Unauthenticated Request',
      action: 'Blocked PII Lookup Attempt',
      targetResource: 'Victim Phone Registry',
      ipAddress: '192.168.1.104',
      status: 'FLAGGED'
    }
  ]);

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 bg-slate-100 text-slate-800 rounded-xl">
              <Shield className="w-5 h-5" />
            </span>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              System Administration & Immutable Audit Trail
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Tamper-evident logs of case accesses, automated SVI score adjustments, officer interventions, and security verifications.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-800 text-xs font-mono font-bold border border-emerald-200">
            Hash Ledger: SHA-256 Verified
          </span>
        </div>
      </div>

      {/* Security Principles Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-2">
          <div className="flex items-center gap-2 text-teal-700 font-bold text-xs">
            <Lock className="w-4 h-4" />
            <span>Role-Based Access Control (RBAC)</span>
          </div>
          <p className="text-xs text-slate-600">
            Strict separation of privileges: Counsellors access clinical histories; Police officers view protection tasks; Administrative heads see zero unmasked PII.
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-2">
          <div className="flex items-center gap-2 text-purple-700 font-bold text-xs">
            <Key className="w-4 h-4" />
            <span>Cryptographic Hashing</span>
          </div>
          <p className="text-xs text-slate-600">
            Complainant names and phone numbers are salted and hashed. Every automated indicator extraction is provenance-linked to verbatim utterances.
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-2">
          <div className="flex items-center gap-2 text-blue-700 font-bold text-xs">
            <UserCheck className="w-4 h-4" />
            <span>Human Responsibility Mandate</span>
          </div>
          <p className="text-xs text-slate-600">
            AI recommendations cannot alter judicial charges or dispatch armed escorts autonomously. An authorized human official must explicitly confirm all critical actions.
          </p>
        </div>
      </div>

      {/* Audit Log Table */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 className="text-base font-bold text-slate-900">
            System Event & Security Verification Logs
          </h2>
          <span className="text-xs text-slate-400 font-mono">Real-Time Ledger</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-slate-500 uppercase font-semibold text-[10px] tracking-wider border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Log ID</th>
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Actor & Role</th>
                <th className="py-3 px-4">Action Description</th>
                <th className="py-3 px-4">Target Resource</th>
                <th className="py-3 px-4">Network IP</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {logs.map(log => (
                <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3.5 px-4 font-mono font-bold text-teal-800">
                    {log.id}
                  </td>
                  <td className="py-3.5 px-4 text-slate-500 font-mono">
                    {log.timestamp}
                  </td>
                  <td className="py-3.5 px-4">
                    <strong className="text-slate-900 block">{log.actorName}</strong>
                    <span className="text-[11px] text-slate-400">{log.actorRole}</span>
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-slate-900">
                    {log.action}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-slate-600">
                    {log.targetResource}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-slate-400 text-[11px]">
                    {log.ipAddress}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      log.status === 'SUCCESS' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                    }`}>
                      {log.status}
                    </span>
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
