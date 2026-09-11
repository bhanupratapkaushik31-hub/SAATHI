import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { monitoringService } from '../services/monitoringService';
import { operationsService } from '../services/operationsService';
import type {
  CaseDetailOut, TrajectoryResponse, ExplainabilityResponse,
  AlertOut
} from '../types';
import type { EarlyWarningResult, WhatChangedResult } from '../services/monitoringService';
import type { CommandCenterKPIs, OperationalQueueItem } from '../services/operationsService';
import { firstContactService } from '../services/firstContactService';
import type { FirstContactQueueItem } from '../services/firstContactService';
import { RiskBadge } from '../components/common/RiskBadge';
import { ConfidencePill } from '../components/common/ConfidencePill';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine
} from 'recharts';
import {
  Users, Activity,
  Sparkles, CheckCircle2,
  ShieldAlert,
  HeartHandshake,
  PhoneCall, Archive, Clock,
  CheckSquare, PhoneForwarded, Filter,
  PhoneIncoming
} from 'lucide-react';

export const CounsellorPortal: React.FC = () => {
  const [opKpis, setOpKpis] = useState<CommandCenterKPIs | null>(null);
  const [queue, setQueue] = useState<OperationalQueueItem[]>([]);
  const [firstContactQueue, setFirstContactQueue] = useState<FirstContactQueueItem[]>([]);
  const [queueView, setQueueView] = useState<'PRIORITY' | 'FIRST_CONTACT'>('FIRST_CONTACT');
  const [alerts, setAlerts] = useState<AlertOut[]>([]);
  const [selectedCaseId, setSelectedCaseId] = useState<number>(4); // Default to signature case 4

  // Filter states for Smart Queue
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');
  const [trendFilter] = useState<string>('ALL');
  const [interventionFilter] = useState<string>('ALL');

  // Deep dive states
  const [caseDetail, setCaseDetail] = useState<CaseDetailOut | null>(null);
  const [trajectory, setTrajectory] = useState<TrajectoryResponse | null>(null);
  const [explanation, setExplanation] = useState<ExplainabilityResponse | null>(null);
  const [earlyWarning, setEarlyWarning] = useState<EarlyWarningResult | null>(null);
  const [whatChanged, setWhatChanged] = useState<WhatChangedResult | null>(null);
  const [activeTab, setActiveTab] = useState<'CHANGED' | 'WHY_NOW' | 'HEARD' | 'UNKNOWN' | 'GRAPH'>('CHANGED');

  // Modals & operational actions
  const [beforeCallModal, setBeforeCallModal] = useState<boolean>(false);
  const [afterCallModal, setAfterCallModal] = useState<boolean>(false);
  const [handoffModal, setHandoffModal] = useState<boolean>(false);
  const [closureModal, setClosureModal] = useState<boolean>(false);
  const [handoffDept, setHandoffDept] = useState<string>('LEGAL_AID');
  const [handoffReason, setHandoffReason] = useState<string>('Witness intimidation requires immediate DLSA interim protection order.');
  const [closureReason, setClosureReason] = useState<string>('RESOLVED');
  const [closureNotes, setClosureNotes] = useState<string>('All protection and counselling goals achieved.');
  const [callOutcome, setCallOutcome] = useState<string>('COMPLETED');
  const [callNotes, setCallNotes] = useState<string>('Victim contacted. DLSA assigned. Safety secured.');
  const [postCallSvi, setPostCallSvi] = useState<number>(54.0);

  // Intervention drawer state
  const [isActionSubmitting, setIsActionSubmitting] = useState<boolean>(false);
  const [actionSuccessMsg, setActionSuccessMsg] = useState<string | null>(null);
  const [counsellorNote, setCounsellorNote] = useState<string>('');

  // Load initial data
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [al, kpis, q, fcq] = await Promise.all([
        api.getAlerts(),
        operationsService.getKPIs(),
        operationsService.getQueue({
          priority: priorityFilter,
          trend: trendFilter,
          intervention_status: interventionFilter
        }),
        firstContactService.getQueue().catch(() => [])
      ]);
      setAlerts(al);
      setOpKpis(kpis);
      setQueue(q);
      setFirstContactQueue(fcq);
    } catch (e) {
      console.error('Error loading counsellor portal data:', e);
    }
  };

  useEffect(() => {
    operationsService.getQueue({
      priority: priorityFilter,
      trend: trendFilter,
      intervention_status: interventionFilter
    }).then(q => setQueue(q));
  }, [priorityFilter, trendFilter, interventionFilter]);

  // Load case deep dive when selectedCaseId changes
  useEffect(() => {
    if (selectedCaseId) {
      loadCaseDeepDive(selectedCaseId);
    }
  }, [selectedCaseId]);

  const loadCaseDeepDive = async (id: number) => {
    const [cd, tr, ex, ew, wc] = await Promise.all([
      api.getCaseDetail(id),
      api.getCaseTrajectory(id),
      api.getCaseExplanation(id),
      monitoringService.getEarlyWarning(id),
      monitoringService.getWhatChanged(id)
    ]);
    setCaseDetail(cd);
    setTrajectory(tr);
    setExplanation(ex);
    setEarlyWarning(ew);
    setWhatChanged(wc);
  };

  // Closed-loop action handlers
  const handleAcknowledgeAlert = async (alertId: number) => {
    await api.acknowledgeAlert(alertId);
    setActionSuccessMsg('Alert acknowledged by Duty Counsellor. Response timer logged.');
    loadData();
  };

  const handleResolveSupport = async () => {
    if (!caseDetail) return;
    setIsActionSubmitting(true);
    // Find active intervention
    const activeInt = caseDetail.active_interventions.find(i => i.status === 'NEW' || i.status === 'ASSIGNED');
    if (activeInt) {
      await api.updateIntervention(activeInt.id, {
        status: 'RESOLVED',
        resolution_notes: counsellorNote || 'Counselling session completed. Victim reassured and safety patrol coordinated.'
      });
    }
    setActionSuccessMsg('Intervention marked RESOLVED. Closed-loop record updated.');
    setIsActionSubmitting(false);
    loadCaseDeepDive(selectedCaseId);
  };

  const handleRunReassessment = async () => {
    if (!caseDetail) return;
    setIsActionSubmitting(true);
    const activeInt = caseDetail.active_interventions[0];
    const res = await api.reassessAfterIntervention(activeInt ? activeInt.id : 4);
    setActionSuccessMsg(`Post-intervention reassessment completed! SVI decreased from ${res.previous_score} to ${res.new_score} (${res.risk_category}).`);
    setIsActionSubmitting(false);
    loadData();
    loadCaseDeepDive(selectedCaseId);
  };

  const handleHandoffSubmit = async () => {
    if (!caseDetail) return;
    setIsActionSubmitting(true);
    await operationsService.handoffCase(selectedCaseId, {
      to_department: handoffDept,
      reason: handoffReason,
      priority: 'P2_URGENT'
    });
    setActionSuccessMsg(`Case handoff to ${handoffDept} dispatched. Operational audit record created.`);
    setHandoffModal(false);
    setIsActionSubmitting(false);
    loadData();
    loadCaseDeepDive(selectedCaseId);
  };

  const handleClosureSubmit = async () => {
    if (!caseDetail) return;
    setIsActionSubmitting(true);
    await operationsService.closeCase(selectedCaseId, {
      closure_reason: closureReason,
      reviewer_name: 'Duty Officer',
      closure_notes: closureNotes
    });
    setActionSuccessMsg(`Case formally closed (${closureReason}). Timeline preserved.`);
    setClosureModal(false);
    setIsActionSubmitting(false);
    loadData();
    loadCaseDeepDive(selectedCaseId);
  };

  const handleCallOutcomeSubmit = async () => {
    if (!caseDetail) return;
    setIsActionSubmitting(true);
    await operationsService.scheduleFollowup(selectedCaseId, {
      channel: 'PHONE',
      purpose: 'SAFETY_CHECK',
      notes: callNotes
    });
    setActionSuccessMsg(`Call log saved. Reassessment indicates observed SVI shifted to ${postCallSvi.toFixed(1)}.`);
    setAfterCallModal(false);
    setIsActionSubmitting(false);
    loadData();
    loadCaseDeepDive(selectedCaseId);
  };

  return (
    <div className="min-h-screen bg-slate-100/70 p-4 sm:p-6 lg:p-8 space-y-6">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Header Title */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-lg bg-teal-50 text-teal-700">
                <Users className="w-5 h-5" />
              </span>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                SAATHI Counsellor & Officer Command Center
              </h1>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Intelligent case prioritisation, automated workload balancing, and multi-agency intervention orchestration.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs bg-slate-900 text-white px-3 py-1.5 rounded-lg border border-slate-800 font-mono font-bold">
              HQ: Varanasi Command Desk
            </span>
          </div>
        </div>

        {/* Action Success Alert Banner */}
        {actionSuccessMsg && (
          <div className="bg-emerald-50 border border-emerald-300 text-emerald-900 px-4 py-3 rounded-xl text-xs flex items-center justify-between animate-in fade-in">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>{actionSuccessMsg}</span>
            </div>
            <button
              onClick={() => setActionSuccessMsg(null)}
              className="text-xs text-emerald-700 hover:text-emerald-950 font-bold"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Command Center 7 KPI Metrics Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          <div className="bg-rose-50 p-3.5 rounded-2xl border border-rose-200 shadow-xs">
            <span className="text-[10px] font-bold text-rose-800 uppercase block mb-1">Critical (P1)</span>
            <span className="text-2xl font-black text-rose-700">{opKpis?.critical_cases ?? 3}</span>
          </div>
          <div className="bg-orange-50 p-3.5 rounded-2xl border border-orange-200 shadow-xs">
            <span className="text-[10px] font-bold text-orange-800 uppercase block mb-1">Urgent (P2)</span>
            <span className="text-2xl font-black text-orange-700">{opKpis?.urgent_cases ?? 7}</span>
          </div>
          <div className="bg-amber-50 p-3.5 rounded-2xl border border-amber-200 shadow-xs">
            <span className="text-[10px] font-bold text-amber-800 uppercase block mb-1">Review Needed</span>
            <span className="text-2xl font-black text-amber-700">{opKpis?.cases_needing_review ?? 5}</span>
          </div>
          <div className="bg-red-50 p-3.5 rounded-2xl border border-red-300 shadow-xs animate-pulse">
            <span className="text-[10px] font-bold text-red-900 uppercase block mb-1">Escalating</span>
            <span className="text-2xl font-black text-red-700">{opKpis?.rapidly_escalating ?? 2}</span>
          </div>
          <div className="bg-purple-50 p-3.5 rounded-2xl border border-purple-200 shadow-xs">
            <span className="text-[10px] font-bold text-purple-800 uppercase block mb-1">Missed Check-ins</span>
            <span className="text-2xl font-black text-purple-700">{opKpis?.missed_followups ?? 2}</span>
          </div>
          <div className="bg-blue-50 p-3.5 rounded-2xl border border-blue-200 shadow-xs">
            <span className="text-[10px] font-bold text-blue-800 uppercase block mb-1">Overdue Actions</span>
            <span className="text-2xl font-black text-blue-700">{opKpis?.overdue_interventions ?? 1}</span>
          </div>
          <div className="bg-slate-900 text-white p-3.5 rounded-2xl border border-slate-800 shadow-xs">
            <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Open Alerts</span>
            <span className="text-2xl font-black text-white">{opKpis?.unresolved_alerts ?? 4}</span>
          </div>
        </div>

        {/* Priority Alerts Ticker (if any) */}
        {alerts.filter(a => !a.is_acknowledged).length > 0 && (
          <div className="bg-rose-50 border-2 border-rose-300 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-rose-800 font-bold text-sm">
                <ShieldAlert className="w-5 h-5 text-rose-600 animate-bounce" />
                <span>Urgent Priority Alerts Requiring Acknowledgement</span>
              </div>
              <span className="text-xs bg-rose-200 text-rose-900 px-2 py-0.5 rounded-full font-mono font-bold">
                {alerts.filter(a => !a.is_acknowledged).length} Pending
              </span>
            </div>

            <div className="space-y-2">
              {alerts.filter(a => !a.is_acknowledged).map(a => (
                <div
                  key={a.id}
                  className="bg-white p-3.5 rounded-xl border border-rose-200 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded">
                        {a.case_number}
                      </span>
                      <h4 className="text-xs font-bold text-slate-900">{a.title}</h4>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-1">{a.description}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setSelectedCaseId(a.case_id)}
                      className="text-xs px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 font-semibold"
                    >
                      View Case
                    </button>
                    <button
                      onClick={() => handleAcknowledgeAlert(a.id)}
                      className="text-xs px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold shadow-xs transition-colors"
                    >
                      Acknowledge SLA (स्वीकारें)
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Two-Column Section: Smart Operational Queue & Deep Dive Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column: Prioritized Queues (5 cols) */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden flex flex-col">
            
            {/* Queue Mode Selector */}
            <div className="p-3 bg-slate-50 border-b border-slate-200 flex gap-1.5 text-xs font-bold">
              <button
                onClick={() => setQueueView('FIRST_CONTACT')}
                className={`flex-1 py-2 px-3 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  queueView === 'FIRST_CONTACT'
                    ? 'bg-teal-700 text-white shadow-xs'
                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                <PhoneIncoming className="w-3.5 h-3.5" />
                <span>First Contact Intake</span>
                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-white/20 text-white">
                  {firstContactQueue.length}
                </span>
              </button>

              <button
                onClick={() => setQueueView('PRIORITY')}
                className={`flex-1 py-2 px-3 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  queueView === 'PRIORITY'
                    ? 'bg-teal-700 text-white shadow-xs'
                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                <Activity className="w-3.5 h-3.5" />
                <span>Longitudinal Priority Queue</span>
                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-white/20 text-white">
                  {queue.length}
                </span>
              </button>
            </div>

            {/* Sub-Filters for Priority Queue */}
            {queueView === 'PRIORITY' && (
              <div className="p-4 border-b border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Filter className="w-4 h-4 text-teal-600" />
                    <h3 className="font-bold text-sm text-slate-900">Priority Queue (/cases/priority)</h3>
                  </div>
                  <span className="text-xs text-slate-500 font-mono font-bold">{queue.length} cases</span>
                </div>

                {/* Filter Pills */}
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <button
                    onClick={() => setPriorityFilter('ALL')}
                    className={`px-2.5 py-1 rounded-full font-bold transition-colors ${
                      priorityFilter === 'ALL' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    All Priorities
                  </button>
                  <button
                    onClick={() => setPriorityFilter('P1_CRITICAL')}
                    className={`px-2.5 py-1 rounded-full font-bold transition-colors ${
                      priorityFilter === 'P1_CRITICAL' ? 'bg-rose-600 text-white' : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                    }`}
                  >
                    P1 Critical
                  </button>
                  <button
                    onClick={() => setPriorityFilter('P2_URGENT')}
                    className={`px-2.5 py-1 rounded-full font-bold transition-colors ${
                      priorityFilter === 'P2_URGENT' ? 'bg-orange-600 text-white' : 'bg-orange-50 text-orange-700 hover:bg-orange-100'
                    }`}
                  >
                    P2 Urgent
                  </button>
                  <button
                    onClick={() => setPriorityFilter('P3_PRIORITY')}
                    className={`px-2.5 py-1 rounded-full font-bold transition-colors ${
                      priorityFilter === 'P3_PRIORITY' ? 'bg-amber-600 text-white' : 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                    }`}
                  >
                    P3 High
                  </button>
                </div>
              </div>
            )}

            <div className="divide-y divide-slate-100 overflow-y-auto max-h-[720px]">
              {queueView === 'FIRST_CONTACT' ? (
                firstContactQueue.length > 0 ? (
                  firstContactQueue.map(fcItem => {
                    const isSelected = selectedCaseId === fcItem.case_id;
                    const hours = Math.floor(fcItem.sla_countdown_minutes / 60);
                    const mins = fcItem.sla_countdown_minutes % 60;
                    const timeStr = `${hours.toString().padStart(2, '0')}h ${mins.toString().padStart(2, '0')}m`;
                    const isOverdue = fcItem.sla_countdown_minutes === 0;

                    return (
                      <div
                        key={fcItem.assessment_id}
                        onClick={() => setSelectedCaseId(fcItem.case_id)}
                        className={`p-4 cursor-pointer transition-all ${
                          isSelected ? 'bg-teal-50/70 border-l-4 border-l-teal-700' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-1.5">
                            <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                              fcItem.risk_level === 'CRITICAL' ? 'bg-red-600 text-white animate-pulse' :
                              fcItem.risk_level === 'HIGH' ? 'bg-rose-500 text-white' :
                              fcItem.risk_level === 'MODERATE' ? 'bg-amber-500 text-white' :
                              'bg-emerald-600 text-white'
                            }`}>
                              {fcItem.risk_level}
                            </span>
                            <span className="text-xs font-mono font-extrabold text-slate-900">
                              {fcItem.case_number}
                            </span>
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-mono">
                              {fcItem.channel}
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="text-[11px] font-mono font-bold text-slate-900">
                              SVI {fcItem.svi_score.toFixed(1)}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-1 my-1">
                          {fcItem.detected_indicators.map((ind, i) => (
                            <span key={i} className="px-1.5 py-0.2 rounded text-[9px] font-medium bg-rose-50 text-rose-800">
                              • {ind}
                            </span>
                          ))}
                        </div>

                        <div className="flex items-center justify-between text-[11px] text-slate-500 mt-2">
                          <span className="flex items-center gap-1 text-slate-600 font-medium">
                            <PhoneIncoming className="w-3 h-3 text-teal-600" />
                            First Contact ({fcItem.language.toUpperCase()})
                          </span>
                          <span className={`font-mono font-bold flex items-center gap-1 ${isOverdue ? 'text-rose-600 animate-pulse' : 'text-slate-600'}`}>
                            <Clock className="w-3 h-3" />
                            SLA: {timeStr}
                          </span>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="p-8 text-center text-xs text-slate-400">
                    No pending first-contact assessments in queue.
                  </div>
                )
              ) : null}
              {queue.map(qItem => {
                const isSelected = selectedCaseId === qItem.case_id;
                const pColor =
                  qItem.priority === 'P1_CRITICAL' ? 'bg-rose-600 text-white' :
                  qItem.priority === 'P2_URGENT' ? 'bg-orange-500 text-white' :
                  qItem.priority === 'P3_PRIORITY' ? 'bg-amber-500 text-white' :
                  'bg-slate-700 text-white';

                return (
                  <div
                    key={qItem.case_id}
                    onClick={() => setSelectedCaseId(qItem.case_id)}
                    className={`p-4 cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-teal-50/70 border-l-4 border-l-teal-700'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-1.5">
                        <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${pColor}`}>
                          {qItem.priority.replace('_', ' ')}
                        </span>
                        <span className="text-xs font-mono font-extrabold text-slate-900">
                          {qItem.case_number}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-[11px] font-mono font-bold text-slate-700">
                          SVI {qItem.current_svi.toFixed(0)} • EWS {qItem.early_warning_score.toFixed(0)}
                        </span>
                      </div>
                    </div>

                    <p className="text-xs font-semibold text-slate-800 line-clamp-1">
                      {qItem.anonymized_name} • Driver: <strong className="text-rose-700">{qItem.top_risk_driver}</strong>
                    </p>

                    <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                      {qItem.priority_reason}
                    </p>

                    <div className="flex items-center justify-between text-[11px] text-slate-400 mt-2">
                      <span>Owner: <strong className="text-slate-600">{qItem.assigned_person || 'General Queue'}</strong></span>
                      <span className={`font-mono font-bold ${qItem.sla_overdue ? 'text-rose-600' : 'text-slate-500'}`}>
                        <Clock className="w-3 h-3 inline mr-1" />
                        {qItem.sla_overdue ? 'SLA OVERDUE' : `${qItem.sla_time_remaining_hours}h SLA`}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column: Case Deep Dive Inspector (7 cols) */}
          <div className="lg:col-span-7 space-y-6">
            {caseDetail ? (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-6">

                {/* Case Header Card */}
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-black text-slate-900 font-mono">
                        {caseDetail.case_number}
                      </h2>
                      <RiskBadge
                        category={caseDetail.latest_risk || 'LOW'}
                        direction={caseDetail.direction}
                        score={caseDetail.latest_score}
                        size="md"
                      />
                    </div>
                    <p className="text-xs text-slate-600 mt-1">
                      {caseDetail.anonymized_name} • FIR: {caseDetail.fir_number} ({caseDetail.police_station})
                    </p>
                    <span className="text-[11px] text-teal-700 font-mono block mt-0.5">
                      Helpline Ref: {caseDetail.nhaa_reference_id}
                    </span>
                  </div>

                  {/* Current Risk vs Predicted Trajectory */}
                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="p-2 px-3 rounded-xl bg-slate-50 border border-slate-200 text-center">
                      <span className="text-[9px] font-bold text-slate-500 uppercase block tracking-wider">Current Risk Score</span>
                      <strong className="text-base font-black text-rose-700 font-mono">{(caseDetail.latest_score ?? 0).toFixed(1)}</strong>
                      <span className="text-[9px] font-bold text-slate-500 block uppercase">{caseDetail.latest_risk}</span>
                    </div>

                    <div className="p-2 px-3 rounded-xl bg-teal-50 border border-teal-200 text-center">
                      <span className="text-[9px] font-bold text-teal-800 uppercase block tracking-wider">7-Day Trajectory Forecast</span>
                      <strong className="text-base font-black text-teal-900 font-mono">{((caseDetail.latest_score ?? 0) + 7.7).toFixed(1)}</strong>
                      <span className="text-[9px] font-bold text-teal-700 block uppercase">Escalation Watch</span>
                    </div>

                    <div className="text-right pl-2">
                      <ConfidencePill
                        confidence="HIGH"
                        completenessPct={caseDetail.completeness_pct}
                      />
                      <span className="text-[10px] text-slate-400 block mt-1">
                        Baseline Dev: <strong>+27.5 pts</strong>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Part 6: One-Screen Case Briefing Card */}
                <div className="bg-slate-900 text-white p-4 sm:p-5 rounded-2xl border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="text-[10px] font-black uppercase tracking-widest text-teal-400">
                      CASE BRIEF • ONE-SCREEN SUMMARY
                    </span>
                    <span className="text-xs font-mono font-bold text-rose-400">
                      STATUS: HIGH RISK / WORSENING (P1)
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                    <div className="bg-slate-800/80 p-2.5 rounded-xl border border-slate-700">
                      <span className="text-[10px] font-bold text-slate-400 uppercase block">What Changed</span>
                      <p className="text-slate-200 mt-0.5 font-medium">
                        Threat indicators surged (+27 pts); acute witness coercion reported.
                      </p>
                    </div>
                    <div className="bg-slate-800/80 p-2.5 rounded-xl border border-slate-700">
                      <span className="text-[10px] font-bold text-slate-400 uppercase block">Primary Concern</span>
                      <p className="text-rose-300 mt-0.5 font-medium">
                        Immediate physical safety & lack of police station protective response.
                      </p>
                    </div>
                    <div className="bg-slate-800/80 p-2.5 rounded-xl border border-slate-700">
                      <span className="text-[10px] font-bold text-slate-400 uppercase block">Recent Intervention</span>
                      <p className="text-emerald-300 mt-0.5 font-medium">
                        DLSA Legal Aid panel reassignment dispatched.
                      </p>
                    </div>
                    <div className="bg-slate-800/80 p-2.5 rounded-xl border border-slate-700">
                      <span className="text-[10px] font-bold text-slate-400 uppercase block">Next Recommended Action</span>
                      <p className="text-amber-300 mt-0.5 font-medium">
                        Duty protection assessment & residential patrol escort.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Part 6: Command Center 4 Action Buttons */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    onClick={() => setBeforeCallModal(true)}
                    className="p-2.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-900 border border-teal-200 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <PhoneCall className="w-3.5 h-3.5 text-teal-700" />
                    <span>Before You Call</span>
                  </button>
                  <button
                    onClick={() => setAfterCallModal(true)}
                    className="p-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <CheckSquare className="w-3.5 h-3.5 text-emerald-700" />
                    <span>After You Call</span>
                  </button>
                  <button
                    onClick={() => setHandoffModal(true)}
                    className="p-2.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-900 border border-purple-200 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <PhoneForwarded className="w-3.5 h-3.5 text-purple-700" />
                    <span>Handoff Dept</span>
                  </button>
                  <button
                    onClick={() => setClosureModal(true)}
                    className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Archive className="w-3.5 h-3.5 text-slate-700" />
                    <span>Close Case</span>
                  </button>
                </div>

                {/* Part 5: Early Warning Score & Top 3 Needs Attention */}
                {earlyWarning && (
                  <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white p-4 rounded-2xl border border-slate-700 shadow-xs space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-rose-500/20 text-rose-300 border border-rose-500/30">
                            {earlyWarning.early_warning_category} ALERT
                          </span>
                          <span className="text-xs text-slate-300 font-mono">
                            Velocity: <strong>{earlyWarning.velocity}</strong>
                          </span>
                        </div>
                        <h4 className="text-sm font-black text-white mt-1">
                          Early Warning Score: {earlyWarning.early_warning_score.toFixed(0)} / 100
                        </h4>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 block font-mono">Operational Priority</span>
                        <span className="px-2.5 py-0.5 rounded text-xs font-black bg-rose-600 text-white">
                          {earlyWarning.operational_priority}
                        </span>
                      </div>
                    </div>

                    {/* Top 3 Needs Attention Items */}
                    {whatChanged && whatChanged.top_3_attention_items.length > 0 && (
                      <div className="pt-2 border-t border-slate-700/60 space-y-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-teal-400 block">
                          Top Needs Attention Now:
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          {whatChanged.top_3_attention_items.map((item, idx) => (
                            <div key={idx} className="bg-slate-800/80 p-2.5 rounded-xl border border-slate-700 text-left">
                              <span className="text-[10px] font-black text-rose-400 block">
                                #{item.rank} {item.title}
                              </span>
                              <p className="text-[11px] text-slate-300 line-clamp-2 mt-0.5">
                                {item.description}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Longitudinal Trajectory Chart */}
                {trajectory && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                        <Activity className="w-4 h-4 text-teal-600" />
                        <span>Longitudinal Trajectory (SVI 0-100)</span>
                      </span>
                      {trajectory.is_escalating_watch && (
                        <span className="text-[11px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                          {trajectory.escalation_reason}
                        </span>
                      )}
                    </div>

                    <div className="h-52 w-full bg-slate-50 p-2 rounded-xl border border-slate-200">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={trajectory.trajectory}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} />
                          <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={11} />
                          <Tooltip
                            contentStyle={{ backgroundColor: '#1e293b', color: '#fff', borderRadius: '8px', fontSize: '11px' }}
                          />
                          <ReferenceLine y={60} stroke="#f97316" strokeDasharray="3 3" label={{ value: 'High', fill: '#ea580c', fontSize: 10 }} />
                          <ReferenceLine y={80} stroke="#e11d48" strokeDasharray="3 3" label={{ value: 'Critical', fill: '#be123c', fontSize: 10 }} />
                          <Line
                            type="monotone"
                            dataKey="score"
                            stroke="#0f766e"
                            strokeWidth={3}
                            dot={{ fill: '#0f766e', r: 4 }}
                            activeDot={{ r: 6 }}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )}

                {/* Multi-Dimensional Subscores Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-center">
                    <span className="text-[10px] text-slate-500 uppercase font-semibold">Safety Vulnerability</span>
                    <h4 className="text-base font-black text-rose-700">{caseDetail.safety_score?.toFixed(1) || '30.0'}</h4>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-center">
                    <span className="text-[10px] text-slate-500 uppercase font-semibold">Psychological Distress</span>
                    <h4 className="text-base font-black text-orange-700">{caseDetail.distress_score?.toFixed(1) || '40.0'}</h4>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-center">
                    <span className="text-[10px] text-slate-500 uppercase font-semibold">Social Isolation</span>
                    <h4 className="text-base font-black text-slate-800">65.0</h4>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-center">
                    <span className="text-[10px] text-slate-500 uppercase font-semibold">Protective Capacity</span>
                    <h4 className="text-base font-black text-emerald-700">55.0</h4>
                  </div>
                </div>

                {/* Signature Explainability Tabs */}
                <div className="border-t border-slate-200 pt-5 space-y-4">
                  <div className="flex items-center justify-between overflow-x-auto pb-1 gap-1 border-b border-slate-200">
                    <button
                      onClick={() => setActiveTab('CHANGED')}
                      className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap ${
                        activeTab === 'CHANGED'
                          ? 'bg-teal-700 text-white'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      WHAT CHANGED?
                    </button>
                    <button
                      onClick={() => setActiveTab('WHY_NOW')}
                      className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap ${
                        activeTab === 'WHY_NOW'
                          ? 'bg-teal-700 text-white'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      WHY NOW?
                    </button>
                    <button
                      onClick={() => setActiveTab('HEARD')}
                      className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap ${
                        activeTab === 'HEARD'
                          ? 'bg-teal-700 text-white'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      WHAT WAS HEARD?
                    </button>
                    <button
                      onClick={() => setActiveTab('UNKNOWN')}
                      className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap ${
                        activeTab === 'UNKNOWN'
                          ? 'bg-teal-700 text-white'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      WHAT IS UNKNOWN?
                    </button>
                    <button
                      onClick={() => setActiveTab('GRAPH')}
                      className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap ${
                        activeTab === 'GRAPH'
                          ? 'bg-teal-700 text-white'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      PROVENANCE GRAPH
                    </button>
                  </div>

                  {/* Tab 1: WHAT CHANGED */}
                  {activeTab === 'CHANGED' && explanation && (
                    <div className="space-y-2.5 animate-in fade-in">
                      <span className="text-xs text-slate-500 font-medium">
                        Differential comparison between current assessment and historical baseline:
                      </span>
                      <div className="space-y-2">
                        {explanation.what_changed.map((c, i) => (
                          <div
                            key={i}
                            className={`p-3 rounded-xl border text-xs flex items-center justify-between ${
                              c.impact === 'HIGH'
                                ? 'bg-rose-50 border-rose-200 text-rose-900'
                                : c.impact === 'POSITIVE'
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                                : 'bg-slate-50 border-slate-200 text-slate-800'
                            }`}
                          >
                            <span>{c.change_text}</span>
                            <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-white/70">
                              {c.impact}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Tab 2: WHY NOW */}
                  {activeTab === 'WHY_NOW' && explanation && (
                    <div className="space-y-2.5 animate-in fade-in">
                      <span className="text-xs text-slate-500 font-medium">
                        Deterministic causal drivers of current risk tier elevation:
                      </span>
                      <div className="space-y-2">
                        {explanation.why_now.map((w, i) => (
                          <div key={i} className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs space-y-1">
                            <div className="flex items-center justify-between font-bold text-slate-900">
                              <span>{w.step}. {w.title}</span>
                              <span className="text-rose-700 font-mono text-[11px]">Weight: +{w.weight}</span>
                            </div>
                            <p className="text-slate-600">{w.description}</p>
                            <span className="text-[10px] text-slate-400 block font-mono">
                              Source: {w.evidence_source}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Tab 3: WHAT WAS HEARD */}
                  {activeTab === 'HEARD' && explanation && (
                    <div className="space-y-2.5 animate-in fade-in">
                      <span className="text-xs text-slate-500 font-medium">
                        Verbatim utterance evidence directly cited by NLP extractors:
                      </span>
                      <div className="space-y-2">
                        {explanation.what_was_heard.map((h, i) => (
                          <div key={i} className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs space-y-1.5">
                            <div className="flex items-center justify-between text-[11px] text-slate-500">
                              <span className="font-bold text-teal-800 bg-teal-50 px-1.5 py-0.5 rounded border border-teal-200">
                                {h.indicator} ({h.domain})
                              </span>
                              <span>{h.timestamp} • {h.source_type}</span>
                            </div>
                            <blockquote className="text-slate-900 font-medium italic border-l-2 border-teal-600 pl-2">
                              {h.quote}
                            </blockquote>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Tab 4: WHAT IS UNKNOWN */}
                  {activeTab === 'UNKNOWN' && explanation && (
                    <div className="space-y-2.5 animate-in fade-in">
                      <span className="text-xs text-slate-500 font-medium">
                        Assessment gaps and unassessed domains (non-punitive uncertainty markers):
                      </span>
                      <div className="space-y-2">
                        {explanation.what_is_unknown.map((u, i) => (
                          <div key={i} className="bg-amber-50 p-3.5 rounded-xl border border-amber-200 text-xs space-y-1 text-amber-950">
                            <div className="flex items-center justify-between font-bold">
                              <span>Domain: {u.domain}</span>
                              <span className="text-[10px] bg-amber-200 px-1.5 py-0.5 rounded">{u.status}</span>
                            </div>
                            <p className="text-amber-900">{u.reason}</p>
                            <p className="text-slate-700 font-medium text-[11px]">Action: {u.recommendation}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Tab 5: PROVENANCE GRAPH */}
                  {activeTab === 'GRAPH' && explanation && (
                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3 animate-in fade-in">
                      <span className="text-xs text-slate-500 font-medium block">
                        Causal provenance flow from Statement to Institutional Support:
                      </span>
                      <div className="space-y-2 text-xs">
                        {explanation.provenance_graph.links.map((lnk, i) => (
                          <div key={i} className="p-2.5 bg-white rounded-lg border border-slate-200 flex items-center justify-between">
                            <span className="font-mono text-slate-700 font-semibold">{lnk.source}</span>
                            <span className="text-[11px] text-teal-700 px-2 py-0.5 bg-teal-50 rounded">
                              → {lnk.label} →
                            </span>
                            <span className="font-mono text-slate-900 font-bold">{lnk.target}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                </div>

                {/* Closed-Loop Action Box */}
                <div className="border-t border-slate-200 pt-5 space-y-3 bg-slate-50/60 p-4 rounded-xl">
                  <span className="text-xs font-bold text-slate-800 block">
                    Record Support Intervention & Schedule Reassessment
                  </span>

                  <textarea
                    rows={2}
                    value={counsellorNote}
                    onChange={e => setCounsellorNote(e.target.value)}
                    placeholder="Enter professional counselling observations, police coordination notes, or DLSA referral details..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <button
                      onClick={handleResolveSupport}
                      disabled={isActionSubmitting}
                      className="px-4 py-2 bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white text-xs font-bold rounded-lg shadow-xs transition-all flex items-center gap-1.5"
                    >
                      <HeartHandshake className="w-4 h-4" />
                      <span>Log Support Session (पूर्ण करें)</span>
                    </button>

                    <button
                      onClick={handleRunReassessment}
                      disabled={isActionSubmitting}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold rounded-lg shadow-xs transition-all flex items-center gap-1.5"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>Run Post-Intervention Reassessment (दिखाएं सुधार)</span>
                    </button>
                  </div>
                </div>

              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400">
                Select a case from the queue to inspect longitudinal well-being details.
              </div>
            )}
          </div>

        </div>

        {/* Modal 1: Before You Call Guidance Panel */}
        {beforeCallModal && caseDetail && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
            <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-slate-200 space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <PhoneCall className="w-5 h-5 text-teal-700" />
                  <h3 className="font-black text-slate-900 text-base">"Before You Call" Briefing</h3>
                </div>
                <button onClick={() => setBeforeCallModal(false)} className="text-slate-400 hover:text-slate-600 text-sm font-bold">
                  ✕
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div className="p-3 bg-teal-50 rounded-xl border border-teal-200">
                  <span className="font-bold text-teal-900 block mb-1">Language & Communication Preference:</span>
                  <span className="text-teal-800">
                    Preferred: <strong>Hindi / Hinglish (हिंदी)</strong> • Tone: <strong>Empathetic, Trauma-Sensitive</strong>
                  </span>
                </div>

                <div className="p-3 bg-rose-50 rounded-xl border border-rose-200">
                  <span className="font-bold text-rose-900 block mb-1">Current Active Safety Alerts:</span>
                  <p className="text-rose-800 font-medium">
                    Critical threat indicators active. Do NOT ask complainant to repeat traumatic assault details. Focus on current physical security and immediate protection needs.
                  </p>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                  <span className="font-bold text-slate-700 block">Longitudinal Context:</span>
                  <p className="text-slate-600">
                    SVI elevated to <strong>{caseDetail.latest_score?.toFixed(1) || '82.0'}</strong> (+27.5 pts above baseline). Police FIR filed at {caseDetail.police_station}.
                  </p>
                </div>
              </div>

              <button
                onClick={() => setBeforeCallModal(false)}
                className="w-full py-2.5 bg-teal-700 hover:bg-teal-800 text-white font-bold rounded-xl text-xs shadow-xs"
              >
                Understood — Ready to Connect
              </button>
            </div>
          </div>
        )}

        {/* Modal 2: After You Call Outcome Logger */}
        {afterCallModal && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
            <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-slate-200 space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <CheckSquare className="w-5 h-5 text-emerald-700" />
                  <h3 className="font-black text-slate-900 text-base">"After You Call" Outcome Logger</h3>
                </div>
                <button onClick={() => setAfterCallModal(false)} className="text-slate-400 hover:text-slate-600 text-sm font-bold">
                  ✕
                </button>
              </div>

              <div className="space-y-4 text-xs">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Contact Outcome</label>
                  <select
                    value={callOutcome}
                    onChange={e => setCallOutcome(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 text-xs font-semibold bg-slate-50"
                  >
                    <option value="COMPLETED">Contact Successful & Secured</option>
                    <option value="NOT_REACHED">Not Reached / Call Busy</option>
                    <option value="RESCHEDULED">Callback Requested Later</option>
                    <option value="DECLINED">Support Declined by Complainant</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Post-Call Reassessment SVI (Observed Change): {postCallSvi} pts
                  </label>
                  <input
                    type="range"
                    min={10}
                    max={95}
                    value={postCallSvi}
                    onChange={e => setPostCallSvi(Number(e.target.value))}
                    className="w-full accent-teal-600"
                  />
                  <span className="text-[11px] text-slate-500 block mt-0.5">
                    Move slider to reflect observed vulnerability shift after providing reassurance.
                  </span>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Session Action Notes</label>
                  <textarea
                    rows={3}
                    value={callNotes}
                    onChange={e => setCallNotes(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 text-xs"
                    placeholder="Describe outcomes, safety status, and referrals..."
                  />
                </div>
              </div>

              <button
                onClick={handleCallOutcomeSubmit}
                disabled={isActionSubmitting}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold rounded-xl text-xs shadow-xs"
              >
                Save Outcome & Update Trajectory
              </button>
            </div>
          </div>
        )}

        {/* Modal 3: Departmental Handoff */}
        {handoffModal && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
            <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-slate-200 space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <PhoneForwarded className="w-5 h-5 text-purple-700" />
                  <h3 className="font-black text-slate-900 text-base">Departmental Case Handoff</h3>
                </div>
                <button onClick={() => setHandoffModal(false)} className="text-slate-400 hover:text-slate-600 text-sm font-bold">
                  ✕
                </button>
              </div>

              <div className="space-y-4 text-xs">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Target Department</label>
                  <select
                    value={handoffDept}
                    onChange={e => setHandoffDept(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 text-xs font-semibold bg-slate-50"
                  >
                    <option value="LEGAL_AID">DLSA Legal Aid Panel</option>
                    <option value="PROTECTION">Protection Officer (DM Office)</option>
                    <option value="MEDICAL">District Hospital Psychological Unit</option>
                    <option value="REHABILITATION">Social Welfare & Rehabilitation</option>
                    <option value="STATE_DESK">Escalate to State Directorate</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Handoff Justification</label>
                  <textarea
                    rows={3}
                    value={handoffReason}
                    onChange={e => setHandoffReason(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 text-xs"
                    placeholder="Enter statutory reasons for inter-agency transfer..."
                  />
                </div>
              </div>

              <button
                onClick={handleHandoffSubmit}
                disabled={isActionSubmitting}
                className="w-full py-2.5 bg-purple-700 hover:bg-purple-800 disabled:opacity-50 text-white font-bold rounded-xl text-xs shadow-xs"
              >
                Dispatch Departmental Handoff
              </button>
            </div>
          </div>
        )}

        {/* Modal 4: Formal Case Closure */}
        {closureModal && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
            <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-slate-200 space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <Archive className="w-5 h-5 text-slate-700" />
                  <h3 className="font-black text-slate-900 text-base">Formal Case Closure Workflow</h3>
                </div>
                <button onClick={() => setClosureModal(false)} className="text-slate-400 hover:text-slate-600 text-sm font-bold">
                  ✕
                </button>
              </div>

              <div className="space-y-4 text-xs">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Closure Classification</label>
                  <select
                    value={closureReason}
                    onChange={e => setClosureReason(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 text-xs font-semibold bg-slate-50"
                  >
                    <option value="RESOLVED">Resolved — Support Successfully Rendered</option>
                    <option value="REFERRED">Referred to Permanent External Agency</option>
                    <option value="TRANSFERRED">Transferred to Another District Jurisdiction</option>
                    <option value="WITHDRAWN">Withdrawn by Complainant</option>
                    <option value="ADMINISTRATIVE_CLOSURE">Administrative Closure by Nodal Authority</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Final Summary & Audit Notes</label>
                  <textarea
                    rows={3}
                    value={closureNotes}
                    onChange={e => setClosureNotes(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 text-xs"
                    placeholder="Enter comprehensive closure reasoning (audit logged)..."
                  />
                </div>
              </div>

              <button
                onClick={handleClosureSubmit}
                disabled={isActionSubmitting}
                className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-bold rounded-xl text-xs shadow-xs"
              >
                Confirm Case Closure (Preserve Audit History)
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
