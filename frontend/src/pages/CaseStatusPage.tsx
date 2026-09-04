import React, { useState } from 'react';
import { MOCK_CASES, MOCK_CASE_DETAILS } from '../mock/mockCases';
import {
  CheckCircle2, Shield, FileText, Search, ArrowLeft, Copy, Check
} from 'lucide-react';

interface CaseStatusPageProps {
  initialCaseId?: number;
  setActiveTab?: (tab: string) => void;
  onOpenEmergency?: () => void;
}

export const CaseStatusPage: React.FC<CaseStatusPageProps> = ({
  initialCaseId = 4,
  setActiveTab
}) => {
  const [caseNumberInput, setCaseNumberInput] = useState<string>('CASE-20481');
  const [activeCase, setActiveCase] = useState(() => {
    return MOCK_CASE_DETAILS[initialCaseId] || MOCK_CASE_DETAILS[4];
  });
  const [copied, setCopied] = useState<boolean>(false);

  // Simplified victim-facing 4-stage timeline
  const patientTimeline = [
    {
      num: 1,
      title: 'Support Request Received',
      iconColor: 'bg-emerald-500 text-white',
      status: '🟢 COMPLETED',
      date: '15 March 2024',
      description: 'Your request for support was securely received and recorded by SAATHI.'
    },
    {
      num: 2,
      title: 'Under Review',
      iconColor: 'bg-amber-500 text-white',
      status: '🟡 COMPLETED',
      date: '16 March 2024',
      description: 'An authorized support team member reviewed your check-in and requirements.'
    },
    {
      num: 3,
      title: 'Support Assigned',
      iconColor: 'bg-blue-600 text-white',
      status: '🔵 IN PROGRESS',
      date: 'Active',
      description: 'A trained human counsellor and legal representative have been assigned to assist you.'
    },
    {
      num: 4,
      title: 'Follow-up Scheduled',
      iconColor: 'bg-emerald-600 text-white',
      status: '🟢 SCHEDULED',
      date: 'Upcoming',
      description: 'Your assigned counsellor will check in with you regularly to ensure your continued safety.'
    }
  ];

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const found = MOCK_CASES.find(c => c.case_number.toLowerCase() === caseNumberInput.trim().toLowerCase());
    if (found) {
      setActiveCase(MOCK_CASE_DETAILS[found.id] || MOCK_CASE_DETAILS[4]);
    }
  };

  const handleCopyId = () => {
    navigator.clipboard.writeText(activeCase.case_number);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-8 animate-fade-in">
      
      {/* Back Button */}
      {setActiveTab && (
        <button
          onClick={() => setActiveTab('support-home')}
          className="flex items-center gap-1.5 text-xs font-bold text-teal-800 hover:text-teal-950 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Support Home</span>
        </button>
      )}

      {/* Page Title */}
      <div className="text-center space-y-2">
        <div className="w-16 h-16 rounded-3xl bg-blue-100 text-blue-700 flex items-center justify-center mx-auto shadow-2xs">
          <FileText className="w-8 h-8" />
        </div>
        <h1 className="text-3xl font-extrabold text-teal-950 font-serif">
          My Case & Support Progress
        </h1>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          Track the status of your support request simply and securely.
        </p>
      </div>

      {/* Case Lookup Bar */}
      <form onSubmit={handleSearch} className="max-w-md mx-auto flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={caseNumberInput}
            onChange={(e) => setCaseNumberInput(e.target.value)}
            placeholder="Enter Case Reference (e.g. CASE-20481)"
            className="w-full pl-10 pr-3 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-mono font-bold focus:outline-none focus:ring-2 focus:ring-teal-600"
          />
        </div>
        <button
          type="submit"
          className="px-4 py-2.5 bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold rounded-xl cursor-pointer shadow-2xs"
        >
          Check Status
        </button>
      </form>

      {/* Case Header Card */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <span className="text-xs font-bold text-slate-400 block uppercase">Case Reference ID</span>
            <div className="flex items-center gap-2 mt-0.5">
              <strong className="text-xl font-mono font-extrabold text-teal-950">
                {activeCase.case_number}
              </strong>
              <button
                onClick={handleCopyId}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-800 cursor-pointer"
                title="Copy Case ID"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2 bg-emerald-50 text-emerald-900 border border-emerald-200 px-3.5 py-1.5 rounded-full text-xs font-bold">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Support Journey Active</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-slate-600">
          <div>
            <span className="font-semibold block text-slate-400">District & Region</span>
            <strong className="text-slate-900">{activeCase.district}, {activeCase.state}</strong>
          </div>
          <div>
            <span className="font-semibold block text-slate-400">Assigned Support</span>
            <strong className="text-slate-900">{(activeCase as any).assigned_counsellor || 'District Support Team'}</strong>
          </div>
        </div>
      </div>

      {/* Patient Case Timeline */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
        <h3 className="text-lg font-bold text-teal-950 font-serif">Support Progress Timeline</h3>
        
        <div className="relative space-y-8 before:absolute before:inset-0 before:left-5 before:w-0.5 before:bg-slate-200">
          {patientTimeline.map((item) => (
            <div key={item.num} className="relative flex items-start gap-4 pl-2">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs z-10 ${item.iconColor} shadow-xs`}>
                {item.num}
              </div>
              
              <div className="flex-1 bg-slate-50 border border-slate-200/80 p-4 rounded-2xl space-y-1">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h4 className="font-bold text-slate-900 text-sm">{item.title}</h4>
                  <span className="text-[11px] font-semibold text-slate-500 bg-white px-2 py-0.5 rounded border border-slate-200">
                    {item.date}
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {item.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Privacy Safeguard Note */}
      <div className="bg-teal-50 border border-teal-200 p-4 rounded-2xl flex items-center gap-3 text-xs text-teal-900">
        <Shield className="w-5 h-5 text-teal-700 flex-shrink-0" />
        <span>Your case updates are confidential. Internal diagnostic scores and administrative notes are protected and reviewed solely by authorized human officers.</span>
      </div>

    </div>
  );
};
