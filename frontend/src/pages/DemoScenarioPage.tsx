import React, { useState, useEffect } from 'react';
import { sviService } from '../services/sviService';
import { monitoringService } from '../services/monitoringService';
import type { SVIAssessmentResult } from '../services/sviService';
import type { SimulationTrajectoryResult } from '../services/monitoringService';
import {
  Sparkles, ArrowRight, ShieldAlert, AlertTriangle,
  FileText, ShieldCheck, CheckCircle2, TrendingUp,
  Scale, Activity, Clock, Flame, UserCheck,
  PhoneCall, Smartphone, Globe, RefreshCw, Layers
} from 'lucide-react';
import { Button } from '../components/common/Button';

interface Props {
  setActiveTab: (tab: string) => void;
}

export const DemoScenarioPage: React.FC<Props> = ({ setActiveTab }) => {
  const [demoMode, setDemoMode] = useState<'OMNICHANNEL_CONTINUITY' | 'DYNAMIC_TRAJECTORY' | 'SVI_SCENARIOS'>('OMNICHANNEL_CONTINUITY');
  const [omniStep, setOmniStep] = useState<number>(1);
  const [activeScenario, setActiveScenario] = useState<string>('SCENARIO_HIGH');
  const [assessmentData, setAssessmentData] = useState<SVIAssessmentResult | null>(null);
  const [trajectorySim, setTrajectorySim] = useState<SimulationTrajectoryResult | null>(null);
  const [isRunning, setIsRunning] = useState<boolean>(false);

  const scenarios = [
    {
      id: 'SCENARIO_LOW',
      number: '01',
      title: 'Low Distress / Stable Baseline',
      subtitle: 'Routine Check-In (Hindi)',
      desc: 'Complainant reports stable situation, active family support, and regular police beat patrolling.',
      expected: 'SVI: 20.0 (LOW) • STABLE',
      color: 'border-emerald-200 bg-emerald-50/60 text-emerald-900',
      badge: 'Routine Support'
    },
    {
      id: 'SCENARIO_MODERATE',
      number: '02',
      title: 'Moderate Distress / Somatic Disruption',
      subtitle: 'Sleep Loss & Mild Anxiety',
      desc: 'Complainant reports persistent insomnia, difficulty functioning, and community worry.',
      expected: 'SVI: 38.0 (MODERATE) • SCHEDULED FOLLOW-UP',
      color: 'border-amber-200 bg-amber-50/60 text-amber-900',
      badge: 'Psychological Signal'
    },
    {
      id: 'SCENARIO_HIGH',
      number: '03',
      title: 'High Risk / Intimidation Disclosed',
      subtitle: 'Coercion & Witness Pressure',
      desc: 'Complainant discloses repeated threats from accused affiliates demanding withdrawal of FIR.',
      expected: 'SVI: 69.0 (HIGH) • DLSA LEGAL AID & ESCORT',
      color: 'border-rose-300 bg-rose-50/70 text-rose-950 ring-2 ring-rose-400',
      badge: 'Main SIH Benchmark'
    },
    {
      id: 'SCENARIO_CRITICAL',
      number: '04',
      title: 'Critical Peril / Hard Safety Override',
      subtitle: 'Immediate Danger & Armed Threat',
      desc: 'Active physical peril or armed gathering outside residence. Triggers hard override directly to CRITICAL.',
      expected: 'SVI: 82.0 (CRITICAL) • POLICE 112 / EMERGENCY HOLD',
      color: 'border-red-400 bg-red-100/60 text-red-950',
      badge: 'Emergency Triage'
    },
    {
      id: 'SCENARIO_ESCALATING',
      number: '05',
      title: 'Rapid Trajectory Escalation',
      subtitle: 'Acute Shift (+24 pts) Between Sessions',
      desc: 'Sudden social boycott by panchayat and physical confrontation spikes score into escalating alert.',
      expected: 'SVI: 72.0 (HIGH) • ESCALATING ALERT',
      color: 'border-purple-300 bg-purple-50/60 text-purple-950',
      badge: 'Early Warning'
    },
    {
      id: 'SCENARIO_IMPROVING',
      number: '06',
      title: 'Post-Intervention Stabilization',
      subtitle: 'Recovery Velocity (-18 pts)',
      desc: 'District counsellor consultation and free legal aid assignment significantly reduce distress signals.',
      expected: 'SVI: 34.0 (MODERATE) • IMPROVING LOOP',
      color: 'border-blue-200 bg-blue-50/60 text-blue-950',
      badge: 'Intervention Loop'
    },
    {
      id: 'SCENARIO_CONTRADICTORY',
      number: '07',
      title: 'Contradiction Detection Flagged',
      subtitle: 'Conflicting Disclosures',
      desc: 'Complainant marked "completely safe" on form but typed "people threatened to attack me" in narrative.',
      expected: 'Conflicting Responses Flagged • Priority Human Review',
      color: 'border-amber-300 bg-amber-50/80 text-amber-950',
      badge: 'Ethical Guardrail'
    },
    {
      id: 'SCENARIO_LOW_CONFIDENCE',
      number: '08',
      title: 'Sparse Data / Low Confidence',
      subtitle: 'Refusal & Minimal Input',
      desc: 'Victim selected "Prefer not to answer" on multiple questions, lowering confidence and flagging review.',
      expected: 'Confidence < 0.70 • Non-Punitive Follow-up',
      color: 'border-slate-300 bg-slate-100 text-slate-800',
      badge: 'Respect for Privacy'
    }
  ];

  const handleRunScenario = async (scId: string) => {
    setIsRunning(true);
    setActiveScenario(scId);
    try {
      const res = await sviService.simulateScenario(scId);
      if (res && res.assessment) {
        setAssessmentData(res.assessment);
      }
    } finally {
      setIsRunning(false);
    }
  };

  const handleRunDynamicTrajectory = async () => {
    setIsRunning(true);
    try {
      const res = await monitoringService.simulateDynamicTrajectory('DEMO_14_DAYS');
      setTrajectorySim(res);
    } finally {
      setIsRunning(false);
    }
  };

  useEffect(() => {
    handleRunScenario('SCENARIO_HIGH');
    handleRunDynamicTrajectory();
  }, []);

  const getCategoryBadge = (cat: string) => {
    switch (cat) {
      case 'CRITICAL': return 'bg-rose-100 text-rose-800 border-rose-300';
      case 'HIGH': return 'bg-amber-100 text-amber-800 border-amber-300';
      case 'MODERATE': return 'bg-blue-100 text-blue-800 border-blue-300';
      default: return 'bg-emerald-100 text-emerald-800 border-emerald-300';
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6">

        {/* Mandatory Statutory Demonstration Banner */}
        <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-700 flex-shrink-0" />
            <div>
              <span className="text-xs font-black text-amber-900 uppercase tracking-wide block">
                SYNTHETIC DEMONSTRATION DATA — SIH 2024 EVALUATION BENCHMARKS
              </span>
              <p className="text-xs text-amber-800">
                All cases, transcripts, and identifiers below are pre-calibrated test fixtures designed to demonstrate deterministic SVI engine & longitudinal early-warning capabilities.
              </p>
            </div>
          </div>
          <span className="text-[11px] font-mono px-2.5 py-1 bg-amber-100 text-amber-900 rounded-lg border border-amber-200">
            Monitoring Version: EWS_V1.2
          </span>
        </div>

        {/* Header Ribbon & Mode Switcher */}
        <div className="bg-gradient-to-r from-slate-900 to-teal-950 text-white p-6 sm:p-8 rounded-3xl shadow-lg border border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-500/20 text-teal-300 text-xs font-semibold uppercase tracking-wider mb-2">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Part 4 & 5 Demonstration Testbed</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
                AI Distress Assessment & Longitudinal Monitoring Simulator
              </h1>
              <p className="text-sm text-slate-300 max-w-2xl mt-1">
                Explore one-time SVI triage across 10 dimensions or test multi-day longitudinal trajectory velocity and Early Warning Score (EWS) escalation.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setActiveTab('case_details')}
                className="bg-slate-800 border-slate-700 text-white hover:bg-slate-700"
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                View Live Case
              </Button>
            </div>
          </div>

          {/* Mode Switcher Tabs */}
          <div className="flex flex-wrap items-center gap-3 mt-6 pt-5 border-t border-slate-800">
            <button
              onClick={() => setDemoMode('OMNICHANNEL_CONTINUITY')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                demoMode === 'OMNICHANNEL_CONTINUITY'
                  ? 'bg-teal-400 text-slate-950 shadow-md font-black ring-2 ring-teal-300'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>8-Step Omnichannel Journey (Part 7 Master Demo)</span>
            </button>
            <button
              onClick={() => setDemoMode('DYNAMIC_TRAJECTORY')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                demoMode === 'DYNAMIC_TRAJECTORY'
                  ? 'bg-teal-500 text-slate-950 shadow-md font-black'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <Flame className="w-3.5 h-3.5" />
              <span>14-Day Trajectory Escalation (Part 5)</span>
            </button>
            <button
              onClick={() => setDemoMode('SVI_SCENARIOS')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                demoMode === 'SVI_SCENARIOS'
                  ? 'bg-teal-500 text-slate-950 shadow-md font-black'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <Scale className="w-3.5 h-3.5" />
              <span>8 SVI Dimension Benchmarks (Part 4)</span>
            </button>
          </div>
        </div>

        {/* ---------------------------------------------------- */}
        {/* MODE 1: DYNAMIC 14-DAY TRAJECTORY SIMULATION */}
        {/* ---------------------------------------------------- */}
        {demoMode === 'DYNAMIC_TRAJECTORY' && trajectorySim && (
          <div className="space-y-6 animate-fadeIn">
            
            {/* Top Trajectory Callout Card */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-bold text-rose-700 uppercase tracking-wider font-mono flex items-center gap-1">
                      <TrendingUp className="w-3.5 h-3.5" />
                      <span>{trajectorySim.final_early_warning.trend}</span>
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-800 border border-rose-200 uppercase">
                      EARLY ESCALATION DETECTED
                    </span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                    {trajectorySim.title}
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Simulating continuous check-ins from baseline intake to acute intimidation surge.
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="bg-rose-50 border border-rose-200 p-3 rounded-2xl text-center min-w-[100px]">
                    <span className="text-[10px] text-rose-700 font-bold block uppercase font-mono">Early Warning</span>
                    <span className="text-2xl font-black text-rose-800">{trajectorySim.final_early_warning.early_warning_score.toFixed(0)}</span>
                    <span className="text-[10px] text-rose-600 block font-bold">URGENT</span>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 p-3 rounded-2xl text-center min-w-[100px]">
                    <span className="text-[10px] text-slate-500 font-bold block uppercase font-mono">Current SVI</span>
                    <span className="text-2xl font-black text-slate-900">{trajectorySim.final_early_warning.current_svi.toFixed(1)}</span>
                    <span className="text-[10px] text-amber-700 block font-bold">HIGH</span>
                  </div>
                </div>
              </div>

              {/* 5-Day Horizontal Progression Stepper */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-teal-700" />
                  <span>14-Day Timeline Progression (Day 1 → Day 14)</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 pt-2">
                  {trajectorySim.days_progression.map((dp, idx) => (
                    <div
                      key={idx}
                      className={`p-4 rounded-2xl border transition-all flex flex-col justify-between space-y-3 ${
                        idx === 4
                          ? 'bg-rose-50 border-rose-300 ring-2 ring-rose-400 shadow-sm'
                          : idx === 3
                          ? 'bg-amber-50/80 border-amber-200'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between text-[11px] font-mono mb-1">
                          <span className="font-bold text-slate-800">{dp.day}</span>
                          <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            dp.velocity === 'RAPID' ? 'bg-rose-200 text-rose-900' :
                            dp.velocity === 'HIGH' ? 'bg-amber-200 text-amber-900' : 'bg-slate-200 text-slate-700'
                          }`}>
                            {dp.velocity}
                          </span>
                        </div>
                        <div className="flex items-baseline gap-2">
                          <span className="text-lg font-black text-slate-900">SVI {dp.svi}</span>
                          <span className="text-xs text-slate-500 font-mono">EWS {dp.ews}</span>
                        </div>
                        <p className="text-[11px] text-slate-600 mt-2 leading-relaxed">
                          {dp.event}
                        </p>
                      </div>

                      {dp.alert && (
                        <div className="pt-2 border-t border-slate-200 text-[10px] font-black text-rose-700 uppercase flex items-center gap-1">
                          <ShieldAlert className="w-3 h-3 flex-shrink-0" />
                          <span>{dp.alert}</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Drivers & Recommended Operational Action */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
                <div className="space-y-3">
                  <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-teal-700" />
                    <span>Key Escalation Drivers</span>
                  </h3>
                  <div className="space-y-2">
                    {trajectorySim.final_early_warning.drivers.map((d, i) => (
                      <div key={i} className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-800 flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                        <span>{d}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5 text-teal-700" />
                    <span>Statutory Caseworker Priority</span>
                  </h3>
                  <div className="p-4 bg-teal-50/60 rounded-2xl border border-teal-200 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-teal-950">Administrative Priority</span>
                      <span className="px-2 py-0.5 rounded font-black text-[11px] bg-rose-600 text-white">
                        {trajectorySim.final_early_warning.operational_priority}
                      </span>
                    </div>
                    <p className="text-slate-700 font-medium">
                      Recommended Follow-Up: <strong>{trajectorySim.final_early_warning.recommended_follow_up_window}</strong>
                    </p>
                    <p className="text-slate-500 text-[11px] pt-1">
                      Multi-agency dispatch initiated to District Protection Officer & DLSA legal aid panel advocate.
                    </p>
                  </div>
                </div>
              </div>

            </div>

          </div>
        )}

        {/* ---------------------------------------------------- */}
        {/* MODE 2: 8 SVI SCENARIOS (PART 4 BENCHMARKS) */}
        {/* ---------------------------------------------------- */}
        {demoMode === 'SVI_SCENARIOS' && (
          <div className="space-y-6 animate-fadeIn">
            {/* 8 Scenario Selector Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {scenarios.map((sc) => {
                const isSelected = activeScenario === sc.id;
                return (
                  <button
                    key={sc.id}
                    onClick={() => handleRunScenario(sc.id)}
                    disabled={isRunning}
                    className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between space-y-2 disabled:opacity-60 ${
                      isSelected
                        ? `${sc.color} shadow-md scale-[1.02]`
                        : 'bg-white border-slate-200 hover:border-teal-500 hover:bg-slate-50'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 mb-1">
                        <span>SCENARIO {sc.number}</span>
                        <span className="px-2 py-0.5 rounded-full bg-white/80 border text-slate-700 font-bold text-[10px]">
                          {sc.badge}
                        </span>
                      </div>
                      <h2 className="text-xs font-black text-slate-900 leading-tight">
                        {sc.title}
                      </h2>
                      <p className="text-[11px] text-slate-600 line-clamp-2 mt-1">
                        {sc.desc}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between text-[11px] font-semibold text-teal-800">
                      <span>Run Benchmark</span>
                      <Activity className="w-3.5 h-3.5" />
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Real-time SVI Engine Result Card */}
            {assessmentData && (
              <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6 animate-fadeIn">
                
                {/* Top Score Banner */}
                <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-100">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-500 uppercase tracking-wider font-mono">
                        Assessment ID: {assessmentData.assessment_id}
                      </span>
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-black border ${getCategoryBadge(assessmentData.risk_category)}`}>
                        {assessmentData.risk_category}
                      </span>
                      {assessmentData.hard_override_triggered && (
                        <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white font-bold text-[10px] uppercase flex items-center gap-1 animate-pulse">
                          <ShieldAlert className="w-3 h-3" />
                          <span>Hard Override</span>
                        </span>
                      )}
                    </div>
                    <h3 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                      Stress Vulnerability Score: {assessmentData.svi_score.toFixed(1)} / 100
                    </h3>
                    <p className="text-xs text-slate-600">
                      {assessmentData.explanation}
                    </p>
                  </div>

                  {/* Confidence & Trajectory Pills */}
                  <div className="flex items-center gap-3 bg-slate-50 p-3 rounded-2xl border border-slate-200 text-xs">
                    <div>
                      <span className="text-slate-400 text-[10px] block font-mono">Confidence</span>
                      <span className="font-black text-slate-800 font-mono">
                        {(assessmentData.confidence * 100).toFixed(0)}%
                      </span>
                    </div>
                    <div className="h-6 w-px bg-slate-300" />
                    <div>
                      <span className="text-slate-400 text-[10px] block font-mono">Trajectory</span>
                      <span className={`font-black flex items-center gap-1 ${
                        assessmentData.direction === 'ESCALATING' ? 'text-rose-600' :
                        assessmentData.direction === 'WORSENING' ? 'text-amber-600' :
                        assessmentData.direction === 'IMPROVING' ? 'text-emerald-600' : 'text-slate-700'
                      }`}>
                        <TrendingUp className="w-3.5 h-3.5" />
                        <span>{assessmentData.direction}</span>
                      </span>
                    </div>
                  </div>
                </div>

                {/* 10 Dimensions Breakdown Grid */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                      <Scale className="w-3.5 h-3.5 text-teal-700" />
                      <span>10 Multi-Dimensional Risk Weights</span>
                    </h4>
                    <span className="text-[11px] text-slate-400 font-mono">0 to 100 Normalized</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                    {assessmentData.dimensions.map((dim, idx) => (
                      <div key={idx} className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1.5">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold text-slate-800 truncate" title={dim.dimension_name}>
                            {dim.dimension_name.replace(/_/g, ' ')}
                          </span>
                          <span className="font-mono text-teal-800 font-bold">
                            {dim.score.toFixed(0)}
                          </span>
                        </div>
                        <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              dim.score >= 75 ? 'bg-rose-600' :
                              dim.score >= 50 ? 'bg-amber-500' :
                              dim.score >= 25 ? 'bg-blue-500' : 'bg-emerald-500'
                            }`}
                            style={{ width: `${dim.score}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                          <span>Weight: {(dim.weight * 100).toFixed(0)}%</span>
                          <span>{dim.source}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Evidence & Action Pathways */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
                  <div className="space-y-3">
                    <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-teal-700" />
                      <span>Traceable Evidence Factors</span>
                    </h4>
                    <div className="space-y-2">
                      {assessmentData.evidences.map((ev, i) => (
                        <div key={i} className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-slate-900">{ev.factor_name}</span>
                            <span className="font-mono text-[10px] text-teal-800 bg-teal-50 px-1.5 py-0.5 rounded border border-teal-200">
                              {ev.dimension_name}
                            </span>
                          </div>
                          <p className="text-slate-600">{ev.evidence_text}</p>
                          {ev.quote && (
                            <p className="italic text-slate-500 border-l-2 border-teal-500 pl-2">
                              &quot;{ev.quote}&quot;
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-teal-700" />
                      <span>Recommended Support Pathways</span>
                    </h4>
                    <div className="space-y-2">
                      {assessmentData.recommendations.map((rec, i) => (
                        <div key={i} className="p-3 bg-teal-50/50 rounded-xl border border-teal-200 space-y-1 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-teal-950 flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5 text-teal-700" />
                              <span>{rec.recommendation_type.replace(/_/g, ' ')}</span>
                            </span>
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-white border border-teal-300 text-teal-800">
                              {rec.priority} Priority
                            </span>
                          </div>
                          <p className="text-slate-700">{rec.rationale}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="p-3 bg-slate-100 rounded-xl text-[11px] text-slate-500 text-center font-medium">
                  {assessmentData.disclaimer}
                </div>

              </div>
            )}
          </div>
        )}

        {/* ---------------------------------------------------- */}
        {/* MODE 3: 8-STEP CROSS-CHANNEL MASTER JOURNEY (REQ 59, 60, 61) */}
        {/* ---------------------------------------------------- */}
        {demoMode === 'OMNICHANNEL_CONTINUITY' && (
          <div className="space-y-6 animate-fadeIn">
            
            {/* Top Case Identity & Progress Bar */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold bg-teal-100 text-teal-800 px-2.5 py-1 rounded-full">
                      CASE ID: SAATHI-IND-2026-0001042
                    </span>
                    <span className="text-xs font-bold text-slate-500">
                      Victim: Sunita Devi (Dist: Hathras, UP)
                    </span>
                  </div>
                  <h2 className="text-lg font-black text-slate-900 mt-1">
                    SIH Evaluator Cross-Channel Demonstration: No Repeated Assessment
                  </h2>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setOmniStep(Math.max(1, omniStep - 1))}
                    disabled={omniStep === 1}
                    className="px-3 py-1.5 rounded-xl text-xs font-bold border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                  >
                    Previous Step
                  </button>
                  <span className="text-xs font-mono font-black text-teal-800 bg-teal-50 px-3 py-1.5 rounded-xl border border-teal-200">
                    Step {omniStep} / 8
                  </span>
                  <button
                    onClick={() => setOmniStep(Math.min(8, omniStep + 1))}
                    disabled={omniStep === 8}
                    className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-teal-700 text-white hover:bg-teal-800 disabled:opacity-40 cursor-pointer shadow-xs"
                  >
                    Next Step →
                  </button>
                </div>
              </div>

              {/* 8-Step Breadcrumb Bar */}
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 pt-1">
                {[
                  { num: 1, label: 'Web Intake', channel: 'WEB' },
                  { num: 2, label: 'Midway Exit', channel: 'CACHE' },
                  { num: 3, label: 'IVRS Call', channel: '14566' },
                  { num: 4, label: 'Say "Continue"', channel: 'SPEECH' },
                  { num: 5, label: 'Resume State', channel: 'HPI' },
                  { num: 6, label: 'Voice Threat', channel: 'AI-ASR' },
                  { num: 7, label: 'SVI Updates', channel: 'ENGINE' },
                  { num: 8, label: 'Counsellor Alert', channel: 'DASHBOARD' },
                ].map((s) => (
                  <button
                    key={s.num}
                    onClick={() => setOmniStep(s.num)}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      omniStep === s.num
                        ? 'bg-teal-700 text-white border-teal-700 shadow-sm'
                        : omniStep > s.num
                        ? 'bg-teal-50 text-teal-900 border-teal-200'
                        : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono font-bold mb-0.5">
                      <span>STEP 0{s.num}</span>
                      <span>{s.channel}</span>
                    </div>
                    <span className="text-xs font-bold block truncate">{s.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Current Step Interactive Demonstration Card */}
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-md space-y-6">
              
              {/* Step 1 */}
              {omniStep === 1 && (
                <div className="space-y-4 animate-fadeIn">
                  <div className="flex items-center gap-2">
                    <span className="p-2 rounded-xl bg-teal-50 text-teal-700"><Globe className="w-5 h-5" /></span>
                    <div>
                      <span className="text-xs font-bold text-teal-700 uppercase tracking-wider">Step 1: Web Application Intake</span>
                      <h3 className="text-xl font-black text-slate-900">Victim Begins Intake in Hindi (Completes 40%)</h3>
                    </div>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    Complainant Sunita Devi opens the SAATHI Web Portal on a shared village kiosk. She completes Section 1 (Demographics & Informed Consent) and Section 2 (Immediate Physical Safety).
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                      <span className="font-bold text-slate-700 block">Session State on Server:</span>
                      <div className="font-mono text-slate-600 space-y-1">
                        <div>Channel: <strong>WEB</strong></div>
                        <div>Language: <strong>Hindi (hi)</strong></div>
                        <div>Completed: <strong>[GREETING, SAFETY]</strong> (40%)</div>
                        <div>Pending Section: <strong>HPI / Intimidation Assessment</strong></div>
                      </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-teal-50 border border-teal-200 space-y-2 text-xs">
                      <span className="font-bold text-teal-900 block">Active Statutory Consent:</span>
                      <p className="text-teal-800 italic">
                        &quot;Complainant granted consent for psychological triage and DLSA legal protection liaison on 2026-08-31.&quot;
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Step 2 */}
              {omniStep === 2 && (
                <div className="space-y-4 animate-fadeIn">
                  <div className="flex items-center gap-2">
                    <span className="p-2 rounded-xl bg-amber-50 text-amber-700"><Clock className="w-5 h-5" /></span>
                    <div>
                      <span className="text-xs font-bold text-amber-700 uppercase tracking-wider">Step 2: Mid-Assessment Suspension</span>
                      <h3 className="text-xl font-black text-slate-900">Victim Closes Browser Midway (State Cached Safely)</h3>
                    </div>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    Someone enters the room at the kiosk. Sunita closes the browser window for privacy. SAATHI commits an atomic snapshot into <code className="bg-slate-100 px-1 py-0.5 rounded text-teal-700 font-mono">PendingConversationState</code>.
                  </p>

                  <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs space-y-2">
                    <span className="font-bold text-amber-900 block">No Repeated Questions Guarantee:</span>
                    <p className="text-amber-800">
                      The incomplete assessment is marked as <strong>MIDWAY_SUSPENDED</strong>. The victim does NOT have to re-enter demographics, consent, or physical safety upon contacting SAATHI next time.
                    </p>
                  </div>
                </div>
              )}

              {/* Step 3 */}
              {omniStep === 3 && (
                <div className="space-y-4 animate-fadeIn">
                  <div className="flex items-center gap-2">
                    <span className="p-2 rounded-xl bg-indigo-50 text-indigo-700"><PhoneCall className="w-5 h-5" /></span>
                    <div>
                      <span className="text-xs font-bold text-indigo-700 uppercase tracking-wider">Step 3: Toll-Free IVRS Call</span>
                      <h3 className="text-xl font-black text-slate-900">Victim Dials 14566 From Feature Phone</h3>
                    </div>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    4 days later, Sunita calls NHAA Toll-Free 14566 from her mobile. The telephony gateway resolves her caller ID against the database and maps her directly to <strong>SAATHI-IND-2026-0001042</strong>.
                  </p>

                  <div className="p-4 rounded-2xl bg-slate-900 text-teal-300 font-mono text-xs space-y-2">
                    <span className="text-slate-400 block">// IVRS Incoming Call Webhook (Simulated)</span>
                    <div>&gt; Matched Case: SAATHI-IND-2026-0001042</div>
                    <div>&gt; Found Unresolved Assessment from WEB (40% complete)</div>
                    <div>&gt; Generated Vernacular Audio Prompt: &quot;Aapka pichhla session adhura hai. Jari rakhne ke liye 1 dabayein ya 'Continue' bolein.&quot;</div>
                  </div>
                </div>
              )}

              {/* Step 4 */}
              {omniStep === 4 && (
                <div className="space-y-4 animate-fadeIn">
                  <div className="flex items-center gap-2">
                    <span className="p-2 rounded-xl bg-teal-50 text-teal-700"><Smartphone className="w-5 h-5" /></span>
                    <div>
                      <span className="text-xs font-bold text-teal-700 uppercase tracking-wider">Step 4: Speech-First Recognition</span>
                      <h3 className="text-xl font-black text-slate-900">Victim Responds: &quot;Mujhe continue karna hai&quot;</h3>
                    </div>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    Instead of pressing DTMF keys, Sunita naturally speaks into the receiver. The Speech NLP engine identifies intent <code className="bg-slate-100 px-1 py-0.5 rounded text-teal-700 font-mono">CONTINUE_CASE</code> with 98% confidence.
                  </p>

                  <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-1">
                    <span className="font-bold block">✓ Vernacular NLP Intent Parsed:</span>
                    <div>Spoken Utterance: <em>&quot;Mujhe continue karna hai&quot;</em></div>
                    <div>Mapped Action: <strong>CONTINUE_ASSESSMENT (No Reset)</strong></div>
                  </div>
                </div>
              )}

              {/* Step 5 */}
              {omniStep === 5 && (
                <div className="space-y-4 animate-fadeIn">
                  <div className="flex items-center gap-2">
                    <span className="p-2 rounded-xl bg-teal-50 text-teal-700"><RefreshCw className="w-5 h-5" /></span>
                    <div>
                      <span className="text-xs font-bold text-teal-700 uppercase tracking-wider">Step 5: Seamless Midway Resumption</span>
                      <h3 className="text-xl font-black text-slate-900">System Resumes Exactly at Stage 3: HPI / Threats</h3>
                    </div>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    SAATHI skips all previously answered sections and immediately reads Question 3:
                    <br />
                    <em>&quot;Kya pichhle 24 ghante mein kisi ne aapko court mein gawahi dene se roka ya dhamkaya hai?&quot;</em>
                  </p>

                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
                    <span className="font-bold text-slate-700 block mb-1">Trauma-Informed Principle Honored:</span>
                    <p className="text-slate-600">
                      The victim did not have to re-live or re-state her traumatic background details. The interaction layer bridged the 4-day gap seamlessly across Web and Telephony channels.
                    </p>
                  </div>
                </div>
              )}

              {/* Step 6 */}
              {omniStep === 6 && (
                <div className="space-y-4 animate-fadeIn">
                  <div className="flex items-center gap-2">
                    <span className="p-2 rounded-xl bg-rose-50 text-rose-700"><ShieldAlert className="w-5 h-5" /></span>
                    <div>
                      <span className="text-xs font-bold text-rose-700 uppercase tracking-wider">Step 6: Real-Time Acoustic & Text Threat Signal</span>
                      <h3 className="text-xl font-black text-slate-900">Spoken Threat Disclosure Over Phone</h3>
                    </div>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    Sunita replies: <em>&quot;Haan kal sham 3 log hathiyar le kar aaye the aur bola agar FIR wapas nahi li toh jaan se maar denge.&quot;</em>
                  </p>

                  <div className="p-4 rounded-2xl bg-rose-50 border-2 border-rose-300 text-xs text-rose-950 space-y-2">
                    <span className="font-bold flex items-center gap-1.5 text-rose-900">
                      <AlertTriangle className="w-4 h-4 text-rose-600" />
                      <span>Extracted Semantic & Acoustic Indicators:</span>
                    </span>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <span className="px-2 py-0.5 bg-rose-200 text-rose-900 rounded font-bold">recent_threat (FIR coercion)</span>
                      <span className="px-2 py-0.5 bg-rose-200 text-rose-900 rounded font-bold">weapons_involved</span>
                      <span className="px-2 py-0.5 bg-rose-200 text-rose-900 rounded font-bold">witness_intimidation</span>
                      <span className="px-2 py-0.5 bg-rose-200 text-rose-900 rounded font-bold">high_vocal_tremor</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Step 7 */}
              {omniStep === 7 && (
                <div className="space-y-4 animate-fadeIn">
                  <div className="flex items-center gap-2">
                    <span className="p-2 rounded-xl bg-indigo-50 text-indigo-700"><TrendingUp className="w-5 h-5" /></span>
                    <div>
                      <span className="text-xs font-bold text-indigo-700 uppercase tracking-wider">Step 7: Dynamic SVI Engine Recalculation</span>
                      <h3 className="text-xl font-black text-slate-900">SVI Score Escalates Dynamically (24.0 → 78.5)</h3>
                    </div>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    As required by Requirement 60, multi-channel interactions automatically recalculate the longitudinal Vulnerability Index without manual data re-entry.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                      <span className="text-slate-500 font-bold">Initial Web Baseline:</span>
                      <div className="text-2xl font-black text-slate-800">24.0 / 100</div>
                      <span className="text-emerald-700 font-bold">LOW DISTRESS • ROUTINE</span>
                    </div>

                    <div className="p-4 rounded-2xl bg-rose-50 border-2 border-rose-400 text-xs space-y-1">
                      <span className="text-rose-700 font-bold">Updated Post-IVRS SVI:</span>
                      <div className="text-2xl font-black text-rose-700">78.5 / 100</div>
                      <span className="text-rose-900 font-black">CRITICAL RISK • HARD OVERRIDE</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Step 8 */}
              {omniStep === 8 && (
                <div className="space-y-4 animate-fadeIn">
                  <div className="flex items-center gap-2">
                    <span className="p-2 rounded-xl bg-emerald-50 text-emerald-700"><UserCheck className="w-5 h-5" /></span>
                    <div>
                      <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider">Step 8: Command Center Live Dispatch</span>
                      <h3 className="text-xl font-black text-slate-900">Duty Officer Alert & Human Handoff Dispatched</h3>
                    </div>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    The Command Center operations queue instantly registers an urgent <strong>P1 (Critical)</strong> action item with cross-channel timeline provenance.
                  </p>

                  <div className="p-4 rounded-2xl bg-slate-900 text-white text-xs space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                      <span className="text-teal-400 font-bold uppercase font-mono">Operations Dispatch Ticket #DISP-9021</span>
                      <span className="bg-rose-600 text-white px-2 py-0.5 rounded font-black text-[10px]">P1 CRITICAL</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono text-[11px] text-slate-300">
                      <div>Assigned: <strong>Dr. Ritu Sharma (Counsellor)</strong></div>
                      <div>Protection: <strong>DLSA Hathras Alerted</strong></div>
                      <div>Action: <strong>Police Escort & Shelter Verification</strong></div>
                    </div>
                  </div>

                  <div className="pt-2 text-center">
                    <Button
                      variant="gov"
                      onClick={() => setActiveTab('authority')}
                      rightIcon={<ArrowRight className="w-4 h-4" />}
                    >
                      View Live Command Center Dispatch Queue
                    </Button>
                  </div>
                </div>
              )}

            </div>

          </div>
        )}

      </div>
    </div>
  );
};
