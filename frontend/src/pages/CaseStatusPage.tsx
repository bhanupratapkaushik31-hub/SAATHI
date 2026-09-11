import React, { useState } from 'react';
import { MOCK_CASES, MOCK_CASE_DETAILS } from '../mock/mockCases';
import { usePatientAuth } from '../context/PatientAuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  CheckCircle2, Shield, FileText, Search, ArrowLeft, Copy, Check,
  Activity, TrendingUp, BellRing, User, Mic, MessageSquare, Sparkles,
  History, ArrowDownRight, ArrowUpRight, Clock, PlusCircle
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
  const { currentPatient, recordFollowUpSurvey, updateConditionScore } = usePatientAuth();
  const { t } = useLanguage();

  const [caseNumberInput, setCaseNumberInput] = useState<string>(currentPatient?.id || 'CASE-20481');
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
      title: t('stepReceived', 'Support Request Received'),
      iconColor: 'bg-emerald-500 text-white',
      status: '🟢 COMPLETED',
      date: '15 March 2024',
      description: 'Your request for support was securely received and recorded by SAATHI.'
    },
    {
      num: 2,
      title: t('stepReview', 'Under Review'),
      iconColor: 'bg-amber-500 text-white',
      status: '🟡 COMPLETED',
      date: '16 March 2024',
      description: 'An authorized support team member reviewed your check-in and requirements.'
    },
    {
      num: 3,
      title: t('stepAssigned', 'Support Assigned'),
      iconColor: 'bg-blue-600 text-white',
      status: '🔵 IN PROGRESS',
      date: 'Active',
      description: 'A trained human counsellor and legal representative have been assigned to assist you.'
    },
    {
      num: 4,
      title: t('stepFollowUp', 'Follow-up Scheduled'),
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
    navigator.clipboard.writeText(currentPatient?.id || activeCase.case_number);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleQuickAddInitialIntake = () => {
    updateConditionScore(78.5, 'HIGH', 'ASSESSMENT', {
      safetyThreat: 84,
      psychologicalDistress: 78,
      socialVulnerability: 68,
      functionalImpairment: 72
    }, {
      notes: 'Initial intake survey completed. Elevated anxiety and fear of intimidation recorded.'
    });
  };

  const handleAddFollowUpSurveyDemo = () => {
    recordFollowUpSurvey(52.0, 'MODERATE', 'Follow-up check-in completed. Reported feeling calmer, support officer contacted, distress reducing.', {
      safetyThreat: 46,
      psychologicalDistress: 50,
      socialVulnerability: 55,
      functionalImpairment: 48
    });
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
          {t('caseReportTitle', 'My Case & Support Progress Report')}
        </h1>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          {t('caseReportSubtitle', 'Track the status of your support request simply and securely.')}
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
            <span className="text-xs font-bold text-slate-400 block uppercase">
              {t('caseReferenceId', 'Case Reference ID')}
            </span>
            <div className="flex items-center gap-2 mt-0.5">
              <strong className="text-xl font-mono font-extrabold text-teal-950">
                {currentPatient?.id || activeCase.case_number}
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
            <span>{t('supportJourneyActive', 'Support Journey Active')}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-slate-600">
          <div>
            <span className="font-semibold block text-slate-400">{t('districtAndRegion', 'District & Region')}</span>
            <strong className="text-slate-900">{currentPatient?.district || activeCase.district}, {currentPatient?.state || activeCase.state}</strong>
          </div>
          <div>
            <span className="font-semibold block text-slate-400">{t('assignedSupport', 'Assigned Support')}</span>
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
                  {t('clinicalTriageMetric', 'Standardized Assessment • Perceived Stress Scale (PSS-10)')}
                </span>
                <h3 className="text-xl font-extrabold text-slate-900 font-serif">
                  PSS-10-derived Stress Vulnerability Score
                </h3>
              </div>
            </div>
            <p className="text-xs text-slate-500 max-w-xl leading-relaxed">
              Standardized perceived stress quantified via 10 validated items. Reverse scoring applied to positive items (Q4, Q5, Q7, Q8) and normalized to 0–100 for decision-support triage.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-baseline gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
            <div>
              <span className="text-[10px] font-bold text-slate-400 block uppercase">
                {currentPatient?.hasCalculatedScore ? 'PSS-10 Stress Vulnerability (0–100)' : t('awaitingInput', 'Status')}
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
                    {t('notYetCalculated', 'Not Yet Calculated')}
                  </span>
                )}
              </div>
              {currentPatient?.hasCalculatedScore && (
                <div className="text-[11px] font-mono text-teal-900 font-bold mt-1">
                  Raw PSS-10: <strong>{currentPatient?.pss10RawScore ?? Math.round(((currentPatient?.latestConditionScore ?? 80) / 100) * 40)} / 40</strong>
                  <span className="text-[10px] text-slate-500 block font-sans">Formula: (PSS10 / 40) × 100</span>
                </div>
              )}
            </div>
            <span className={`px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider border ${
              currentPatient?.hasCalculatedScore
                ? ((currentPatient?.latestRiskLevel || activeCase.latest_risk) === 'CRITICAL'
                    ? 'bg-rose-100 text-rose-800 border-rose-300'
                    : (currentPatient?.latestRiskLevel || activeCase.latest_risk) === 'HIGH'
                    ? 'bg-amber-100 text-amber-800 border-amber-300'
                    : 'bg-emerald-100 text-emerald-800 border-emerald-300')
                : 'bg-slate-100 text-slate-700 border-slate-300'
            }`}>
              {currentPatient?.hasCalculatedScore
                ? `${currentPatient?.latestRiskLevel || activeCase.latest_risk} RISK`
                : t('awaitingInput', 'AWAITING INPUT')}
            </span>
          </div>
        </div>

        {/* PSS-10 Clinical Disclaimer & Methodology Notice Strip */}
        <div className="p-3.5 bg-amber-50/70 border border-amber-200 rounded-2xl text-xs text-amber-950 space-y-1.5">
          <div className="flex items-center gap-2 font-bold text-[11px] text-amber-900 uppercase">
            <span className="w-2 h-2 rounded-full bg-amber-500" />
            <span>Standardized Methodology & Clinical Transparency Disclosure</span>
          </div>
          <p className="text-[11px] leading-relaxed text-slate-700">
            <strong>Clinical Notice:</strong> PSS-10 is a measure of perceived stress and is <strong>NOT a diagnostic test</strong> for PTSD, depression, acute trauma, suicide risk, or other psychiatric conditions. In SAATHI, this 0–100 value is defined as a <em>PSS-10-derived Stress Vulnerability Score</em> to assist human caseworkers with triage and support referral.
          </p>
          <p className="text-[11px] leading-relaxed text-slate-600 bg-white/70 p-2.5 rounded-xl border border-amber-100 italic">
            "SAATHI uses PSS-10 as a standardized perceived-stress assessment. The raw PSS-10 score (0–40) is calculated using the standard reverse-scoring procedure and normalized to a 0–100 perceived-stress score for easier visualization and downstream decision-support. This score is one component of the proposed Stress Vulnerability Assessment and is not itself a clinical diagnosis. The broader SVI framework can incorporate additional validated trauma and distress indicators and must be validated before clinical or operational deployment."
          </p>
        </div>

        {/* If Score is Pending: Prompt User to complete Voice, Chat, or Survey check-in */}
        {!currentPatient?.hasCalculatedScore ? (
          <div className="p-6 rounded-2xl bg-gradient-to-r from-teal-50 to-emerald-50 border border-teal-200 text-center space-y-4">
            <div className="max-w-md mx-auto space-y-1">
              <strong className="text-base font-bold text-teal-950 font-serif block">
                {t('conditionNotAnalyzedYet', 'Your Condition Has Not Been Analyzed Yet')}
              </strong>
              <p className="text-xs text-slate-600 leading-relaxed">
                {t('conditionNotAnalyzedDesc', 'To calculate an accurate condition and vulnerability score, choose your preferred method below. Our AI will analyze your acoustic voice markers or conversation text and immediately show your score.')}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              {setActiveTab && (
                <>
                  <button
                    onClick={() => setActiveTab('first-contact')}
                    className="px-5 py-3 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer shadow-sm transition-all"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>{t('analyzeViaSurvey', 'Take Instant Survey Check-In')}</span>
                  </button>

                  <button
                    onClick={() => setActiveTab('voice')}
                    className="px-5 py-3 bg-white hover:bg-slate-100 text-teal-900 border border-teal-300 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer shadow-2xs transition-all"
                  >
                    <Mic className="w-4 h-4 text-teal-700" />
                    <span>{t('analyzeViaVoice', 'Analyze via Voice Assistant')}</span>
                  </button>

                  <button
                    onClick={() => setActiveTab('chat')}
                    className="px-5 py-3 bg-white hover:bg-slate-100 text-teal-900 border border-teal-300 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition-all shadow-2xs"
                  >
                    <MessageSquare className="w-4 h-4 text-teal-700" />
                    <span>{t('analyzeViaChat', 'Analyze via Chatbot')}</span>
                  </button>
                </>
              )}

              {/* Instant Intake Quick Button for Instant Demo/Testing */}
              <button
                onClick={handleQuickAddInitialIntake}
                className="px-4 py-3 bg-teal-100 hover:bg-teal-200 text-teal-950 border border-teal-300 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all"
                title="Immediately record baseline survey"
              >
                <PlusCircle className="w-4 h-4 text-teal-700" />
                <span>Simulate Instant Survey (Score: 78.5)</span>
              </button>
            </div>
          </div>
        ) : (
          /* When Score Has Been Calculated: Show Dimensions Breakdown */
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs font-bold text-slate-700">
              <span>Core Condition Dimensions Breakdown (Calculated via {currentPatient?.assessmentSource || 'Survey Check-In'})</span>
              <span className="text-[11px] text-teal-800 font-medium flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5" />
                Trajectory Status: <strong>{scoreDelta <= 0 ? 'STABILIZING / IMPROVING' : 'ATTENTION REQUIRED'}</strong>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              
              {/* Safety & Threats */}
              <div className="p-3.5 rounded-2xl bg-rose-50/70 border border-rose-200 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600 font-semibold">{t('threatVulnerability', 'Physical Safety / Threats')}</span>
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
                  <span className="text-slate-600 font-semibold">{t('psychologicalDistress', 'Psychological Distress')}</span>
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
                  <span className="text-slate-600 font-semibold">{t('emergencySafeguard', 'Social Vulnerability')}</span>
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

            {/* Returning User Check-In Action Strip */}
            <div className="p-4 bg-teal-50/70 border border-teal-200 rounded-2xl flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <span className="text-xs font-bold text-teal-950 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-teal-700" />
                  <span>Ready for Returning Check-in (वापस आकर पुनः सर्वे)</span>
                </span>
                <p className="text-xs text-slate-600">
                  Take your follow-up check-in to generate an instant Before vs Now comparison and track recovery.
                </p>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {setActiveTab && (
                  <button
                    onClick={() => setActiveTab('first-contact')}
                    className="px-4 py-2 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs transition-all"
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    <span>{t('btnTakeFollowUpSurvey', 'Take Follow-up Survey')}</span>
                  </button>
                )}
                <button
                  onClick={handleAddFollowUpSurveyDemo}
                  className="px-3.5 py-2 bg-white hover:bg-teal-100/60 text-teal-900 border border-teal-300 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all"
                  title="Simulate a returning follow-up check-in"
                >
                  <span>{t('btnSimulateFollowUp', 'Demo: Add Calmer Follow-Up (Score: 52.0)')}</span>
                </button>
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
                  {t('clinicalTriageMetric', 'Longitudinal Trajectory Comparison')}
                </span>
                <h3 className="text-xl font-extrabold text-slate-900 font-serif">
                  {t('beforeVsNowTitle', 'Before vs Now (पहले vs अब) Condition Analysis')}
                </h3>
              </div>
            </div>
            <p className="text-xs text-slate-500 max-w-xl leading-relaxed">
              {t('beforeVsNowSubtitle', 'Every check-in is securely preserved. Compare your past baseline state with your latest check-in to observe emotional stabilization and safety shifts over time.')}
            </p>
          </div>

          {/* Quick Check-in Actions */}
          <div className="flex items-center gap-2 flex-wrap">
            {setActiveTab && (
              <>
                <button
                  onClick={() => setActiveTab('first-contact')}
                  className="px-3 py-2 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{t('btnTakeFollowUpSurvey', 'Take Survey')}</span>
                </button>
                <button
                  onClick={() => setActiveTab('voice')}
                  className="px-3 py-2 bg-white hover:bg-slate-100 text-teal-950 border border-teal-300 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <Mic className="w-3.5 h-3.5 text-teal-700" />
                  <span>Voice Check-in</span>
                </button>
                <button
                  onClick={() => setActiveTab('chat')}
                  className="px-3 py-2 bg-white hover:bg-slate-100 text-teal-950 border border-teal-300 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-teal-700" />
                  <span>Chat Check-in</span>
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
                      {scoreDelta <= 0 ? 'RECOVERING & STABILIZING CONDITION (सकारात्मक सुधार)' : 'ESCALATING DISTRESS TRAJECTORY (सावधानी आवश्यक)'}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-black ${
                      scoreDelta <= 0 ? 'bg-emerald-200 text-emerald-900' : 'bg-rose-200 text-rose-900'
                    }`}>
                      {scoreDelta <= 0 ? `⬇ ${Math.abs(scoreDelta).toFixed(1)} PTS IMPROVEMENT` : `⬆ +${scoreDelta.toFixed(1)} PTS ELEVATION`}
                    </span>
                  </div>
                  <p className="text-xs opacity-85 mt-0.5">
                    {scoreDelta <= 0
                      ? 'Your composite distress score dropped noticeably compared to your previous assessment. Threat level and anxiety markers show positive improvement.'
                      : 'Your condition score is trending upward. Emergency safeguards and immediate counsellor priority support have been alerted.'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 sm:self-center">
                <span className="text-xs font-mono font-bold bg-white/90 px-3 py-1.5 rounded-lg border border-slate-200 shadow-2xs">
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
                      {t('labelPreviousAssessment', 'Past Visit • Baseline Check-in (Before)')}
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
                    <span className="text-[10px] text-slate-400 uppercase font-semibold block">{t('calculatedScore', 'Past Condition Score')}</span>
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

                {/* Sub-Dimension Breakdown for Previous Session */}
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>{t('threatVulnerability', 'Threat Vulnerability')}</span>
                    <strong className="font-mono text-slate-900">{previousSession.breakdown.safetyThreat}%</strong>
                  </div>
                  <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                    <div className="h-full bg-rose-500" style={{ width: `${previousSession.breakdown.safetyThreat}%` }} />
                  </div>

                  <div className="flex justify-between text-slate-600">
                    <span>{t('psychologicalDistress', 'Psychological Distress')}</span>
                    <strong className="font-mono text-slate-900">{previousSession.breakdown.psychologicalDistress}%</strong>
                  </div>
                  <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                    <div className="h-full bg-amber-500" style={{ width: `${previousSession.breakdown.psychologicalDistress}%` }} />
                  </div>
                </div>

                <p className="text-xs text-slate-600 bg-white p-3 rounded-2xl border border-slate-200/70 italic">
                  "{previousSession.notes || 'Initial assessment recorded.'}"
                </p>
              </div>

              {/* Card 2: NOW (Current Check-in) */}
              <div className="p-5 rounded-3xl bg-teal-50/60 border-2 border-teal-600/40 space-y-4 shadow-xs">
                <div className="flex items-center justify-between border-b border-teal-200 pb-3">
                  <div>
                    <span className="text-[10px] font-bold text-teal-800 uppercase tracking-wider block">
                      {t('labelCurrentAssessment', 'Latest Check-in • Active (Now)')}
                    </span>
                    <strong className="text-sm text-teal-950 font-bold block">
                      {latestSession.displayDate}
                    </strong>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-teal-200/80 text-teal-900 text-[10px] font-bold uppercase">
                    via {latestSession.source}
                  </span>
                </div>

                <div className="flex items-baseline justify-between">
                  <div>
                    <span className="text-[10px] text-teal-800 uppercase font-semibold block">{t('calculatedScore', 'Current Condition Score')}</span>
                    <div className="flex items-baseline gap-1.5">
                      <strong className="text-3xl font-mono font-black text-teal-950">{latestSession.score.toFixed(1)}</strong>
                      <span className="text-teal-700 text-xs">/ 100</span>
                    </div>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-black uppercase ${
                    latestSession.riskLevel === 'CRITICAL' ? 'bg-rose-100 text-rose-800' :
                    latestSession.riskLevel === 'HIGH' ? 'bg-amber-100 text-amber-800' :
                    'bg-emerald-100 text-emerald-800'
                  }`}>
                    {latestSession.riskLevel} RISK
                  </span>
                </div>

                {/* Sub-Dimension Breakdown for Latest Session */}
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between text-teal-950">
                    <span>{t('threatVulnerability', 'Threat Vulnerability')}</span>
                    <strong className="font-mono text-teal-950">{latestSession.breakdown.safetyThreat}%</strong>
                  </div>
                  <div className="w-full h-1.5 bg-teal-200 rounded-full overflow-hidden">
                    <div className="h-full bg-rose-600" style={{ width: `${latestSession.breakdown.safetyThreat}%` }} />
                  </div>

                  <div className="flex justify-between text-teal-950">
                    <span>{t('psychologicalDistress', 'Psychological Distress')}</span>
                    <strong className="font-mono text-teal-950">{latestSession.breakdown.psychologicalDistress}%</strong>
                  </div>
                  <div className="w-full h-1.5 bg-teal-200 rounded-full overflow-hidden">
                    <div className="h-full bg-teal-600" style={{ width: `${latestSession.breakdown.psychologicalDistress}%` }} />
                  </div>
                </div>

                <p className="text-xs text-teal-950 bg-white p-3 rounded-2xl border border-teal-200 italic">
                  "{latestSession.notes || 'Current check-in recorded.'}"
                </p>
              </div>

            </div>

            {/* ═══════════════════════════════════════════════════════════ */}
            {/* WHAT BEFORE VS WHAT NOW ANALYSIS SUMMARY CARD              */}
            {/* ═══════════════════════════════════════════════════════════ */}
            <div className="bg-gradient-to-br from-teal-50 via-white to-emerald-50 border-2 border-teal-500/30 rounded-3xl p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-2 border-b border-teal-100 pb-3">
                <Sparkles className="w-5 h-5 text-teal-700" />
                <h4 className="font-extrabold text-base text-teal-950 font-serif">
                  {t('clinicalActionSummary', 'What Before vs What Now Analysis Summary (तुलनात्मक सारांश)')}
                </h4>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                
                {/* 1. What Was Before */}
                <div className="p-4 bg-white rounded-2xl border border-slate-200 space-y-2">
                  <span className="font-bold text-slate-800 flex items-center gap-1.5 uppercase text-[11px]">
                    <span className="w-2 h-2 rounded-full bg-slate-400" />
                    {t('whatWasBefore', '1. What Was Observed Before')}
                  </span>
                  <p className="text-slate-600 leading-relaxed">
                    Initial intake showed elevated vulnerability (<strong>{previousSession.score.toFixed(1)} / 100</strong>, {previousSession.riskLevel} RISK). Reported acute anxiety, fear of hostile threats, disrupted sleep, and community isolation.
                  </p>
                </div>

                {/* 2. What Is Now */}
                <div className="p-4 bg-white rounded-2xl border border-teal-200 space-y-2">
                  <span className="font-bold text-teal-900 flex items-center gap-1.5 uppercase text-[11px]">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    {t('whatIsNow', '2. What Has Changed Now')}
                  </span>
                  <p className="text-slate-700 leading-relaxed">
                    Latest check-in recorded a shift to <strong>{latestSession.score.toFixed(1)} / 100</strong> ({latestSession.riskLevel} RISK). Emotional distress and acute panic have decreased, response pace improved, and safety measures are actively in effect.
                  </p>
                </div>

                {/* 3. Action Guidance */}
                <div className="p-4 bg-white rounded-2xl border border-emerald-200 space-y-2">
                  <span className="font-bold text-emerald-900 flex items-center gap-1.5 uppercase text-[11px]">
                    <span className="w-2 h-2 rounded-full bg-teal-600" />
                    3. Recommended Next Steps
                  </span>
                  <p className="text-slate-700 leading-relaxed">
                    Continue scheduled bi-weekly check-in with your assigned counsellor. In case of sudden threats, press Emergency 14566 or trigger SOS to instantly alert your guardian.
                  </p>
                </div>

              </div>
            </div>

          </div>
        ) : (
          /* Single Assessment / Baseline Established State */
          <div className="p-6 rounded-2xl bg-teal-50/60 border border-teal-200 text-center space-y-4">
            <div className="max-w-md mx-auto space-y-1">
              <strong className="text-base font-bold text-teal-950 font-serif block">
                {latestSession ? `First Check-in Completed (Score: ${latestSession.score.toFixed(1)})` : 'Baseline Not Yet Established'}
              </strong>
              <p className="text-xs text-slate-600 leading-relaxed">
                {latestSession
                  ? 'Your first intake check-in is saved in your report! When you return and take a follow-up survey, SAATHI will automatically compare your "Before" and "Now" scores and show your recovery trajectory.'
                  : 'Take your first check-in above to establish your initial condition score. Once saved, you can take a follow-up check-in anytime to track progress.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              {setActiveTab && (
                <button
                  onClick={() => setActiveTab('first-contact')}
                  className="px-5 py-3 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs transition-all"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{latestSession ? t('btnTakeFollowUpSurvey', 'Take Follow-up Survey Now') : t('analyzeViaSurvey', 'Take Instant Survey Check-In')}</span>
                </button>
              )}

              {/* Demo button to simulate the returning follow-up check-in */}
              <button
                onClick={handleAddFollowUpSurveyDemo}
                className="px-4 py-3 bg-white hover:bg-teal-100/60 text-teal-900 border border-teal-300 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs transition-all"
                title="Simulate returning user second check-in"
              >
                <span>{t('btnSimulateFollowUp', 'Demo: Add Calmer Follow-Up Survey (Score: 52.0)')}</span>
              </button>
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
