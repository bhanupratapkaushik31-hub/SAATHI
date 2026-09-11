import React, { useState } from 'react';
import { usePatientAuth, DEMO_PATIENTS } from '../../context/PatientAuthContext';
import {
  Shield, User, Phone, MapPin, CheckCircle2,
  Lock, ArrowRight, LogIn, BellRing, PhoneCall, LogOut
} from 'lucide-react';

interface PatientAuthPageProps {
  setActiveTab: (tab: string) => void;
  onOpenEmergency?: () => void;
}

export const PatientAuthPage: React.FC<PatientAuthPageProps> = ({
  setActiveTab,
  onOpenEmergency: _onOpenEmergency
}) => {
  const {
    currentPatient,
    isAuthenticated,
    alertLogs,
    login,
    loginWithProfile,
    register,
    updateProfile,
    logout,
    triggerEmergencyAlert
  } = usePatientAuth();

  const [activeSubTab, setActiveSubTab] = useState<'login' | 'register' | 'emergency-status'>(
    isAuthenticated ? 'emergency-status' : 'login'
  );

  // Login form state
  const [loginPhone, setLoginPhone] = useState<string>('');
  const [loginOtp, setLoginOtp] = useState<string>('14566');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [loginSuccessNotice, setLoginSuccessNotice] = useState<string | null>(null);

  // Register / Edit form state
  const [formData, setFormData] = useState({
    fullName: currentPatient?.fullName || '',
    phoneNumber: currentPatient?.phoneNumber || '',
    email: currentPatient?.email || '',
    age: currentPatient?.age || '26',
    gender: currentPatient?.gender || 'Prefer not to say',
    state: currentPatient?.state || 'Uttar Pradesh',
    district: currentPatient?.district || 'Varanasi',
    address: currentPatient?.address || '',
    preferredContactMode: currentPatient?.preferredContactMode || 'WHATSAPP',
    preferredLanguage: currentPatient?.preferredLanguage || 'hi',
    emergencyName: currentPatient?.emergencyContact?.name || '',
    emergencyRelationship: currentPatient?.emergencyContact?.relationship || 'Parent',
    emergencyPhone: currentPatient?.emergencyContact?.phone || '',
    secondaryEmergencyName: currentPatient?.secondaryEmergencyContact?.name || '',
    secondaryEmergencyPhone: currentPatient?.secondaryEmergencyContact?.phone || '',
    autoAlert: currentPatient?.autoAlertEmergencyContact ?? true
  });

  // Re-sync form fields if patient profile updates (e.g. from voice check-in or login)
  React.useEffect(() => {
    if (currentPatient) {
      setFormData({
        fullName: currentPatient.fullName || '',
        phoneNumber: currentPatient.phoneNumber || '',
        email: currentPatient.email || '',
        age: currentPatient.age || '26',
        gender: currentPatient.gender || 'Prefer not to say',
        state: currentPatient.state || 'Uttar Pradesh',
        district: currentPatient.district || 'Varanasi',
        address: currentPatient.address || '',
        preferredContactMode: currentPatient.preferredContactMode || 'WHATSAPP',
        preferredLanguage: currentPatient.preferredLanguage || 'hi',
        emergencyName: currentPatient.emergencyContact?.name || '',
        emergencyRelationship: currentPatient.emergencyContact?.relationship || 'Parent',
        emergencyPhone: currentPatient.emergencyContact?.phone || '',
        secondaryEmergencyName: currentPatient.secondaryEmergencyContact?.name || '',
        secondaryEmergencyPhone: currentPatient.secondaryEmergencyContact?.phone || '',
        autoAlert: currentPatient.autoAlertEmergencyContact ?? true
      });
    }
  }, [currentPatient?.id, currentPatient?.fullName, currentPatient?.phoneNumber]);

  const [testAlertTriggering, setTestAlertTriggering] = useState<boolean>(false);
  const [alertSuccessMsg, setAlertSuccessMsg] = useState<string | null>(null);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginPhone.trim()) return;
    setIsSubmitting(true);
    await login(loginPhone, loginOtp);
    setIsSubmitting(false);
    setLoginSuccessNotice('Logged in successfully! Your emergency profile is now active.');
    setActiveSubTab('emergency-status');
    setTimeout(() => setLoginSuccessNotice(null), 3000);
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fullName.trim() || !formData.phoneNumber.trim() || !formData.emergencyPhone.trim()) {
      alert('Please fill in your Name, Phone Number, and Primary Emergency Contact Phone.');
      return;
    }

    setIsSubmitting(true);
    const profilePayload: any = {
      fullName: formData.fullName,
      phoneNumber: formData.phoneNumber,
      email: formData.email,
      age: formData.age,
      gender: formData.gender,
      state: formData.state,
      district: formData.district,
      address: formData.address,
      preferredContactMode: formData.preferredContactMode as any,
      preferredLanguage: formData.preferredLanguage,
      emergencyContact: {
        name: formData.emergencyName || 'Emergency Contact',
        relationship: formData.emergencyRelationship,
        phone: formData.emergencyPhone
      },
      secondaryEmergencyContact: formData.secondaryEmergencyName ? {
        name: formData.secondaryEmergencyName,
        relationship: 'Secondary Support',
        phone: formData.secondaryEmergencyPhone
      } : undefined,
      autoAlertEmergencyContact: formData.autoAlert
    };

    if (currentPatient?.hasCalculatedScore) {
      profilePayload.hasCalculatedScore = currentPatient.hasCalculatedScore;
      profilePayload.latestConditionScore = currentPatient.latestConditionScore;
      profilePayload.latestRiskLevel = currentPatient.latestRiskLevel;
      profilePayload.assessmentSource = currentPatient.assessmentSource;
      profilePayload.assessmentTimestamp = currentPatient.assessmentTimestamp;
      profilePayload.conditionBreakdown = currentPatient.conditionBreakdown;
      profilePayload.assessmentHistory = currentPatient.assessmentHistory;
    }

    if (isAuthenticated && currentPatient) {
      updateProfile(profilePayload);
      setLoginSuccessNotice('Emergency profile updated successfully!');
    } else {
      await register(profilePayload);
      setLoginSuccessNotice('Registration complete! Emergency contacts registered.');
    }

    setIsSubmitting(false);
    setActiveSubTab('emergency-status');
    setTimeout(() => setLoginSuccessNotice(null), 3000);
  };

  const handleTriggerTestEmergency = async () => {
    setTestAlertTriggering(true);
    await triggerEmergencyAlert('Test Alert triggered from Emergency Profile');
    setTestAlertTriggering(false);
    setAlertSuccessMsg(`Emergency alert dispatched to ${currentPatient?.emergencyContact.name} (${currentPatient?.emergencyContact.phone})!`);
    setTimeout(() => setAlertSuccessMsg(null), 5000);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-8 animate-fade-in">

      {/* Header Banner */}
      <div className="bg-gradient-to-r from-teal-900 via-slate-900 to-teal-950 text-white p-6 sm:p-8 rounded-3xl shadow-md space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/20 text-teal-200 text-xs font-bold uppercase tracking-wider border border-teal-500/30">
            <Shield className="w-3.5 h-3.5" />
            Citizen Support & Emergency Protocol
          </div>
          {isAuthenticated && (
            <button
              onClick={logout}
              className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-medium text-slate-200 cursor-pointer transition-all"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Log Out</span>
            </button>
          )}
        </div>

        <h1 className="text-2xl sm:text-3xl font-extrabold font-serif">
          {isAuthenticated ? `Welcome, ${currentPatient?.fullName}` : 'Citizen Login & Emergency Contact Portal'}
        </h1>
        <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
          We collect your contact details and emergency contacts so that during acute distress or safety threats, our support team and your designated family or guardians can immediately reach and assist you.
        </p>

        {/* Quick Tabs */}
        <div className="flex flex-wrap items-center gap-2 pt-4">
          {isAuthenticated && (
            <button
              onClick={() => setActiveSubTab('emergency-status')}
              className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                activeSubTab === 'emergency-status'
                  ? 'bg-teal-400 text-slate-950 shadow-sm'
                  : 'bg-white/10 text-white hover:bg-white/15'
              }`}
            >
              My Emergency Profile
            </button>
          )}
          <button
            onClick={() => setActiveSubTab('register')}
            className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all ${
              activeSubTab === 'register'
                ? 'bg-teal-400 text-slate-950 shadow-sm'
                : 'bg-white/10 text-white hover:bg-white/15'
            }`}
          >
            {isAuthenticated ? 'Edit Contact & Emergency Info' : 'New User Registration'}
          </button>
          {!isAuthenticated && (
            <button
              onClick={() => setActiveSubTab('login')}
              className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                activeSubTab === 'login'
                  ? 'bg-teal-400 text-slate-950 shadow-sm'
                  : 'bg-white/10 text-white hover:bg-white/15'
              }`}
            >
              Sign In (Mobile OTP)
            </button>
          )}
        </div>
      </div>

      {/* Success Notification */}
      {loginSuccessNotice && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold flex items-center gap-2 shadow-xs animate-fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          <span>{loginSuccessNotice}</span>
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════════════ */}
      {/* 1. MY EMERGENCY PROFILE & SCORE OVERVIEW (WHEN LOGGED IN)         */}
      {/* ═════════════════════════════════════════════════════════════════ */}
      {activeSubTab === 'emergency-status' && currentPatient && (
        <div className="space-y-6 animate-fade-in">
          
          {/* Active Emergency Card */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Citizen Account ID</span>
                <strong className="text-xl font-bold font-mono text-slate-900">{currentPatient.id}</strong>
              </div>
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-900 border border-emerald-200 text-xs font-bold">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Emergency Action Protocol: ACTIVE
              </div>
            </div>

            {/* User Data & Emergency Contact Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* User Personal Contact Info */}
              <div className="bg-slate-50 border border-slate-200/80 p-5 rounded-2xl space-y-3">
                <h3 className="text-xs font-bold text-teal-900 uppercase tracking-wider flex items-center gap-2">
                  <User className="w-4 h-4 text-teal-700" />
                  Your Contact Information
                </h3>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between py-1 border-b border-slate-200/60">
                    <span className="text-slate-500">Full Name:</span>
                    <strong className="text-slate-900">{currentPatient.fullName}</strong>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200/60">
                    <span className="text-slate-500">Primary Mobile:</span>
                    <strong className="font-mono text-slate-900">{currentPatient.phoneNumber}</strong>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200/60">
                    <span className="text-slate-500">Location / City:</span>
                    <strong className="text-slate-900">{currentPatient.district}, {currentPatient.state}</strong>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200/60">
                    <span className="text-slate-500">Preferred Contact:</span>
                    <strong className="text-teal-800">{currentPatient.preferredContactMode}</strong>
                  </div>
                  {currentPatient.address && (
                    <div className="flex justify-between py-1">
                      <span className="text-slate-500">Address:</span>
                      <strong className="text-slate-900 text-right max-w-[200px]">{currentPatient.address}</strong>
                    </div>
                  )}
                </div>
              </div>

              {/* Emergency Contact Info */}
              <div className="bg-rose-50/60 border border-rose-200/80 p-5 rounded-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-rose-950 uppercase tracking-wider flex items-center gap-2">
                    <BellRing className="w-4 h-4 text-rose-600" />
                    Designated Emergency Contact
                  </h3>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-rose-100 text-rose-800 font-bold">
                    Primary
                  </span>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between py-1 border-b border-rose-100">
                    <span className="text-slate-600">Contact Name:</span>
                    <strong className="text-slate-900">{currentPatient.emergencyContact.name}</strong>
                  </div>
                  <div className="flex justify-between py-1 border-b border-rose-100">
                    <span className="text-slate-600">Relationship:</span>
                    <strong className="text-slate-900">{currentPatient.emergencyContact.relationship}</strong>
                  </div>
                  <div className="flex justify-between py-1 border-b border-rose-100">
                    <span className="text-slate-600">Emergency Phone:</span>
                    <strong className="font-mono text-rose-900 font-bold">{currentPatient.emergencyContact.phone}</strong>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-slate-600">Auto-Alert Status:</span>
                    <span className="text-emerald-700 font-bold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {currentPatient.autoAlertEmergencyContact ? 'Authorized' : 'Manual only'}
                    </span>
                  </div>
                </div>

                {currentPatient.secondaryEmergencyContact && (
                  <div className="pt-2 border-t border-rose-100 text-xs text-slate-600">
                    <span className="text-[10px] uppercase font-bold text-slate-500 block">Secondary Backup:</span>
                    <strong>{currentPatient.secondaryEmergencyContact.name} ({currentPatient.secondaryEmergencyContact.phone})</strong>
                  </div>
                )}
              </div>
            </div>

            {/* Condition Analysis Score Preview */}
            <div className="bg-gradient-to-r from-teal-50 to-emerald-50 border border-teal-200 p-5 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-teal-800 uppercase tracking-wider block">
                  Peace & Well-Being Score
                </span>
                {currentPatient.hasCalculatedScore ? (
                  <div className="flex items-baseline gap-2">
                    <strong className="text-3xl font-extrabold text-teal-950 font-mono">
                      {currentPatient.latestConditionScore?.toFixed(1)}
                    </strong>
                    <span className="text-slate-400 text-xs font-semibold">/ 100</span>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-black uppercase ${
                      (currentPatient.latestRiskLevel || 'LOW') === 'CRITICAL'
                        ? 'bg-rose-100 text-rose-800 border border-rose-300'
                        : (currentPatient.latestRiskLevel || 'LOW') === 'HIGH'
                        ? 'bg-amber-100 text-amber-800 border border-amber-300'
                        : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                    }`}>
                      {currentPatient.latestRiskLevel} RISK
                    </span>
                  </div>
                ) : (
                  <div className="flex items-baseline gap-2">
                    <span className="text-xl font-bold text-slate-700">Check-in Pending</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-200 text-slate-700">
                      NOT YET CHECKED IN
                    </span>
                  </div>
                )}
                <p className="text-xs text-slate-600">
                  {currentPatient.hasCalculatedScore
                    ? `Calculated from your recent ${currentPatient.assessmentSource?.toLowerCase() || 'voice'} check-in.`
                    : 'Take a quick gentle voice or chat check-in to get an instant compassionate evaluation.'}
                </p>
              </div>

              <div className="flex items-center gap-2">
                {currentPatient.hasCalculatedScore ? (
                  <button
                    onClick={() => setActiveTab('case')}
                    className="px-4 py-2.5 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-bold cursor-pointer transition-all shadow-xs"
                  >
                    View Progress & History →
                  </button>
                ) : (
                  <button
                    onClick={() => setActiveTab('voice')}
                    className="px-4 py-2.5 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-bold cursor-pointer transition-all shadow-xs"
                  >
                    Start Voice Check-In →
                  </button>
                )}
              </div>
            </div>

            {/* Emergency Action Buttons */}
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-4">
              <button
                onClick={handleTriggerTestEmergency}
                disabled={testAlertTriggering}
                className="w-full sm:w-auto px-5 py-3 bg-rose-600 hover:bg-rose-700 text-white rounded-2xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer shadow-sm transition-all"
              >
                <BellRing className="w-4 h-4 animate-bounce" />
                <span>{testAlertTriggering ? 'Dispatching Test Alert...' : 'Test Emergency Contact Alert'}</span>
              </button>

              <button
                onClick={() => setActiveSubTab('register')}
                className="w-full sm:w-auto px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-2xl text-xs font-bold cursor-pointer transition-all border border-slate-300"
              >
                Edit Details & Contacts
              </button>
            </div>

            {alertSuccessMsg && (
              <div className="p-4 rounded-xl bg-rose-100 border border-rose-300 text-rose-900 text-xs font-bold flex items-center gap-2 animate-fade-in">
                <CheckCircle2 className="w-4 h-4 text-rose-700" />
                <span>{alertSuccessMsg}</span>
              </div>
            )}
          </div>

          {/* Emergency Alert Audit Log */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <PhoneCall className="w-4 h-4 text-teal-700" />
              Emergency Action & Dispatch Logs
            </h3>
            <div className="space-y-2 text-xs">
              {alertLogs.map(log => (
                <div key={log.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-800">{log.recipientName}</span>
                      <span className="font-mono text-slate-500 text-[11px]">{log.recipientPhone}</span>
                    </div>
                    <p className="text-slate-600 text-[11px]">{log.message}</p>
                  </div>
                  <div className="flex sm:flex-col items-end gap-1 flex-shrink-0">
                    <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                      {log.status}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">{log.timestamp}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      )}

      {/* ═════════════════════════════════════════════════════════════════ */}
      {/* 2. REGISTRATION / PROFILE COLLECTION FORM                        */}
      {/* ═════════════════════════════════════════════════════════════════ */}
      {activeSubTab === 'register' && (
        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6 animate-fade-in">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900 font-serif">
              {isAuthenticated ? 'Update Your Contact & Emergency Details' : 'Register Citizen Account for Continuous Support'}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Your data is encrypted and strictly used for follow-up case monitoring and crisis emergency response.
            </p>
          </div>

          <form onSubmit={handleRegisterSubmit} className="space-y-6">
            
            {/* Section 1: User Identity & Contact */}
            <div className="space-y-4">
              <h3 className="text-xs font-bold text-teal-900 uppercase tracking-wider border-b border-slate-100 pb-2 flex items-center gap-2">
                <User className="w-4 h-4 text-teal-700" />
                1. Citizen Personal Information
              </h3>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.fullName}
                    onChange={e => setFormData({ ...formData, fullName: e.target.value })}
                    placeholder="e.g. Rahul Kumar"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-teal-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Primary Mobile Number *</label>
                  <input
                    type="tel"
                    required
                    value={formData.phoneNumber}
                    onChange={e => setFormData({ ...formData, phoneNumber: e.target.value })}
                    placeholder="e.g. +91 98765 43210"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-medium focus:bg-white focus:ring-2 focus:ring-teal-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Email Address (Optional)</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                    placeholder="rahul@example.com"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-teal-600 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">Age</label>
                    <input
                      type="number"
                      value={formData.age}
                      onChange={e => setFormData({ ...formData, age: e.target.value })}
                      placeholder="28"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-teal-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">Gender</label>
                    <select
                      value={formData.gender}
                      onChange={e => setFormData({ ...formData, gender: e.target.value })}
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-teal-600 focus:outline-none cursor-pointer"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                      <option value="Prefer not to say">Prefer not to say</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>

            {/* Section 2: Location for Emergency Response */}
            <div className="space-y-4">
              <h3 className="text-xs font-bold text-teal-900 uppercase tracking-wider border-b border-slate-100 pb-2 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-teal-700" />
                2. Location & Contact Preferences (For Dispatch & Help)
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">State *</label>
                  <input
                    type="text"
                    required
                    value={formData.state}
                    onChange={e => setFormData({ ...formData, state: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-teal-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">District / City *</label>
                  <input
                    type="text"
                    required
                    value={formData.district}
                    onChange={e => setFormData({ ...formData, district: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-teal-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Preferred Contact Mode</label>
                  <select
                    value={formData.preferredContactMode}
                    onChange={e => setFormData({ ...formData, preferredContactMode: e.target.value as any })}
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-teal-600 focus:outline-none cursor-pointer"
                  >
                    <option value="WHATSAPP">WhatsApp Message</option>
                    <option value="PHONE_CALL">Direct Phone Call</option>
                    <option value="SMS">SMS Text Message</option>
                    <option value="IN_PERSON">In-Person Legal/Counsellor Visit</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Address / Landmark (Optional)</label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={e => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Street / Colony / Landmark near safe location"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-teal-600 focus:outline-none"
                />
              </div>
            </div>

            {/* Section 3: Emergency Contact Details */}
            <div className="space-y-4 p-5 rounded-2xl bg-rose-50/50 border border-rose-200">
              <h3 className="text-xs font-bold text-rose-950 uppercase tracking-wider flex items-center gap-2">
                <BellRing className="w-4 h-4 text-rose-600" />
                3. Emergency Contact (Notified in Crisis or High Distress)
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Emergency Contact Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.emergencyName}
                    onChange={e => setFormData({ ...formData, emergencyName: e.target.value })}
                    placeholder="e.g. Sunita Devi"
                    className="w-full px-3.5 py-2.5 bg-white border border-rose-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-rose-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Relationship to You *</label>
                  <select
                    value={formData.emergencyRelationship}
                    onChange={e => setFormData({ ...formData, emergencyRelationship: e.target.value })}
                    className="w-full px-3 py-2.5 bg-white border border-rose-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-rose-600 focus:outline-none cursor-pointer"
                  >
                    <option value="Mother">Mother</option>
                    <option value="Father">Father</option>
                    <option value="Spouse">Spouse</option>
                    <option value="Sibling">Brother / Sister</option>
                    <option value="Friend">Trusted Friend</option>
                    <option value="Legal Counsel">DLSA Advocate / Lawyer</option>
                    <option value="NGO Worker">NGO Community Worker</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Emergency Phone Number *</label>
                  <input
                    type="tel"
                    required
                    value={formData.emergencyPhone}
                    onChange={e => setFormData({ ...formData, emergencyPhone: e.target.value })}
                    placeholder="+91 98111 22334"
                    className="w-full px-3.5 py-2.5 bg-white border border-rose-300 rounded-xl text-xs font-mono font-bold focus:ring-2 focus:ring-rose-600 focus:outline-none"
                  />
                </div>
              </div>

              {/* Secondary Emergency Contact */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Secondary Emergency Contact Name (Optional)</label>
                  <input
                    type="text"
                    value={formData.secondaryEmergencyName}
                    onChange={e => setFormData({ ...formData, secondaryEmergencyName: e.target.value })}
                    placeholder="e.g. Advocate Manoj Singh"
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Secondary Phone (Optional)</label>
                  <input
                    type="tel"
                    value={formData.secondaryEmergencyPhone}
                    onChange={e => setFormData({ ...formData, secondaryEmergencyPhone: e.target.value })}
                    placeholder="+91 94555 66778"
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-mono font-medium focus:ring-2 focus:ring-teal-600 focus:outline-none"
                  />
                </div>
              </div>

              {/* Checkbox for Auto Alert */}
              <div className="pt-2 flex items-start gap-3">
                <input
                  type="checkbox"
                  id="autoAlertCheck"
                  checked={formData.autoAlert}
                  onChange={e => setFormData({ ...formData, autoAlert: e.target.checked })}
                  className="mt-1 w-4 h-4 text-rose-600 rounded border-slate-300 focus:ring-rose-500 cursor-pointer"
                />
                <label htmlFor="autoAlertCheck" className="text-xs text-slate-700 cursor-pointer">
                  <strong>Emergency Action Consent:</strong> I authorize the SAATHI platform to automatically dispatch an alert notification to my emergency contact if my psychological distress / threat evaluation reaches <strong>CRITICAL</strong> level or if I press the SOS button.
                </label>
              </div>
            </div>

            {/* Submit Button */}
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-6 py-3 bg-teal-700 hover:bg-teal-800 text-white font-extrabold rounded-xl text-xs uppercase tracking-wider flex items-center gap-2 cursor-pointer shadow-md transition-all"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{isSubmitting ? 'Saving...' : (isAuthenticated ? 'Update Emergency Profile' : 'Complete Registration & Save Contacts')}</span>
              </button>
            </div>

          </form>
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════════════ */}
      {/* 3. FAST LOGIN FORM (MOBILE OTP / 1-CLICK DEMO PROFILES)           */}
      {/* ═════════════════════════════════════════════════════════════════ */}
      {activeSubTab === 'login' && !isAuthenticated && (
        <div className="max-w-md mx-auto bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6 animate-fade-in">
          <div className="text-center space-y-1">
            <div className="w-12 h-12 rounded-2xl bg-teal-100 text-teal-800 flex items-center justify-center mx-auto mb-2">
              <LogIn className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-extrabold text-slate-900 font-serif">Citizen Sign In</h2>
            <p className="text-xs text-slate-500">Access your registered support profile and emergency contacts</p>
          </div>

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Registered Mobile Number</label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="tel"
                  required
                  value={loginPhone}
                  onChange={e => setLoginPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full pl-10 pr-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold focus:bg-white focus:ring-2 focus:ring-teal-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">One-Time Password (OTP)</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  value={loginOtp}
                  onChange={e => setLoginOtp(e.target.value)}
                  placeholder="Enter OTP (Default: 14566)"
                  className="w-full pl-10 pr-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold focus:bg-white focus:ring-2 focus:ring-teal-600 focus:outline-none"
                />
              </div>
              <span className="text-[10px] text-slate-400 mt-1 block">For testing, OTP is automatically pre-filled as 14566</span>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 bg-teal-700 hover:bg-teal-800 text-white font-extrabold rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer shadow-sm transition-all"
            >
              <span>{isSubmitting ? 'Verifying...' : 'Sign In with OTP'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* 1-Click Demo Citizen Profiles */}
          <div className="pt-4 border-t border-slate-100 space-y-3">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block text-center">
              Or Instant 1-Click Demo Citizen Login
            </span>
            <div className="space-y-2">
              {DEMO_PATIENTS.map(p => (
                <button
                  key={p.id}
                  onClick={() => {
                    loginWithProfile(p);
                    setActiveSubTab('emergency-status');
                  }}
                  className="w-full p-3 rounded-xl bg-slate-50 hover:bg-teal-50 border border-slate-200 hover:border-teal-300 text-left cursor-pointer transition-all flex items-center justify-between"
                >
                  <div>
                    <strong className="text-xs text-slate-900 block">{p.fullName}</strong>
                    <span className="text-[10px] text-slate-500">{p.district}, {p.state} • Emergency: {p.emergencyContact.name} ({p.emergencyContact.relationship})</span>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded font-mono font-bold bg-teal-100 text-teal-800">
                    SVI {p.latestConditionScore}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="text-center pt-2">
            <button
              onClick={() => setActiveSubTab('register')}
              className="text-xs text-teal-700 hover:text-teal-950 font-bold cursor-pointer"
            >
              Don't have an account? Register Now →
            </button>
          </div>
        </div>
      )}

    </div>
  );
};
