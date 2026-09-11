import React, { useState, useEffect } from 'react';
import { LanguageProvider } from './context/LanguageContext';
import { AccessibilityProvider } from './context/AccessibilityContext';
import { AccessibilityToolbar } from './components/common/AccessibilityToolbar';
import { EmergencyModal } from './components/common/EmergencyModal';
import { GlobalSearchModal } from './components/common/GlobalSearchModal';

// Public Patient Components & Pages
import { PatientNavbar } from './components/patient/PatientNavbar';
import { PatientFooter } from './components/patient/PatientFooter';
import { LandingPage } from './pages/LandingPage';
import { PatientHomePage } from './pages/patient/PatientHomePage';
import { VoiceAssistantPage } from './pages/VoiceAssistantPage';
import { ChatbotPage } from './pages/ChatbotPage';
import { CaseStatusPage } from './pages/CaseStatusPage';
import { HumanSupportPage } from './pages/patient/HumanSupportPage';
import { LanguageSelectorPage } from './pages/patient/LanguageSelectorPage';
import { AccessibilityPage } from './pages/AccessibilityPage';
import { PrivacyCenterPage } from './pages/PrivacyCenterPage';
import { ConsentPage } from './pages/ConsentPage';
import { FirstContactPage } from './pages/FirstContactPage';
import { DemoScenarioPage } from './pages/DemoScenarioPage';
import { PatientAuthPage } from './pages/patient/PatientAuthPage';
import { PatientAuthProvider } from './context/PatientAuthContext';
import { DebugPanel } from './components/patient/DebugPanel';

// Staff Portal Components & Pages
import { StaffLoginPage } from './pages/staff/StaffLoginPage';
import { AuthorityLayout } from './components/layout/AuthorityLayout';
import { CounsellorPortal } from './pages/CounsellorPortal';
import { DistrictDashboard } from './pages/authority/DistrictDashboard';
import { StateDashboard } from './pages/authority/StateDashboard';
import { NationalDashboard } from './pages/authority/NationalDashboard';
import { CaseDetailsPage } from './pages/authority/CaseDetailsPage';
import { InterventionQueuePage } from './pages/authority/InterventionQueuePage';
import { AlertsCenterPage } from './pages/authority/AlertsCenterPage';
import { ReportsPage } from './pages/authority/ReportsPage';
import { AdminAuditPage } from './pages/authority/AdminAuditPage';

import { DEMO_PROFILES } from './components/common/DemoLoginModal';
import type { UserSession } from './components/common/DemoLoginModal';

