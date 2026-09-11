import React, { useState } from 'react';
import { MOCK_CASES, MOCK_CASE_DETAILS } from '../mock/mockCases';
import { usePatientAuth } from '../context/PatientAuthContext';
import {
  CheckCircle2, Shield, FileText, Search, ArrowLeft, Copy, Check,
  Activity, TrendingUp, BellRing, User, Mic, MessageSquare, Sparkles,
  History, ArrowDownRight, ArrowUpRight, Clock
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
  const { currentPatient } = usePatientAuth();
  const [caseNumberInput, setCaseNumberInput] = useState<string>('CASE-20481');
  const [activeCase, setActiveCase] = useState(() => {
    return MOCK_CASE_DETAILS[initialCaseId] || MOCK_CASE_DETAILS[4];
  });
  const [copied, setCopied] = useState<boolean>(false);

  // Longitudinal trajectory history calculations
  const historyList = currentPatient?.assessmentHistory || [];
  const latestSession = historyList[0];
  const previousSession = historyList[1];
  const hasMultipleSessions = Boolean(latestSession && previousSession);
  const scoreDelta = hasMultipleSessions && latestSession && previousSession ? latestSession.score - previousSession.score : 0;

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

      {/* ═════════════════════════════════════════════════════════════════ */}
      {/* PATIENT CONDITION ANALYSIS & DISTRESS SCORE (SVI) CARD            */}
      {/* ═════════════════════════════════════════════════════════════════ */}
      <div className="bg-white border-2 border-teal-600/30 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6 animate-fade-in">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold ${
                currentPatient?.hasCalculatedScore ? 'bg-teal-100 text-teal-800' : 'bg-amber-100 text-amber-800'
              }`}>
                <Activity className={`w-4 h-4 ${currentPatient?.hasCalculatedScore ? 'text-teal-700' : 'text-amber-700'}`} />
              </div>
              <div>
                <span className="text-[10px] font-bold text-teal-800 uppercase tracking-wider block">
                  Clinical Triage Metric • Saathi Vulnerability Index (SVI)
                </span>
                <h3 className="text-xl font-extrabold text-slate-900 font-serif">
                  Patient Condition Analysis Score
                </h3>
              </div>
            </div>
            <p className="text-xs text-slate-500 max-w-xl leading-relaxed">
              This score evaluates your emotional distress, immediate physical safety threats, and social support levels to prioritize rapid care and emergency intervention.
            </p>
          </div>

          <div className="flex items-baseline gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
            <div>
              <span className="text-[10px] font-bold text-slate-400 block uppercase">
                {currentPatient?.hasCalculatedScore ? 'Calculated Score' : 'Status'}
              </span>
              <div className="flex items-baseline gap-2">
                {currentPatient?.hasCalculatedScore ? (
                  <>
                    <span className="text-4xl font-black text-slate-900 font-mono tracking-tight">
                      {(currentPatient?.latestConditionScore ?? activeCase?.latest_score ?? 0).toFixed(1)}
                    </span>
                    <span className="text-slate-400 text-xs font-bold">/ 100</span>
                  </>
                ) : (
                  <span className="text-xl font-bold text-slate-700">
                    Not Yet Calculated
                  </span>
                )}
              </div>
            </div>
            <span className={`px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider border ${
              currentPatient?.hasCalculatedScore
                ? ((currentPatient?.latestRiskLevel || activeCase.latest_risk) === 'CRITICAL'
                    ? 'bg-rose-100 text-rose-800 border-rose-300'
                    : 'bg-amber-100 text-amber-800 border-amber-300')
                : 'bg-slate-100 text-slate-700 border-slate-300'
            }`}>
              {currentPatient?.hasCalculatedScore
                ? `${currentPatient?.latestRiskLevel || activeCase.latest_risk} RISK`
                : 'AWAITING INPUT'}
            </span>
          </div>
        </div>

        {/* If Score is Pending: Prompt User to complete Voice or Chat check-in */}
        {!currentPatient?.hasCalculatedScore ? (
          <div className="p-6 rounded-2xl bg-gradient-to-r from-teal-50 to-emerald-50 border border-teal-200 text-center space-y-4">
            <div className="max-w-md mx-auto space-y-1">
              <strong className="text-base font-bold text-teal-950 font-serif block">
                Your Condition Has Not Been Analyzed Yet
              </strong>
              <p className="text-xs text-slate-600 leading-relaxed">
                To calculate an accurate condition and vulnerability score, choose your preferred method below. Our AI will analyze your acoustic voice markers or conversation text and immediately show your score.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              {setActiveTab && (
                <>
                  <button
                    onClick={() => setActiveTab('voice')}
                    className="px-5 py-3 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer shadow-sm transition-all"
                  >
                    <Mic className="w-4 h-4" />
                    <span>Analyze via Voice Assistant</span>
                  </button>

                  <button
                    onClick={() => setActiveTab('chat')}
                    className="px-5 py-3 bg-white hover:bg-slate-100 text-teal-900 border border-teal-300 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition-all shadow-2xs"
                  >
                    <MessageSquare className="w-4 h-4 text-teal-700" />
                    <span>Analyze via Chatbot</span>
                  </button>

                  <button
                    onClick={() => setActiveTab('first-contact')}
                    className="px-4 py-3 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-slate-500" />
                    <span>Full Assessment</span>
                  </button>
                </>
              )}
            </div>
          </div>
        ) : (
          /* When Score Has Been Calculated: Show Dimensions Breakdown */
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-slate-700">
              <span>Core Condition Dimensions Breakdown (Calculated via {currentPatient?.assessmentSource || 'Analysis'})</span>
              <span className="text-[11px] text-teal-800 font-medium flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5" />
                Trajectory Velocity: <strong>{activeCase.direction || 'ESCALATING'}</strong>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              
              {/* Safety & Threats */}
              <div className="p-3.5 rounded-2xl bg-rose-50/70 border border-rose-200 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600 font-semibold">Physical Safety / Threats</span>
                  <strong className="font-mono text-rose-900 font-bold">
                    {currentPatient?.conditionBreakdown?.safetyThreat || 88.0}%
                  </strong>
                </div>
                <div className="w-full h-2 bg-rose-200 rounded-full overflow-hidden">
                  <div className="h-full bg-rose-600 rounded-full" style={{ width: `${currentPatient?.conditionBreakdown?.safetyThreat || 88}%` }} />
                </div>
                <span className="text-[10px] text-rose-700 block font-medium">Intimidation & safety risk tier</span>
              </div>

              {/* Psychological Distress */}
              <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600 font-semibold">Psychological Distress</span>
                  <strong className="font-mono text-amber-900 font-bold">
                    {currentPatient?.conditionBreakdown?.psychologicalDistress || 74.0}%
                  </strong>
                </div>
                <div className="w-full h-2 bg-amber-200 rounded-full overflow-hidden">
                  <div className="h-full bg-amber-600 rounded-full" style={{ width: `${currentPatient?.conditionBreakdown?.psychologicalDistress || 74}%` }} />
                </div>
                <span className="text-[10px] text-amber-700 block font-medium">Calculated distress level</span>
              </div>

              {/* Social Support */}
              <div className="p-3.5 rounded-2xl bg-teal-50/70 border border-teal-200 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600 font-semibold">Social Vulnerability</span>
                  <strong className="font-mono text-teal-900 font-bold">
                    {currentPatient?.conditionBreakdown?.socialVulnerability || 65.0}%
                  </strong>
                </div>
                <div className="w-full h-2 bg-teal-200 rounded-full overflow-hidden">
                  <div className="h-full bg-teal-600 rounded-full" style={{ width: `${currentPatient?.conditionBreakdown?.socialVulnerability || 65}%` }} />
                </div>
                <span className="text-[10px] text-teal-700 block font-medium">Community support isolation factor</span>
              </div>

              {/* Functional Capacity */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600 font-semibold">Functional Impairment</span>
                  <strong className="font-mono text-slate-900 font-bold">
                    {currentPatient?.conditionBreakdown?.functionalImpairment || 70.0}%
                  </strong>
                </div>
                <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div className="h-full bg-slate-600 rounded-full" style={{ width: `${currentPatient?.conditionBreakdown?.functionalImpairment || 70}%` }} />
                </div>
                <span className="text-[10px] text-slate-500 block font-medium">Routine livelihood disruption</span>
              </div>

            </div>
          </div>
        )}

        {/* Emergency Contact Safeguard Strip */}
        <div className="p-4 rounded-2xl bg-gradient-to-r from-rose-50 to-orange-50 border border-rose-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <BellRing className="w-4 h-4 text-rose-600" />
              <strong className="text-xs text-rose-950 font-bold">
                Emergency Alert Action Protocol
              </strong>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-200 text-rose-900">
                {currentPatient?.hasCalculatedScore ? 'SCORE VERIFIED' : 'STANDBY'}
              </span>
            </div>
            <p className="text-xs text-rose-900">
              When your condition score is in the <strong>CRITICAL</strong> tier, dedicated trauma counsellors and DLSA officers receive priority SLA escalation (4 hours), and automated notifications are prepared for your registered emergency contacts.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            {setActiveTab && (
              <button
                onClick={() => setActiveTab('auth')}
                className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold cursor-pointer transition-all shadow-xs flex items-center gap-1.5"
              >
                <User className="w-3.5 h-3.5" />
                <span>Manage Emergency Contacts</span>
              </button>
            )}
          </div>
        </div>

      </div>

      {/* ═════════════════════════════════════════════════════════════════ */}
      {/* BEFORE VS NOW (पहले vs अब) LONGITUDINAL TRAJECTORY ANALYSIS       */}
      {/* ═════════════════════════════════════════════════════════════════ */}
      <div className="bg-white border-2 border-teal-600/30 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6 animate-fade-in">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-teal-100 text-teal-800 flex items-center justify-center font-bold">
                <History className="w-4 h-4 text-teal-700" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-teal-800 uppercase tracking-wider block">
                  Longitudinal Trajectory Comparison
                </span>
                <h3 className="text-xl font-extrabold text-slate-900 font-serif">
                  Before vs Now (पहले vs अब) Condition Analysis
                </h3>
              </div>
            </div>
            <p className="text-xs text-slate-500 max-w-xl leading-relaxed">
              Every check-in is securely preserved. Compare your past baseline state with your latest check-in to observe speech rate recovery, emotional stabilization, and safety shifts over time.
            </p>
          </div>

          {/* Quick Check-in Actions */}
          <div className="flex items-center gap-2 flex-wrap">
            {setActiveTab && (
              <>
                <button
                  onClick={() => setActiveTab('voice')}
                  className="px-3 py-2 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Mic className="w-3.5 h-3.5" />
                  <span>New Voice Check-in</span>
                </button>
                <button
                  onClick={() => setActiveTab('chat')}
                  className="px-3 py-2 bg-white hover:bg-slate-100 text-teal-950 border border-teal-300 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-teal-700" />
                  <span>New Chat Check-in</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* If Multiple Sessions Exist: Show Side-by-Side Comparison */}
        {hasMultipleSessions && latestSession && previousSession ? (
          <div className="space-y-6">
            
            {/* Trajectory Status Delta Banner */}
            <div className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              scoreDelta <= 0
                ? 'bg-emerald-50/80 border-emerald-200 text-emerald-950'
                : 'bg-rose-50/80 border-rose-200 text-rose-950'
            }`}>
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold flex-shrink-0 ${
                  scoreDelta <= 0 ? 'bg-emerald-200 text-emerald-900' : 'bg-rose-200 text-rose-900'
                }`}>
                  {scoreDelta <= 0 ? <ArrowDownRight className="w-5 h-5 text-emerald-800" /> : <ArrowUpRight className="w-5 h-5 text-rose-800" />}
                </div>
                <div>
                  <div className="text-xs font-extrabold flex items-center gap-2">
                    <span>
                      {scoreDelta <= 0 ? 'RECOVERING & STABILIZING CONDITION' : 'ESCALATING DISTRESS TRAJECTORY'}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-black ${
                      scoreDelta <= 0 ? 'bg-emerald-200 text-emerald-900' : 'bg-rose-200 text-rose-900'
                    }`}>
                      {scoreDelta <= 0 ? `⬇ ${Math.abs(scoreDelta).toFixed(1)} PTS IMPROVEMENT` : `⬆ +${scoreDelta.toFixed(1)} PTS ELEVATION`}
                    </span>
                  </div>
                  <p className="text-xs opacity-80 mt-0.5">
                    {scoreDelta <= 0
                      ? 'Your composite stress vulnerability has dropped compared to your baseline. Acoustic speech tension and reported threats show positive stabilization.'
                      : 'Your condition score is trending upward. Emergency safeguards and immediate counsellor priority support have been triggered.'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 sm:self-center">
                <span className="text-xs font-mono font-bold bg-white/80 px-2.5 py-1 rounded-lg border border-slate-200">
                  {previousSession.score.toFixed(1)} ➔ {latestSession.score.toFixed(1)}
                </span>
              </div>
            </div>

            {/* Side-by-Side Before vs Now Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              {/* Card 1: BEFORE (Previous Visit) */}
              <div className="p-5 rounded-3xl bg-slate-50 border border-slate-200 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <div>
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                      Past Visit • Baseline Check-in
                    </span>
                    <strong className="text-sm text-slate-900 font-bold block">
                      {previousSession.displayDate}
                    </strong>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-slate-200 text-slate-800 text-[10px] font-bold uppercase">
                    via {previousSession.source}
                  </span>
                </div>

                <div className="flex items-baseline justify-between">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-semibold block">Past Condition Score</span>
                    <div className="flex items-baseline gap-1.5">
                      <strong className="text-3xl font-mono font-black text-slate-900">{previousSession.score.toFixed(1)}</strong>
                      <span className="text-slate-400 text-xs">/ 100</span>
                    </div>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-black uppercase ${
                    previousSession.riskLevel === 'CRITICAL' ? 'bg-rose-100 text-rose-800' :
                    previousSession.riskLevel === 'HIGH' ? 'bg-amber-100 text-amber-800' :
                    'bg-emerald-100 text-emerald-800'
                  }`}>
                    {previousSession.riskLevel} RISK
                  </span>
                </div>

                {/* Acoustic & Speech Markers */}
                <div className="grid grid-cols-2 gap-2 text-xs bg-white p-3 rounded-2xl border border-slate-200/80">
                  <div>
                    <span className="text-[10px] text-slate-400 block">Voice Pitch</span>
                    <strong className="font-mono text-slate-800">{previousSession.voiceFeatures?.pitchHz || 238} Hz</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Speech Rate</span>
                    <strong className="font-mono text-slate-800">{previousSession.voiceFeatures?.speechRateWpm || 72} WPM</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Hesitation Pause</span>
                    <strong className="font-mono text-slate-800">{previousSession.voiceFeatures?.pauseRatio || 38}%</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Vocal Tremor</span>
                    <strong className="font-mono text-slate-800">{previousSession.voiceFeatures?.jitterPercent || 3.2}%</strong>
                  </div>
                </div>

                {/* Sub-Dimension Breakdown */}
                <div className="space-y-1.5 text-[11px]">
                  <div className="flex justify-between text-slate-600">
                    <span>Physical Threats / Safety</span>
                    <strong className="font-mono text-rose-900">{previousSession.breakdown.safetyThreat}%</strong>
                  </div>
                  <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                    <div className="h-full bg-rose-500 rounded-full" style={{ width: `${previousSession.breakdown.safetyThreat}%` }} />
                  </div>
                  <div className="flex justify-between text-slate-600 pt-1">
                    <span>Psychological Distress</span>
                    <strong className="font-mono text-amber-900">{previousSession.breakdown.psychologicalDistress}%</strong>
                  </div>
                  <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                    <div className="h-full bg-amber-500 rounded-full" style={{ width: `${previousSession.breakdown.psychologicalDistress}%` }} />
                  </div>
                </div>
              </div>

              {/* Card 2: NOW (Latest Visit) */}
              <div className="p-5 rounded-3xl bg-teal-50/50 border-2 border-teal-500/40 space-y-4 relative overflow-hidden shadow-xs">
                <div className="flex items-center justify-between border-b border-teal-200/70 pb-3">
                  <div>
                    <span className="text-[10px] font-bold text-teal-800 uppercase tracking-wider block">
                      Current Visit • Latest Check-in
                    </span>
                    <strong className="text-sm text-teal-950 font-bold block">
                      {latestSession.displayDate}
                    </strong>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-teal-700 text-white text-[10px] font-bold uppercase shadow-2xs">
                    via {latestSession.source}
                  </span>
                </div>

                <div className="flex items-baseline justify-between">
                  <div>
                    <span className="text-[10px] text-teal-700 uppercase font-semibold block">Current Condition Score</span>
                    <div className="flex items-baseline gap-1.5">
                      <strong className="text-3xl font-mono font-black text-slate-900">{latestSession.score.toFixed(1)}</strong>
                      <span className="text-slate-400 text-xs">/ 100</span>
                    </div>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-black uppercase ${
                    latestSession.riskLevel === 'CRITICAL' ? 'bg-rose-100 text-rose-800 border border-rose-300' :
                    latestSession.riskLevel === 'HIGH' ? 'bg-amber-100 text-amber-800 border border-amber-300' :
                    'bg-emerald-100 text-emerald-800 border border-emerald-300'
                  }`}>
                    {latestSession.riskLevel} RISK
                  </span>
                </div>

                {/* Acoustic & Speech Markers */}
                <div className="grid grid-cols-2 gap-2 text-xs bg-white p-3 rounded-2xl border border-teal-200">
                  <div>
                    <span className="text-[10px] text-slate-400 block">Voice Pitch</span>
                    <strong className="font-mono text-teal-950">{latestSession.voiceFeatures?.pitchHz || (previousSession.voiceFeatures?.pitchHz ? previousSession.voiceFeatures.pitchHz - 25 : 210)} Hz</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Speech Rate</span>
                    <strong className="font-mono text-teal-950">{latestSession.voiceFeatures?.speechRateWpm || 115} WPM</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Hesitation Pause</span>
                    <strong className="font-mono text-teal-950">{latestSession.voiceFeatures?.pauseRatio || 20}%</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Status</span>
                    <strong className="text-emerald-700 font-bold">✓ Verified</strong>
                  </div>
                </div>

                {/* Sub-Dimension Breakdown */}
                <div className="space-y-1.5 text-[11px]">
                  <div className="flex justify-between text-slate-600">
                    <span>Physical Threats / Safety</span>
                    <strong className="font-mono text-teal-900">{latestSession.breakdown.safetyThreat}%</strong>
                  </div>
                  <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                    <div className="h-full bg-teal-600 rounded-full" style={{ width: `${latestSession.breakdown.safetyThreat}%` }} />
                  </div>
                  <div className="flex justify-between text-slate-600 pt-1">
                    <span>Psychological Distress</span>
                    <strong className="font-mono text-teal-900">{latestSession.breakdown.psychologicalDistress}%</strong>
                  </div>
                  <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                    <div className="h-full bg-teal-600 rounded-full" style={{ width: `${latestSession.breakdown.psychologicalDistress}%` }} />
                  </div>
                </div>
              </div>

            </div>

            {/* Metric Shift Comparison Bar */}
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
              <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
                Category-by-Category Shift Summary (Previous ➔ Current)
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 bg-white rounded-xl border border-slate-200">
                  <span className="text-slate-500 text-[10px] block">Overall SVI Score</span>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <strong className="font-mono text-sm">{previousSession.score.toFixed(1)} ➔ {latestSession.score.toFixed(1)}</strong>
                  </div>
                  <span className={`text-[10px] font-bold mt-1 block ${scoreDelta <= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                    {scoreDelta <= 0 ? `⬇ -${Math.abs(scoreDelta).toFixed(1)} Pts` : `⬆ +${scoreDelta.toFixed(1)} Pts`}
                  </span>
                </div>

                <div className="p-3 bg-white rounded-xl border border-slate-200">
                  <span className="text-slate-500 text-[10px] block">Safety Threat Index</span>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <strong className="font-mono text-sm">{previousSession.breakdown.safetyThreat}% ➔ {latestSession.breakdown.safetyThreat}%</strong>
                  </div>
                  <span className="text-[10px] font-bold text-emerald-700 mt-1 block">
                    {latestSession.breakdown.safetyThreat - previousSession.breakdown.safetyThreat <= 0
                      ? `⬇ -${Math.abs(latestSession.breakdown.safetyThreat - previousSession.breakdown.safetyThreat)}% Safer`
                      : `⬆ +${latestSession.breakdown.safetyThreat - previousSession.breakdown.safetyThreat}% Increased`}
                  </span>
                </div>

                <div className="p-3 bg-white rounded-xl border border-slate-200">
                  <span className="text-slate-500 text-[10px] block">Psychological Distress</span>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <strong className="font-mono text-sm">{previousSession.breakdown.psychologicalDistress}% ➔ {latestSession.breakdown.psychologicalDistress}%</strong>
                  </div>
                  <span className="text-[10px] font-bold text-emerald-700 mt-1 block">
                    {latestSession.breakdown.psychologicalDistress - previousSession.breakdown.psychologicalDistress <= 0
                      ? `⬇ -${Math.abs(latestSession.breakdown.psychologicalDistress - previousSession.breakdown.psychologicalDistress)}% Relief`
                      : `⬆ +${latestSession.breakdown.psychologicalDistress - previousSession.breakdown.psychologicalDistress}% Distress`}
                  </span>
                </div>

                <div className="p-3 bg-white rounded-xl border border-slate-200">
                  <span className="text-slate-500 text-[10px] block">Speech Fluency Rate</span>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <strong className="font-mono text-sm">{previousSession.voiceFeatures?.speechRateWpm || 72} ➔ {latestSession.voiceFeatures?.speechRateWpm || 115} WPM</strong>
                  </div>
                  <span className="text-[10px] font-bold text-emerald-700 mt-1 block">
                    Higher Fluency
                  </span>
                </div>
              </div>
            </div>

          </div>
        ) : (
          /* When only 1 session is recorded */
          <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-3">
            <div className="max-w-md mx-auto space-y-1">
              <strong className="text-sm font-bold text-slate-900 block">
                {currentPatient?.hasCalculatedScore ? 'Baseline Assessment Recorded' : 'Awaiting Initial Assessment'}
              </strong>
              <p className="text-xs text-slate-500 leading-relaxed">
                You have an initial baseline assessment on file ({currentPatient?.latestConditionScore ? `${currentPatient.latestConditionScore.toFixed(1)} / 100 SVI` : 'Pending'}). Complete a follow-up Voice or Chat check-in to generate your live side-by-side Before vs Now comparison!
              </p>
            </div>
            <div className="flex items-center justify-center gap-3 pt-1">
              {setActiveTab && (
                <>
                  <button
                    onClick={() => setActiveTab('voice')}
                    className="px-4 py-2.5 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <Mic className="w-3.5 h-3.5" />
                    <span>Start Voice Check-in</span>
                  </button>
                  <button
                    onClick={() => setActiveTab('chat')}
                    className="px-4 py-2.5 bg-white hover:bg-slate-100 text-teal-900 border border-teal-300 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-teal-700" />
                    <span>Start Chat Check-in</span>
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {/* Complete Assessment History Timeline Log */}
        {currentPatient?.assessmentHistory && currentPatient.assessmentHistory.length > 0 && (
          <div className="space-y-3 pt-2">
            <span className="text-xs font-bold text-slate-800 flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 text-teal-700" />
              <span>Complete Assessment History Log ({currentPatient.assessmentHistory.length} Sessions Recorded)</span>
            </span>

            <div className="space-y-2">
              {currentPatient.assessmentHistory.map((item, index) => (
                <div
                  key={item.id}
                  className="p-3.5 rounded-2xl bg-white border border-slate-200 hover:border-teal-300 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-xs font-mono flex-shrink-0 ${
                      index === 0 ? 'bg-teal-700 text-white' : 'bg-slate-100 text-slate-600'
                    }`}>
                      #{currentPatient.assessmentHistory!.length - index}
                    </div>
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <strong className="text-xs text-slate-900 font-bold">{item.displayDate}</strong>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-50 text-teal-800 border border-teal-200 uppercase">
                          {item.source}
                        </span>
                        {index === 0 && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                            LATEST
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500">
                        {item.notes || 'Condition check-in session.'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 sm:self-center">
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 block uppercase">SVI Score</span>
                      <strong className="text-sm font-black font-mono text-slate-900">{item.score.toFixed(1)}</strong>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                      item.riskLevel === 'CRITICAL' ? 'bg-rose-100 text-rose-800' :
                      item.riskLevel === 'HIGH' ? 'bg-amber-100 text-amber-800' :
                      'bg-emerald-100 text-emerald-800'
                    }`}>
                      {item.riskLevel}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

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
        <span>Your condition score is continuously analyzed using validated psychological and safety metrics to safeguard your well-being and coordinate immediate intervention when high risk is detected.</span>
      </div>

    </div>
  );
};
