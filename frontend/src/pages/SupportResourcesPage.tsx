import React from 'react';
import { PhoneCall, Shield, HeartPulse, ExternalLink, ArrowLeft, Landmark } from 'lucide-react';
import { Button } from '../components/common/Button';

interface SupportResourcesPageProps {
  setActiveTab: (tab: string) => void;
  onOpenEmergency: () => void;
}

export const SupportResourcesPage: React.FC<SupportResourcesPageProps> = ({
  setActiveTab,
  onOpenEmergency
}) => {
  const resourceCategories = [
    {
      title: 'Free Legal Aid & Representation',
      icon: Landmark,
      color: 'bg-teal-50 text-teal-800 border-teal-200',
      items: [
        {
          name: 'National Legal Services Authority (NALSA)',
          desc: 'Free statutory legal representation for victims belonging to Scheduled Castes and Scheduled Tribes under Section 12 of the Legal Services Authorities Act.',
          contact: 'National Toll-Free: 15100',
          link: 'https://nalsa.gov.in'
        },
        {
          name: 'District Legal Services Authority (DLSA) Panel Advocates',
          desc: 'Court-appointed lawyers assigned to assist complainants at Special SC/ST Sessions Courts during trial and bail hearings without any fee.',
          contact: 'District Court Compound (Every District HQ)',
          link: 'https://nalsa.gov.in/dlsa'
        }
      ]
    },
    {
      title: 'Statutory Relief & Compensation Schemes',
      icon: Shield,
      color: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      items: [
        {
          name: 'SC/ST Prevention of Atrocities Relief Schedule',
          desc: 'Statutory monetary relief ranging from ₹85,000 to ₹8,25,000 disbursed across FIR, chargesheet, and court conviction stages under PoA Rules.',
          contact: 'District Magistrate / Social Welfare Officer',
          link: 'https://socialjustice.gov.in'
        },
        {
          name: 'Interim Travel & Maintenance Allowance',
          desc: 'Victims and witnesses are entitled to government-funded daily travel, dietary allowances, and security escort during court appearances.',
          contact: 'Sub-Divisional Magistrate (SDM) Cell'
        }
      ]
    },
    {
      title: 'Trauma & Mental Health Support',
      icon: HeartPulse,
      color: 'bg-blue-50 text-blue-800 border-blue-200',
      items: [
        {
          name: 'Tele-MANAS (Mental Health Assistance Network)',
          desc: '24x7 government crisis and trauma counseling helpline staffed by clinical psychologists and trained psychiatric social workers.',
          contact: 'Toll-Free: 14416 / 1800-891-4416',
          link: 'https://telemanas.mohfw.gov.in'
        },
        {
          name: 'District Mental Health Program (DMHP)',
          desc: 'Free outpatient clinical support, trauma therapy, and sleep counseling at District Hospitals and Medical Colleges.',
          contact: 'Chief Medical Officer (CMO) Office'
        }
      ]
    },
    {
      title: 'Emergency Police & Witness Protection',
      icon: PhoneCall,
      color: 'bg-rose-50 text-rose-800 border-rose-200',
      items: [
        {
          name: 'National Helpline Against Atrocities (NHAA)',
          desc: '24x7 dedicated emergency line for reporting caste-based discrimination, violent atrocities, and intimidation under the PCR Act and PoA Act.',
          contact: 'Toll-Free Helpline: 14566',
          link: 'https://nhaa14566.dosje.gov.in'
        },
        {
          name: 'National Emergency Response Support System (ERSS)',
          desc: 'Pan-India single emergency number for immediate police patrol dispatch, ambulance, and fire services.',
          contact: 'Universal Emergency: 112'
        }
      ]
    }
  ];

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-6">
        
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <button
            onClick={() => setActiveTab('victim')}
            className="text-xs font-bold text-slate-600 hover:text-slate-900 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Support</span>
          </button>

          <Button
            variant="danger"
            size="sm"
            onClick={onOpenEmergency}
            leftIcon={<PhoneCall className="w-3.5 h-3.5 animate-pulse" />}
          >
            Emergency Responder Access
          </Button>
        </div>

        {/* Title */}
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Institutional Victim Support Resources & Schemes
          </h1>
          <p className="text-xs sm:text-sm text-slate-600">
            Authoritative information on statutory victim rights under the SC/ST (Prevention of Atrocities) Act, 1989 and government relief helplines.
          </p>
        </div>

        {/* Categories Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {resourceCategories.map((cat, idx) => {
            const Icon = cat.icon;
            return (
              <div key={idx} className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
                <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
                  <div className={`p-2.5 rounded-xl border ${cat.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h2 className="text-base font-bold text-slate-900">
                    {cat.title}
                  </h2>
                </div>

                <div className="space-y-3">
                  {cat.items.map((item, iIdx) => (
                    <div key={iIdx} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <strong className="text-xs font-bold text-slate-900">{item.name}</strong>
                        {item.link && (
                          <a
                            href={item.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[11px] text-teal-700 hover:underline inline-flex items-center gap-0.5"
                          >
                            <span>Official Portal</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {item.desc}
                      </p>
                      <div className="pt-1 text-[11px] font-semibold text-teal-800">
                        📞 {item.contact}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

      </div>
    </div>
  );
};