export const App: React.FC = () => {
  // Navigation State
  const [viewMode, setViewMode] = useState<'patient' | 'staff'>('patient');
  const [patientTab, setPatientTab] = useState<string>('home');
  const [staffSubTab, setStaffSubTab] = useState<string>('overview');
  const [userSession, setUserSession] = useState<UserSession>(DEMO_PROFILES.counsellor);
  const [inspectCaseId, setInspectCaseId] = useState<number>(4);
  const [isStaffAuthenticated, setIsStaffAuthenticated] = useState<boolean>(false);

  // Global Modals
  const [isEmergencyOpen, setIsEmergencyOpen] = useState<boolean>(false);
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);

  // Keyboard shortcut Ctrl+K for search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setIsSearchOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleStaffLoginSuccess = (session: UserSession) => {
    setUserSession(session);
    setIsStaffAuthenticated(true);
    setViewMode('staff');
    if (session.role === 'counsellor') setStaffSubTab('overview');
    else if (session.role === 'district_officer') setStaffSubTab('district');
    else if (session.role === 'state_officer') setStaffSubTab('state');
    else if (session.role === 'national_admin') setStaffSubTab('national');
  };

  const handleSelectCaseFromSearch = (caseId: number) => {
    setInspectCaseId(caseId);
    setViewMode('staff');
    setIsStaffAuthenticated(true);
    setStaffSubTab('cases');
  };

  return (
    <AccessibilityProvider>
      <LanguageProvider>
        <PatientAuthProvider>
          <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 font-sans w-full max-w-full overflow-x-hidden">
          
          {/* Global Sticky Accessibility Toolbar */}
          <AccessibilityToolbar />

          {/* ═════════════════════════════════════════════════════════════ */}
          {/* 1. PUBLIC / VICTIM EXPERIENCE                                  */}
          {/* ═════════════════════════════════════════════════════════════ */}
          {viewMode === 'patient' && (
            <>
              {/* Public Warm Navbar */}
              <PatientNavbar
                activeTab={patientTab}
                setActiveTab={setPatientTab}
                onOpenEmergency={() => setIsEmergencyOpen(true)}
              />

              {/* Dynamic Public Patient Body */}
              <main className="flex-1">
                {patientTab === 'home' && (
                  <LandingPage
                    setActiveTab={setPatientTab}
                    onOpenEmergency={() => setIsEmergencyOpen(true)}
                    onOpenLogin={() => {
                      setViewMode('staff');
                      setIsStaffAuthenticated(false);
                    }}
                  />
                )}

                {patientTab === 'support-home' && (
                  <PatientHomePage setActiveTab={setPatientTab} />
                )}

                {patientTab === 'voice' && (
                  <VoiceAssistantPage
                    setActiveTab={setPatientTab}
                    onOpenEmergency={() => setIsEmergencyOpen(true)}
                  />
                )}

                {patientTab === 'chat' && (
                  <ChatbotPage
                    setActiveTab={setPatientTab}
                    onOpenEmergency={() => setIsEmergencyOpen(true)}
                  />
                )}

                {patientTab === 'human-support' && (
                  <HumanSupportPage
                    setActiveTab={setPatientTab}
                    onOpenEmergency={() => setIsEmergencyOpen(true)}
                  />
                )}

                {patientTab === 'case' && (
                  <CaseStatusPage
                    initialCaseId={inspectCaseId}
                    setActiveTab={setPatientTab}
                    onOpenEmergency={() => setIsEmergencyOpen(true)}
                  />
                )}

                {patientTab === 'language' && (
                  <LanguageSelectorPage setActiveTab={setPatientTab} />
                )}

                {patientTab === 'accessibility' && (
                  <AccessibilityPage setActiveTab={setPatientTab} />
                )}

                {patientTab === 'privacy' && (
                  <PrivacyCenterPage setActiveTab={setPatientTab} />
                )}

                {patientTab === 'first-contact' && (
                  <FirstContactPage
                    setActiveTab={setPatientTab}
                    onOpenEmergency={() => setIsEmergencyOpen(true)}
                  />
                )}

                {patientTab === 'demo' && (
                  <DemoScenarioPage setActiveTab={setPatientTab} />
                )}

                {patientTab === 'auth' && (
                  <PatientAuthPage
                    setActiveTab={setPatientTab}
                    onOpenEmergency={() => setIsEmergencyOpen(true)}
                  />
                )}

                {patientTab === 'consent' && (
                  <ConsentPage
                    setActiveTab={setPatientTab}
                    onConsentGiven={() => setPatientTab('support-home')}
                    onConsentDeclined={() => setPatientTab('support-home')}
                  />
                )}
              </main>

              {/* Public Compassionate Footer */}
              <PatientFooter
                setActiveTab={setPatientTab}
                onOpenStaffPortal={() => {
                  setViewMode('staff');
                  setIsStaffAuthenticated(false);
                }}
              />
            </>
          )}

          {/* ═════════════════════════════════════════════════════════════ */}
          {/* 2. AUTHORIZED STAFF EXPERIENCE                                */}
          {/* ═════════════════════════════════════════════════════════════ */}
          {viewMode === 'staff' && (
            <main className="flex-1">
              {!isStaffAuthenticated ? (
                /* Staff Login Page */
                <StaffLoginPage
                  onLoginSuccess={handleStaffLoginSuccess}
                  onExitToPublic={() => {
                    setViewMode('patient');
                    setPatientTab('home');
                  }}
                />
              ) : (
                /* Authenticated Staff Layout & Dashboards */
                <AuthorityLayout
                  currentSubTab={staffSubTab}
                  setCurrentSubTab={setStaffSubTab}
                  userSession={userSession}
                  onOpenRoleSwitcher={() => setIsStaffAuthenticated(false)}
                  onOpenSearch={() => setIsSearchOpen(true)}
                  onExitToPublic={() => {
                    setViewMode('patient');
                    setPatientTab('home');
                  }}
                >
                  {staffSubTab === 'overview' && <CounsellorPortal />}
                  {staffSubTab === 'timeline' && <CounsellorPortal />}
                  {staffSubTab === 'cases' && (
                    <CaseDetailsPage
                      initialCaseId={inspectCaseId}
                      onOpenTimeline={() => setStaffSubTab('timeline')}
                    />
                  )}
                  {staffSubTab === 'district' && <DistrictDashboard />}
                  {staffSubTab === 'state' && <StateDashboard />}
                  {staffSubTab === 'national' && <NationalDashboard />}
                  {staffSubTab === 'interventions' && <InterventionQueuePage />}
                  {staffSubTab === 'alerts' && (
                    <AlertsCenterPage
                      onSelectCase={() => setStaffSubTab('cases')}
                    />
                  )}
                  {staffSubTab === 'reports' && <ReportsPage />}
                  {staffSubTab === 'admin' && <AdminAuditPage />}
                  {staffSubTab === 'demo' && <DemoScenarioPage setActiveTab={setStaffSubTab} />}
                </AuthorityLayout>
              )}
            </main>
          )}

          {/* Global Modals */}
          <EmergencyModal
            isOpen={isEmergencyOpen}
            onClose={() => setIsEmergencyOpen(false)}
          />

          <GlobalSearchModal
            isOpen={isSearchOpen}
            onClose={() => setIsSearchOpen(false)}
            onSelectCase={handleSelectCaseFromSearch}
          />

          {/* Development Debug Panel */}
          <DebugPanel />

        </div>
        </PatientAuthProvider>
      </LanguageProvider>
    </AccessibilityProvider>
  );
};

export default App;
