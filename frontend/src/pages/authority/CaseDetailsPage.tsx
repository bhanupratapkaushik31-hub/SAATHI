import React, { useState, useEffect } from 'react';
import { caseService } from '../../services/caseService';
import { sviService } from '../../services/sviService';
import { monitoringService } from '../../services/monitoringService';
import type { CaseSummary, CaseDetailOut, ExplainabilityResponse } from '../../types';
import type { SVIAssessmentResult } from '../../services/sviService';
import type { EarlyWarningResult } from '../../services/monitoringService';
import { RiskBadge } from '../../components/common/RiskBadge';
import {
  FileText, CheckCircle2, ArrowRight,
  Scale, ShieldCheck, UserCheck, X,
  TrendingUp, Flame
} from 'lucide-react';
import { Button } from '../../components/common/Button';

interface CaseDetailsPageProps {
  initialCaseId?: number;
  onOpenTimeline?: (caseId: number) => void;
}

export const CaseDetailsPage: React.FC<CaseDetailsPageProps> = ({
  initialCaseId = 4,
  onOpenTimeline
}) => {
  const [cases, setCases] = useState<CaseSummary[]>([]);
  const [selectedCaseId, setSelectedCaseId] = useState<number>(initialCaseId);
  const [caseDetail, setCaseDetail] = useState<CaseDetailOut | null>(null);
  const [explanation, setExplanation] = useState<ExplainabilityResponse | null>(null);
  const [sviData, setSviData] = useState<SVIAssessmentResult | null>(null);
  const [earlyWarning, setEarlyWarning] = useState<EarlyWarningResult | null>(null);
  const [reviewModalOpen, setReviewModalOpen] = useState<boolean>(false);
  const [reviewAction, setReviewAction] = useState<'ACCEPT' | 'ADJUST_PRIORITY' | 'FLAG_REVIEW'>('ACCEPT');
  const [adjustedPriority, setAdjustedPriority] = useState<string>('HIGH');
  const [reviewNotes, setReviewNotes] = useState<string>('');
  const [isSubmittingReview, setIsSubmittingReview] = useState<boolean>(false);
  const [reviewSuccessMsg, setReviewSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    caseService.getCases().then(cs => setCases(cs));
  }, []);

  useEffect(() => {
    if (selectedCaseId) {
      caseService.getCaseDetail(selectedCaseId).then(cd => setCaseDetail(cd));
      caseService.getCaseExplanation(selectedCaseId).then(ex => setExplanation(ex));
      sviService.getLatestSVI(selectedCaseId).then(sv => setSviData(sv));
      monitoringService.getEarlyWarning(selectedCaseId).then(ew => setEarlyWarning(ew));
    }
  }, [selectedCaseId]);

  const handleSubmitReview = async () => {
    if (!sviData) return;
    setIsSubmittingReview(true);
    try {
      await sviService.submitHumanReview(sviData.assessment_id, {
        action: reviewAction,
        reviewer_name: 'Authorized District Counsellor',
        reviewer_role: 'DISTRICT_COUNSELLOR',
        adjusted_risk_level: reviewAction === 'ADJUST_PRIORITY' ? adjustedPriority : undefined,
        professional_notes: reviewNotes || 'Professional caseworker verification completed.'
      });
      setReviewSuccessMsg('Review recorded successfully without modifying original AI calculation.');
      setReviewModalOpen(false);
      // Refresh SVI data
      sviService.getLatestSVI(selectedCaseId).then(sv => setSviData(sv));
      setTimeout(() => setReviewSuccessMsg(null), 5000);
    } finally {
      setIsSubmittingReview(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Case Switcher Bar */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 bg-teal-50 text-teal-800 rounded-xl">
              <FileText className="w-5 h-5" />
            </span>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Authorized Case Dossier & SVI Assessment
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Comprehensive case intelligence, 10-dimensional SVI signals, and verified human review records.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-600">Select Case:</span>
          <select
            value={selectedCaseId}
            onChange={(e) => setSelectedCaseId(Number(e.target.value))}
            className="text-xs font-mono font-bold bg-slate-100 border border-slate-300 rounded-xl px-3 py-2 text-slate-900 outline-none cursor-pointer"
          >
            {cases.map(c => (
              <option key={c.id} value={c.id}>
                {c.case_number} • {c.district} ({c.latest_risk})
              </option>
            ))}
          </select>
        </div>
      </div>

      {reviewSuccessMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-300 rounded-2xl flex items-center gap-2 text-xs font-semibold text-emerald-900">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{reviewSuccessMsg}</span>
        </div>
      )}

      {caseDetail && (
        <div className="space-y-6">
          
          {/* Header Banner */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-base font-extrabold text-slate-900">
                    {caseDetail.case_number}
                  </span>
                  <span className="text-xs font-mono text-slate-400">
                    Ref: {caseDetail.nhaa_reference_id}
                  </span>
                </div>
                <h2 className="text-sm font-bold text-slate-700">
                  {caseDetail.anonymized_name} • {caseDetail.district}, {caseDetail.state}
                </h2>
                <p className="text-xs text-slate-500">
                  Incident: {caseDetail.incident_type}
                </p>
              </div>

              <div className="flex flex-col items-end gap-2">
                <div className="flex flex-wrap items-center justify-end gap-2">
                  {caseDetail.latest_risk && (
                    <RiskBadge category={caseDetail.latest_risk} score={caseDetail.latest_score} size="md" />
                  )}
                  {earlyWarning && (
                    <span className={`text-xs font-black px-2.5 py-1 rounded-full border flex items-center gap-1 ${
                      earlyWarning.early_warning_category === 'URGENT' ? 'bg-rose-50 text-rose-800 border-rose-300' :
                      earlyWarning.early_warning_category === 'ELEVATED' ? 'bg-amber-50 text-amber-800 border-amber-300' :
                      'bg-emerald-50 text-emerald-800 border-emerald-300'
                    }`}>
                      <Flame className="w-3.5 h-3.5 text-rose-600" />
                      <span>EWS {earlyWarning.early_warning_score.toFixed(0)} • {earlyWarning.early_warning_category}</span>
                    </span>
                  )}
                  {earlyWarning && (
                    <span className="text-xs font-bold px-2 py-1 rounded-lg bg-slate-900 text-white font-mono">
                      {earlyWarning.operational_priority}
                    </span>
                  )}
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setReviewModalOpen(true)}
                  leftIcon={<UserCheck className="w-3.5 h-3.5 text-teal-700" />}
                >
                  Caseworker Review
                </Button>
              </div>
            </div>

            {/* Sub-grid Overview */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">FIR Classification</span>
                <span className="font-bold text-slate-900 block mt-0.5">{caseDetail.fir_number}</span>
              </div>
              <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">Investigating Station</span>
                <span className="font-bold text-slate-900 block mt-0.5">{caseDetail.police_station}</span>
              </div>
              <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">Active Services</span>
                <span className="font-bold text-teal-800 block mt-0.5">{caseDetail.active_interventions.length} Interventions</span>
              </div>
              <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">Dossier Completeness</span>
                <span className="font-bold text-slate-900 block mt-0.5">{caseDetail.completeness_pct}% Complete</span>
              </div>
            </div>
          </div>

          {/* Upgraded SVI Engine Assessment Card */}
          {sviData && (
            <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
              
              {/* Score Header */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-bold text-teal-800 uppercase tracking-wider font-mono">
                      Stress Vulnerability Index (SVI)
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-teal-50 border border-teal-200 text-teal-900">
                      {sviData.model_version}
                    </span>
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                    Distress Vulnerability Score: {sviData.svi_score.toFixed(1)} / 100
                  </h3>
                  <p className="text-xs text-slate-500 italic mt-0.5">
                    AI-assisted screening — human review required. Does not constitute a clinical diagnosis.
                  </p>
                </div>

                <div className="flex items-center gap-3 bg-slate-50 p-3 rounded-2xl border border-slate-200 text-xs">
                  <div>
                    <span className="text-slate-400 text-[10px] block font-mono">Confidence</span>
                    <span className="font-black text-slate-800 font-mono">
                      {(sviData.confidence * 100).toFixed(0)}%
                    </span>
                  </div>
                  <div className="h-6 w-px bg-slate-300" />
                  <div>
                    <span className="text-slate-400 text-[10px] block font-mono">Trend</span>
                    <span className="font-black text-teal-800 flex items-center gap-1">
                      <TrendingUp className="w-3.5 h-3.5" />
                      <span>{sviData.direction}</span>
                    </span>
                  </div>
                </div>
              </div>

              {/* 10 Dimension Breakdown */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                    <Scale className="w-3.5 h-3.5 text-teal-700" />
                    <span>10 Multi-Dimensional Risk Factors</span>
                  </h4>
                  <span className="text-[11px] text-slate-400 font-mono">Subscores (0–100)</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                  {sviData.dimensions.map((dim, idx) => (
                    <div key={idx} className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1">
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
                      <span className="text-[10px] text-slate-400 block font-mono">
                        Weight: {(dim.weight * 100).toFixed(0)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Evidence & Action Recommendations */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-teal-700" />
                    <span>Verifiable Evidence Records</span>
                  </h4>
                  <div className="space-y-2">
                    {sviData.evidences.map((ev, i) => (
                      <div key={i} className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1 text-xs">
                        <span className="font-bold text-slate-900 block">{ev.factor_name}</span>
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
                    <span>Recommended Support Priority</span>
                  </h4>
                  <div className="space-y-2">
                    {sviData.recommendations.map((rec, i) => (
                      <div key={i} className="p-3 bg-teal-50/50 rounded-xl border border-teal-200 space-y-1 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-teal-950">
                            {rec.recommendation_type.replace(/_/g, ' ')}
                          </span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-white border border-teal-300 text-teal-800">
                            {rec.priority}
                          </span>
                        </div>
                        <p className="text-slate-700">{rec.rationale}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* Voice Statements / Verbatim transcripts */}
          {explanation && explanation.what_was_heard && (
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-sm font-bold text-slate-900">
                  Grounded Voice Statements & Verbatim Utterances
                </h3>
                <span className="text-xs text-slate-400 font-mono">ASR Transcripts</span>
              </div>

              <div className="space-y-3">
                {explanation.what_was_heard.map((h, idx) => (
                  <div key={idx} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-800">
                        {h.indicator} ({h.domain})
                      </span>
                      <span className="font-mono text-[11px] text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                        {h.confidence} • {h.timestamp}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-slate-900 italic">
                      {h.quote}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Timeline Link */}
          {onOpenTimeline && (
            <div className="text-right">
              <Button
                variant="primary"
                size="md"
                onClick={() => onOpenTimeline(selectedCaseId)}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                View Full Longitudinal Timeline
              </Button>
            </div>
          )}

        </div>
      )}

      {/* Caseworker Review Modal */}
      {reviewModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 max-w-lg w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-teal-700" />
                <h3 className="text-base font-black text-slate-900">
                  Caseworker Verification & Priority Adjustment
                </h3>
              </div>
              <button
                onClick={() => setReviewModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Review Action:</label>
                <select
                  value={reviewAction}
                  onChange={(e) => setReviewAction(e.target.value as any)}
                  className="w-full bg-slate-100 border border-slate-300 rounded-xl p-2.5 font-semibold text-slate-900 outline-none"
                >
                  <option value="ACCEPT">Accept Assessment As-Is</option>
                  <option value="ADJUST_PRIORITY">Adjust Priority / Subscore</option>
                  <option value="FLAG_REVIEW">Flag for Multi-Agency Case Conference</option>
                </select>
              </div>

              {reviewAction === 'ADJUST_PRIORITY' && (
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Adjusted Risk Level:</label>
                  <select
                    value={adjustedPriority}
                    onChange={(e) => setAdjustedPriority(e.target.value)}
                    className="w-full bg-slate-100 border border-slate-300 rounded-xl p-2.5 font-semibold text-slate-900 outline-none"
                  >
                    <option value="LOW">LOW (0–24)</option>
                    <option value="MODERATE">MODERATE (25–49)</option>
                    <option value="HIGH">HIGH (50–74)</option>
                    <option value="CRITICAL">CRITICAL (75–100)</option>
                  </select>
                </div>
              )}

              <div>
                <label className="font-bold text-slate-700 block mb-1">Professional Notes & Justification:</label>
                <textarea
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  placeholder="Enter clinical or protective justification (e.g. complainant reports improved sleep following DLSA lawyer consultation)..."
                  rows={4}
                  className="w-full bg-slate-100 border border-slate-300 rounded-xl p-2.5 text-slate-900 outline-none"
                />
              </div>

              <div className="p-2.5 bg-amber-50 rounded-xl border border-amber-200 text-amber-900 text-[11px]">
                Note: Overrides are audited with reviewer credentials and do not delete the original AI baseline.
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setReviewModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleSubmitReview}
                isLoading={isSubmittingReview}
              >
                Save Review
              </Button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
