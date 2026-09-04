import React from 'react';
import { Shield, Users, Building, Landmark, Globe, Check, X } from 'lucide-react';
import { Button } from './Button';

export type DemoRole = 'victim' | 'counsellor' | 'district_officer' | 'state_officer' | 'national_admin';

export interface UserSession {
  role: DemoRole;
  name: string;
  designation: string;
  jurisdiction: string;
  badgeId: string;
}

interface DemoLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentRole: DemoRole;
  onSelectRole: (session: UserSession) => void;
}

export const DEMO_PROFILES: Record<DemoRole, UserSession> = {
  victim: {
    role: 'victim',
    name: 'Complainant R. Kumar (Anonymized)',
    designation: 'Citizen / Monitored Complainant',
    jurisdiction: 'Varanasi, Uttar Pradesh',
    badgeId: 'NHAA-14566-2024-0004'
  },
  counsellor: {
    role: 'counsellor',
    name: 'Dr. Sunita Sharma',
    designation: 'Senior Clinical Trauma Counsellor',
    jurisdiction: 'District Mental Health Unit, Varanasi',
    badgeId: 'COUNSELLOR-UP-0412'
  },
  district_officer: {
    role: 'district_officer',
    name: 'Shri Arvind Patel, IAS',
    designation: 'District Magistrate & PoA Protection Authority',
    jurisdiction: 'District Varanasi',
    badgeId: 'OFFICER-DM-VARANASI'
  },
  state_officer: {
    role: 'state_officer',
    name: 'Smt. Kavita Rao, IPS',
    designation: 'State Director, SC/ST Protection & Human Rights Cell',
    jurisdiction: 'State of Uttar Pradesh (Lucknow HQ)',
    badgeId: 'STATE-DIR-UP-008'
  },
  national_admin: {
    role: 'national_admin',
    name: 'Dr. Rajesh Verma',
    designation: 'National Operations Director, NHAA 14566',
    jurisdiction: 'Ministry of Social Justice & Empowerment, New Delhi',
    badgeId: 'NAT-ADMIN-DELHI-001'
  }
};

export const DemoLoginModal: React.FC<DemoLoginModalProps> = ({
  isOpen,
  onClose,
  currentRole,
  onSelectRole
}) => {
  if (!isOpen) return null;

  const rolesList: Array<{
    role: DemoRole;
    title: string;
    description: string;
    icon: any;
    color: string;
  }> = [
    {
      role: 'victim',
      title: 'Victim / Complainant Access',
      description: 'Trauma-informed voice/text check-in, consent review, case tracking, emergency help.',
      icon: Shield,
      color: 'bg-emerald-100 text-emerald-800 border-emerald-300'
    },
    {
      role: 'counsellor',
      title: 'Trauma Counsellor Desk',
      description: 'Longitudinal distress trajectory, the 4 Explainability Pillars, session logging & reassessment.',
      icon: Users,
      color: 'bg-teal-100 text-teal-800 border-teal-300'
    },
    {
      role: 'district_officer',
      title: 'District Protection Authority (Varanasi)',
      description: 'District analytics, multi-agency intervention queue, SLA compliance, witness protection.',
      icon: Building,
      color: 'bg-blue-100 text-blue-800 border-blue-300'
    },
    {
      role: 'state_officer',
      title: 'State Authority Director (Uttar Pradesh)',
      description: 'State-wide district rankings, resource allocation, aggregate distress trends across 75 districts.',
      icon: Landmark,
      color: 'bg-purple-100 text-purple-800 border-purple-300'
    },
    {
      role: 'national_admin',
      title: 'National Command Center (All India)',
      description: 'National overview, India heat map, demand forecasting, tamper-evident audit logs.',
      icon: Globe,
      color: 'bg-amber-100 text-amber-800 border-amber-300'
    }
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-2xl w-full overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        
        {/* Header */}
        <div className="bg-slate-900 text-white p-6 flex items-start justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-teal-500/20 text-teal-300 text-[11px] font-semibold uppercase tracking-wider mb-2">
              <span>Prototype Access Center</span>
            </div>
            <h2 className="text-xl font-extrabold tracking-tight">
              Switch Demonstration Persona
            </h2>
            <p className="text-xs text-slate-300 mt-1">
              Select an authorized government official or citizen persona to test role-specific dashboards and permissions.
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Roles List */}
        <div className="p-6 space-y-3 max-h-[65vh] overflow-y-auto">
          {rolesList.map(item => {
            const Icon = item.icon;
            const isSelected = currentRole === item.role;
            const profile = DEMO_PROFILES[item.role];

            return (
              <div
                key={item.role}
                onClick={() => {
                  onSelectRole(profile);
                  onClose();
                }}
                className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-start gap-4 ${
                  isSelected
                    ? 'border-teal-600 bg-teal-50/40 shadow-xs'
                    : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <div className={`p-2.5 rounded-xl border ${item.color} mt-0.5`}>
                  <Icon className="w-5 h-5" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900">
                      {item.title}
                    </h3>
                    {isSelected && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-teal-700 text-white text-[10px] font-bold">
                        <Check className="w-3 h-3" />
                        <span>Active Role</span>
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {item.description}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] font-medium text-slate-600">
                    <span className="px-2 py-0.5 bg-slate-100 rounded border border-slate-200">
                      👤 {profile.name}
                    </span>
                    <span className="px-2 py-0.5 bg-slate-100 rounded border border-slate-200">
                      📍 {profile.jurisdiction}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <span className="text-[11px] text-slate-500">
            Smart India Hackathon 2024 • Prototype Authentication Mock
          </span>
          <Button variant="secondary" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>

      </div>
    </div>
  );
};
