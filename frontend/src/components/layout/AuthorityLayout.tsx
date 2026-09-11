import React from 'react';
import {
  Bell, FileText, Activity,
  HeartHandshake, Building, Landmark, Globe, Shield,
  Search, Users, ArrowLeft, LogOut, Sparkles
} from 'lucide-react';
import { NotificationBell } from '../common/NotificationBell';
import type { UserSession } from '../common/DemoLoginModal';

interface AuthorityLayoutProps {
  currentSubTab: string;
  setCurrentSubTab: (tab: string) => void;
  userSession: UserSession;
  onOpenRoleSwitcher: () => void;
  onOpenSearch: () => void;
  onExitToPublic: () => void;
  children: React.ReactNode;
}

export const AuthorityLayout: React.FC<AuthorityLayoutProps> = ({
  currentSubTab,
  setCurrentSubTab,
  userSession,
  onOpenRoleSwitcher,
  onOpenSearch,
  onExitToPublic,
  children
}) => {
  const navItems = [
    { id: 'overview', label: 'Counsellor Desk', icon: Users, badge: 'Active Triage' },
    { id: 'demo', label: 'SIH Evaluator Demo Center', icon: Sparkles, count: undefined },
    { id: 'alerts', label: 'Live Priority Alerts', icon: Bell, count: 2 },
    { id: 'cases', label: 'Monitored Cases', icon: FileText },
    { id: 'timeline', label: 'Dynamic Distress Timeline', icon: Activity },
    { id: 'interventions', label: 'Interventions Queue', icon: HeartHandshake, count: 4 },
    { id: 'district', label: 'District Analytics', icon: Building },
    { id: 'state', label: 'State Overview (UP)', icon: Landmark },
    { id: 'national', label: 'National Command Center', icon: Globe },
    { id: 'reports', label: 'Reports & Export', icon: FileText },
    { id: 'admin', label: 'Audit Logs & Permissions', icon: Shield }
  ];

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-100 text-slate-900 font-sans">
      
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-slate-900 text-slate-300 flex-shrink-0 flex flex-col border-r border-slate-800">
        
        {/* Authority Branding Header */}
        <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-teal-800 flex items-center justify-center text-white">
              <Shield className="w-4 h-4 text-teal-200" />
            </div>
            <div>
              <strong className="text-sm text-white block tracking-tight font-extrabold">
                SAATHI Authority
              </strong>
              <span className="text-[10px] text-slate-400 font-mono">
                NHAA 14566 Gateway
              </span>
            </div>
          </div>

          <button
            onClick={onExitToPublic}
            title="Return to Public Website"
            className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 text-xs flex items-center gap-1 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="p-3 space-y-1 flex-1 overflow-y-auto text-xs font-semibold">
          {navItems.map(item => {
            const Icon = item.icon;
            const isActive = currentSubTab === item.id;

            return (
              <button
                key={item.id}
                onClick={() => setCurrentSubTab(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-all cursor-pointer ${
                  isActive
                    ? 'bg-teal-700 text-white shadow-xs font-bold'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </div>

                {item.count && (
                  <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                    isActive ? 'bg-white text-teal-900' : 'bg-rose-600 text-white'
                  }`}>
                    {item.count}
                  </span>
                )}
                {item.badge && !item.count && (
                  <span className={`px-1.5 py-0.5 rounded text-[9px] uppercase font-bold ${
                    isActive ? 'bg-teal-800 text-teal-200' : 'bg-slate-800 text-slate-400'
                  }`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Officer Active Profile Badge */}
        <div className="p-3 bg-slate-950 border-t border-slate-800">
          <div
            onClick={onOpenRoleSwitcher}
            className="p-2.5 rounded-xl bg-slate-900 hover:bg-slate-850 border border-slate-800 cursor-pointer transition-colors flex items-center justify-between gap-2"
          >
            <div className="min-w-0">
              <span className="text-[10px] text-teal-400 uppercase font-mono block">Active Persona:</span>
              <strong className="text-xs text-white block truncate">{userSession.name}</strong>
              <span className="text-[10px] text-slate-400 block truncate">{userSession.designation}</span>
            </div>
            <span className="text-[10px] text-teal-300 underline whitespace-nowrap font-medium">Switch</span>
          </div>
        </div>

      </aside>

      {/* Main Authority Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* Authority Top Navigation Bar */}
        <header className="bg-white border-b border-slate-200 px-6 py-3 flex items-center justify-between gap-4 sticky top-0 z-30 shadow-2xs">
          
          {/* Quick Search Launcher */}
          <div className="flex-1 max-w-md">
            <button
              onClick={onOpenSearch}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-150 border border-slate-200 text-xs text-slate-500 cursor-pointer transition-colors"
            >
              <Search className="w-4 h-4 text-slate-400" />
              <span>Search Case ID, District, or Status (Ctrl + K)...</span>
            </button>
          </div>

          {/* Action Tools */}
          <div className="flex items-center gap-3">
            <NotificationBell />

            <div className="h-6 w-px bg-slate-200 hidden sm:block" />

            <div className="hidden sm:flex items-center gap-2 text-xs">
              <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block animate-pulse" />
              <span className="font-mono text-slate-600">SLA Watch: OPTIMAL</span>
            </div>

            <button
              onClick={onExitToPublic}
              className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg hover:bg-slate-50 flex items-center gap-1 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Public Portal</span>
            </button>
          </div>

        </header>

        {/* Content View */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
          {children}
        </main>

      </div>

    </div>
  );
};
