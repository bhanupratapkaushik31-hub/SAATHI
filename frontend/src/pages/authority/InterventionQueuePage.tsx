import React, { useState, useEffect } from 'react';
import { interventionService } from '../../services/interventionService';
import type { ExtendedIntervention } from '../../mock/mockInterventions';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Button } from '../../components/common/Button';
import {
  HeartHandshake, Clock, ArrowUpRight, Filter, X
} from 'lucide-react';

export const InterventionQueuePage: React.FC = () => {
  const [interventions, setInterventions] = useState<ExtendedIntervention[]>([]);
  const [selectedType, setSelectedType] = useState<string>('ALL');
  const [activeModal, setActiveModal] = useState<{
    type: 'ASSIGN' | 'RESOLVE' | 'ESCALATE' | null;
    intervention: ExtendedIntervention | null;
  }>({ type: null, intervention: null });

  const [assignOfficerInput, setAssignOfficerInput] = useState<string>('');
  const [resolveNotesInput, setResolveNotesInput] = useState<string>('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const data = await interventionService.getInterventions();
    setInterventions(data);
  };

  const handleAssign = async () => {
    if (!activeModal.intervention || !assignOfficerInput.trim()) return;
    await interventionService.assignIntervention(
      activeModal.intervention.id,
      assignOfficerInput.trim()
    );
    setActiveModal({ type: null, intervention: null });
    setAssignOfficerInput('');
    loadData();
  };

  const handleResolve = async () => {
    if (!activeModal.intervention) return;
    await interventionService.updateInterventionStatus(
      activeModal.intervention.id,
      'RESOLVED',
      resolveNotesInput || 'Support intervention completed and verified with complainant.'
    );
    setActiveModal({ type: null, intervention: null });
    setResolveNotesInput('');
    loadData();
  };

  const handleEscalate = async (id: number) => {
    await interventionService.updateInterventionStatus(
      id,
      'ESCALATED',
      'Escalated to District Magistrate and SP City due to imminent protection concern.'
    );
    loadData();
  };

  const filtered = interventions.filter(i => {
    if (selectedType === 'ALL') return true;
    return i.support_type === selectedType;
  });

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 bg-teal-50 text-teal-800 rounded-xl">
              <HeartHandshake className="w-5 h-5" />
            </span>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Multi-Agency Support Intervention Queue
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Dispatch, track, and verify closed-loop support across DLSA, Police Cells, Medical Officers, and Trauma Counsellors.
          </p>
        </div>

        {/* Filter by Support Type */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-600 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" />
            <span>Type:</span>
          </span>
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="text-xs font-bold bg-slate-100 border border-slate-300 rounded-xl px-3 py-2 text-slate-900 outline-none cursor-pointer"
          >
            <option value="ALL">All Support Types</option>
            <option value="SAFETY_PROTECTION">Witness Protection</option>
            <option value="COUNSELLING">Trauma Counselling</option>
            <option value="LEGAL_AID">DLSA Legal Aid</option>
            <option value="MEDICAL">Medical Support</option>
            <option value="REHABILITATION">Rehabilitation & Relief</option>
          </select>
        </div>
      </div>

      {/* Interventions Cards List */}
      <div className="space-y-4">
        {filtered.map(item => {
          const isUrgent = item.urgency_hours_remaining > 0 && item.urgency_hours_remaining <= 4;

          return (
            <div
              key={item.id}
              className={`bg-white rounded-3xl border p-6 shadow-xs space-y-4 transition-all ${
                isUrgent ? 'border-amber-300 ring-1 ring-amber-200' : 'border-slate-200'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-teal-800 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                      {item.case_number}
                    </span>
                    <StatusBadge status={item.status} />
                    <span className="text-xs font-semibold text-slate-500">
                      {item.district}
                    </span>
                  </div>
                  <h3 className="text-sm font-extrabold text-slate-900">
                    {item.support_type.replace('_', ' ')}: {item.department}
                  </h3>
                </div>

                <div className="text-right">
                  <div className="text-xs font-mono font-bold text-slate-700 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span>Target SLA: {item.sla_target_hours}h</span>
                  </div>
                  {item.status !== 'RESOLVED' && item.urgency_hours_remaining > 0 && (
                    <span className={`text-[11px] font-bold ${isUrgent ? 'text-amber-600 animate-pulse' : 'text-slate-500'}`}>
                      {item.urgency_hours_remaining} hours remaining
                    </span>
                  )}
                </div>
              </div>

              {/* Assignment & Contact */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <span className="text-slate-400 block text-[10px] uppercase font-semibold">Assigned Officer</span>
                  <span className="font-bold text-slate-900 block mt-0.5">
                    {item.assigned_to || 'Unassigned (Awaiting Officer)'}
                  </span>
                </div>

                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <span className="text-slate-400 block text-[10px] uppercase font-semibold">Responsible Unit</span>
                  <span className="font-bold text-slate-900 block mt-0.5">
                    {item.contact_person}
                  </span>
                </div>

                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <span className="text-slate-400 block text-[10px] uppercase font-semibold">Created Timestamp</span>
                  <span className="font-mono text-slate-700 block mt-0.5">
                    {item.created_at}
                  </span>
                </div>
              </div>

              {/* Notes History */}
              {item.notes_history && item.notes_history.length > 0 && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Latest Audit Note:</span>
                  <p className="text-slate-700 italic">
                    &quot;{item.notes_history[item.notes_history.length - 1].note}&quot;
                  </p>
                </div>
              )}

              {/* Action Buttons */}
              <div className="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100">
                <div className="flex items-center gap-2">
                  {item.status !== 'RESOLVED' && (
                    <>
                      <button
                        onClick={() => setActiveModal({ type: 'ASSIGN', intervention: item })}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                      >
                        {item.assigned_to ? 'Reassign' : 'Assign Officer'}
                      </button>

                      <button
                        onClick={() => setActiveModal({ type: 'RESOLVE', intervention: item })}
                        className="px-3 py-1.5 rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-xs font-bold text-emerald-800 cursor-pointer"
                      >
                        Mark Completed
                      </button>
                    </>
                  )}
                </div>

                {item.status !== 'RESOLVED' && item.status !== 'ESCALATED' && (
                  <button
                    onClick={() => handleEscalate(item.id)}
                    className="px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-800 flex items-center gap-1 cursor-pointer"
                  >
                    <ArrowUpRight className="w-3.5 h-3.5" />
                    <span>Escalate to SP/DM</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Action Dialog / Modal */}
      {activeModal.type && activeModal.intervention && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">
                {activeModal.type === 'ASSIGN' ? 'Assign Support Officer' : 'Mark Intervention Resolved'}
              </h2>
              <button
                onClick={() => setActiveModal({ type: null, intervention: null })}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {activeModal.type === 'ASSIGN' ? (
              <div className="space-y-3 text-xs">
                <p className="text-slate-600">
                  Enter the credentialed officer or advocate name for {activeModal.intervention.case_number}:
                </p>
                <input
                  type="text"
                  value={assignOfficerInput}
                  onChange={(e) => setAssignOfficerInput(e.target.value)}
                  placeholder="e.g. Inspector R. Sharma (Witness Protection Cell)"
                  className="w-full p-3 border border-slate-300 rounded-xl outline-none font-medium text-slate-900"
                />
                <div className="flex items-center justify-end gap-2 pt-2">
                  <Button variant="secondary" size="sm" onClick={() => setActiveModal({ type: null, intervention: null })}>
                    Cancel
                  </Button>
                  <Button variant="primary" size="sm" onClick={handleAssign}>
                    Confirm Assignment
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-3 text-xs">
                <p className="text-slate-600">
                  Provide closed-loop verification notes for {activeModal.intervention.case_number}:
                </p>
                <textarea
                  rows={3}
                  value={resolveNotesInput}
                  onChange={(e) => setResolveNotesInput(e.target.value)}
                  placeholder="e.g. Counsellor completed 45-min telephonic de-escalation session. Victim confirmed presence of protective family escort."
                  className="w-full p-3 border border-slate-300 rounded-xl outline-none font-medium text-slate-900"
                />
                <div className="flex items-center justify-end gap-2 pt-2">
                  <Button variant="secondary" size="sm" onClick={() => setActiveModal({ type: null, intervention: null })}>
                    Cancel
                  </Button>
                  <Button variant="primary" size="sm" onClick={handleResolve}>
                    Resolve & Log Record
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
};
