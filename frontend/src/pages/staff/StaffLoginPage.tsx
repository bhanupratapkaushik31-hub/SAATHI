import React, { useState } from 'react';
import { Shield, Lock, UserCheck, Key, ArrowRight, ArrowLeft } from 'lucide-react';
import { DEMO_PROFILES } from '../../components/common/DemoLoginModal';
import type { UserSession } from '../../components/common/DemoLoginModal';

interface Props {
  onLoginSuccess: (session: UserSession) => void;
  onExitToPublic: () => void;
}

export const StaffLoginPage: React.FC<Props> = ({ onLoginSuccess, onExitToPublic }) => {
  const [selectedRole, setSelectedRole] = useState<string>('counsellor');
  const [username, setUsername] = useState<string>('counsellor');
  const [password, setPassword] = useState<string>('••••••••');

  const handleRoleChange = (roleKey: string) => {
    setSelectedRole(roleKey);
    const profile = DEMO_PROFILES[roleKey as keyof typeof DEMO_PROFILES];
    if (profile) {
      setUsername(profile.role);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const profile = DEMO_PROFILES[selectedRole as keyof typeof DEMO_PROFILES] || DEMO_PROFILES.counsellor;
    onLoginSuccess(profile);
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col justify-between p-4 sm:p-6">
      
      {/* Top Header */}
      <div className="max-w-7xl mx-auto w-full flex items-center justify-between py-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-800 flex items-center justify-center text-white font-bold shadow-md">
            <Shield className="w-5 h-5 text-teal-200" />
          </div>
          <div>
            <h1 className="font-extrabold text-lg text-white tracking-tight">
              SAATHI Staff Portal
            </h1>
            <span className="text-[11px] text-teal-400 font-mono">
              OFFICIAL GOVERNMENT DECISION SUPPORT INTERFACE
            </span>
          </div>
        </div>

        <button
          onClick={onExitToPublic}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold border border-slate-700 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Public Support</span>
        </button>
      </div>

      {/* Main Login Box */}
      <div className="max-w-md mx-auto w-full bg-slate-800/90 border border-slate-700 p-8 rounded-3xl shadow-2xl space-y-6 my-auto backdrop-blur-md">
        
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-teal-900/80 text-teal-300 flex items-center justify-center mx-auto border border-teal-700">
            <Lock className="w-7 h-7" />
          </div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Authorized Staff Access</h2>
          <p className="text-xs text-slate-400">
            Log in with your official staff credentials to access confidential case management and analytics.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          
          {/* Quick Demo Persona Selector */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-300 block">Select Authorized Role (SIH Demo):</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleRoleChange('counsellor')}
                className={`p-2.5 rounded-xl border text-xs font-bold text-left transition-all cursor-pointer ${
                  selectedRole === 'counsellor'
                    ? 'bg-teal-700 text-white border-teal-500 shadow-2xs'
                    : 'bg-slate-900 text-slate-400 border-slate-700 hover:bg-slate-700'
                }`}
              >
                1. Counsellor
              </button>

              <button
                type="button"
                onClick={() => handleRoleChange('district_officer')}
                className={`p-2.5 rounded-xl border text-xs font-bold text-left transition-all cursor-pointer ${
                  selectedRole === 'district_officer'
                    ? 'bg-teal-700 text-white border-teal-500 shadow-2xs'
                    : 'bg-slate-900 text-slate-400 border-slate-700 hover:bg-slate-700'
                }`}
              >
                2. District Officer
              </button>

              <button
                type="button"
                onClick={() => handleRoleChange('state_officer')}
                className={`p-2.5 rounded-xl border text-xs font-bold text-left transition-all cursor-pointer ${
                  selectedRole === 'state_officer'
                    ? 'bg-teal-700 text-white border-teal-500 shadow-2xs'
                    : 'bg-slate-900 text-slate-400 border-slate-700 hover:bg-slate-700'
                }`}
              >
                3. State Authority
              </button>

              <button
                type="button"
                onClick={() => handleRoleChange('national_admin')}
                className={`p-2.5 rounded-xl border text-xs font-bold text-left transition-all cursor-pointer ${
                  selectedRole === 'national_admin'
                    ? 'bg-teal-700 text-white border-teal-500 shadow-2xs'
                    : 'bg-slate-900 text-slate-400 border-slate-700 hover:bg-slate-700'
                }`}
              >
                4. National Admin
              </button>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-400">Staff Identifier / ID</label>
            <div className="relative">
              <UserCheck className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs font-mono outline-none focus:border-teal-500"
                required
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-400">Security Password</label>
            <div className="relative">
              <Key className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs font-mono outline-none focus:border-teal-500"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg cursor-pointer transition-all hover:scale-[1.01]"
          >
            <span>Authenticate Staff Session</span>
            <ArrowRight className="w-4 h-4" />
          </button>

        </form>

        <div className="text-[11px] text-slate-400 text-center bg-slate-900/60 p-3 rounded-xl border border-slate-700/60 leading-relaxed">
          🔒 <strong>RESTRICTED ACCESS:</strong> All personnel logins are audit-logged under National Atrocity Prevention Security Protocol.
        </div>

      </div>

      {/* Footer */}
      <div className="max-w-7xl mx-auto w-full text-center text-[11px] text-slate-500 py-2">
        SAATHI Government Staff Portal • SIH 2024 Problem Statement 26094 • Closed-Loop Decision Platform
      </div>

    </div>
  );
};
