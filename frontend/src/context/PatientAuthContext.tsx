import React, { createContext, useContext, useState, useEffect } from 'react';

export interface EmergencyContact {
  name: string;
  relationship: string;
  phone: string;
}

export interface AssessmentHistoryRecord {
  id: string;
  timestamp: string;
  displayDate: string;
  source: 'VOICE' | 'CHAT' | 'ASSESSMENT' | 'HOLISTIC';
  score: number;
  riskLevel: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
  voiceFeatures?: {
    pitchHz: number;
    speechRateWpm: number;
    pauseRatio: number;
    jitterPercent?: number;
    energyDb?: number;
    tone?: string;
  };
  chatSignals?: {
    questionsAnswered: number;
    identifiedKeywords: string[];
    sentiment: string;
    lastSnippet?: string;
  };
  breakdown: {
    safetyThreat: number;
    psychologicalDistress: number;
    socialVulnerability: number;
    functionalImpairment: number;
  };
  pss10RawScore?: number; // Raw PSS-10 sum (0-40)
  pss10NormalizedScore?: number; // Normalized Stress Vulnerability Score (0-100)
  notes?: string;
}

export interface PatientProfile {
  id: string;
  fullName: string;
  phoneNumber: string;
  email?: string;
  age?: string;
  gender?: string;
  state: string;
  district: string;
  address?: string;
  preferredContactMode: 'PHONE_CALL' | 'SMS' | 'WHATSAPP' | 'IN_PERSON';
  preferredLanguage: string;
  emergencyContact: EmergencyContact;
  secondaryEmergencyContact?: EmergencyContact;
  autoAlertEmergencyContact: boolean;
  hasCalculatedScore?: boolean;
  latestConditionScore?: number;
  latestRiskLevel?: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
  pss10RawScore?: number; // Raw PSS-10 sum (0-40)
  pss10NormalizedScore?: number; // Normalized Stress Vulnerability Score (0-100)
  assessmentSource?: 'VOICE' | 'CHAT' | 'ASSESSMENT' | 'HOLISTIC';
  assessmentTimestamp?: string;
  conditionBreakdown?: {
    safetyThreat: number;
    psychologicalDistress: number;
    socialVulnerability: number;
    functionalImpairment: number;
  };
  assessmentHistory?: AssessmentHistoryRecord[];
  createdAt: string;
}

export interface EmergencyAlertLog {
  id: string;
  timestamp: string;
  recipientName: string;
  recipientPhone: string;
  message: string;
  status: 'DELIVERED' | 'DISPATCHED';
  locationInfo?: string;
}

// Pre-seeded Demo Profiles
export const DEMO_PATIENTS: PatientProfile[] = [
  {
    id: 'PAT-20481',
    fullName: 'Rahul Kumar',
    phoneNumber: '+91 98765 43210',
    email: 'rahul.k@demo-saathi.in',
    age: '29',
    gender: 'Male',
    state: 'Uttar Pradesh',
    district: 'Varanasi',
    address: 'Near Cantt Railway Colony, Varanasi, UP',
    preferredContactMode: 'WHATSAPP',
    preferredLanguage: 'hi',
    emergencyContact: {
      name: 'Sunita Devi',
      relationship: 'Mother',
      phone: '+91 98111 22334'
    },
    secondaryEmergencyContact: {
      name: 'Advocate Manoj Singh (DLSA)',
      relationship: 'Legal Guardian / Counsel',
      phone: '+91 94555 66778'
    },
    autoAlertEmergencyContact: true,
    hasCalculatedScore: false, // Not yet calculated for today - Waiting for user voice/chat/assessment!
    assessmentHistory: [
      {
        id: 'ASM-PREV-01',
        timestamp: new Date(Date.now() - 3 * 86400000).toISOString(),
        displayDate: '3 days ago (Initial Baseline Intake)',
        source: 'VOICE',
        score: 78.5,
        riskLevel: 'HIGH',
        voiceFeatures: {
          pitchHz: 238,
          speechRateWpm: 72,
          pauseRatio: 38,
          jitterPercent: 3.2,
          tone: 'High Vocal Tremor & Strain'
        },
        breakdown: {
          safetyThreat: 85,
          psychologicalDistress: 80,
          socialVulnerability: 72,
          functionalImpairment: 75
        },
        notes: 'Initial trauma distress intake after reported intimidation.'
      }
    ],
    createdAt: '2024-03-15'
  },
  {
    id: 'PAT-10303',
    fullName: 'Priya Verma',
    phoneNumber: '+91 94123 78901',
    email: 'priya.v@demo-saathi.in',
    age: '24',
    gender: 'Female',
    state: 'Uttar Pradesh',
    district: 'Lucknow',
    address: 'Alambagh, Lucknow, UP',
    preferredContactMode: 'PHONE_CALL',
    preferredLanguage: 'hi',
    emergencyContact: {
      name: 'Vikram Verma',
      relationship: 'Brother',
      phone: '+91 98765 11223'
    },
    autoAlertEmergencyContact: true,
    hasCalculatedScore: true,
    latestConditionScore: 68.0,
    latestRiskLevel: 'HIGH',
    assessmentSource: 'VOICE',
    assessmentTimestamp: 'Today, 08:30 AM',
    conditionBreakdown: {
      safetyThreat: 65.0,
      psychologicalDistress: 70.0,
      socialVulnerability: 62.0,
      functionalImpairment: 66.0
    },
    assessmentHistory: [
      {
        id: 'ASM-PRIYA-01',
        timestamp: new Date(Date.now() - 86400000).toISOString(),
        displayDate: 'Yesterday, 04:15 PM',
        source: 'VOICE',
        score: 68.0,
        riskLevel: 'HIGH',
        voiceFeatures: {
          pitchHz: 220,
          speechRateWpm: 88,
          pauseRatio: 26,
          jitterPercent: 2.1,
          tone: 'Moderate Hesitation'
        },
        breakdown: {
          safetyThreat: 65.0,
          psychologicalDistress: 70.0,
          socialVulnerability: 62.0,
          functionalImpairment: 66.0
        },
        notes: 'Moderate anxiety follow-up.'
      }
    ],
    createdAt: '2024-04-02'
  }
];

interface PatientAuthContextType {
  currentPatient: PatientProfile | null;
  isAuthenticated: boolean;
  alertLogs: EmergencyAlertLog[];
  login: (phoneNumber: string, otpOrPin?: string) => Promise<boolean>;
  loginWithProfile: (profile: PatientProfile) => void;
  register: (profile: Omit<PatientProfile, 'id' | 'createdAt'>) => Promise<PatientProfile>;
  updateProfile: (updates: Partial<PatientProfile>) => void;
  updateConditionScore: (
    score: number,
    riskLevel: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL',
    source?: 'VOICE' | 'CHAT' | 'ASSESSMENT' | 'HOLISTIC',
    breakdown?: {
      safetyThreat: number;
      psychologicalDistress: number;
      socialVulnerability: number;
      functionalImpairment: number;
    },
    meta?: {
      voiceFeatures?: AssessmentHistoryRecord['voiceFeatures'];
      chatSignals?: AssessmentHistoryRecord['chatSignals'];
      pss10RawScore?: number;
      pss10NormalizedScore?: number;
      notes?: string;
    }
  ) => void;
  recordFollowUpSurvey: (
    score: number,
    riskLevel?: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL',
    notes?: string,
    breakdown?: {
      safetyThreat: number;
      psychologicalDistress: number;
      socialVulnerability: number;
      functionalImpairment: number;
    }
  ) => void;
  resetConditionScore: () => void;
  logout: () => void;
  triggerEmergencyAlert: (reason?: string) => Promise<{ success: boolean; log: EmergencyAlertLog }>;
}

const PatientAuthContext = createContext<PatientAuthContextType | undefined>(undefined);

const LOCAL_STORAGE_KEY = 'saathi_patient_session';
const LOGS_STORAGE_KEY = 'saathi_emergency_logs';

export const PatientAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentPatient, setCurrentPatient] = useState<PatientProfile | null>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.warn('Failed to parse saved patient session:', e);
    }
    // Default to Rahul Kumar demo profile so app is immediately populated and responsive
    return DEMO_PATIENTS[0];
  });

  const [alertLogs, setAlertLogs] = useState<EmergencyAlertLog[]>(() => {
    try {
      const saved = localStorage.getItem(LOGS_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return [
      {
        id: 'LOG-INIT-1',
        timestamp: new Date(Date.now() - 3600000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        recipientName: 'Sunita Devi (Mother)',
        recipientPhone: '+91 98111 22334',
        message: 'SAATHI Alert: Distress score reached 78.5 (CRITICAL). Case officer and emergency contact notified.',
        status: 'DELIVERED',
        locationInfo: 'Varanasi District Support Grid'
      }
    ];
  });

  useEffect(() => {
    if (currentPatient) {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(currentPatient));
    } else {
      localStorage.removeItem(LOCAL_STORAGE_KEY);
    }
  }, [currentPatient]);

  useEffect(() => {
    localStorage.setItem(LOGS_STORAGE_KEY, JSON.stringify(alertLogs));
  }, [alertLogs]);

  const login = async (phone: string): Promise<boolean> => {
    const cleanPhone = phone.replace(/\D/g, '');
    const matched = DEMO_PATIENTS.find(p => p.phoneNumber.replace(/\D/g, '').includes(cleanPhone)) || {
      id: `PAT-${Date.now().toString().slice(-5)}`,
      fullName: 'Citizen User',
      phoneNumber: phone,
      state: 'Uttar Pradesh',
      district: 'Varanasi',
      preferredContactMode: 'PHONE_CALL',
      preferredLanguage: 'hi',
      emergencyContact: {
        name: 'Emergency Guardian',
        relationship: 'Family Member',
        phone: '+91 98000 00000'
      },
      autoAlertEmergencyContact: true,
      latestConditionScore: 65.0,
      latestRiskLevel: 'HIGH',
      createdAt: new Date().toISOString().split('T')[0]
    };
    setCurrentPatient(matched);
    return true;
  };

  const loginWithProfile = (profile: PatientProfile) => {
    setCurrentPatient(profile);
  };

  const register = async (data: Omit<PatientProfile, 'id' | 'createdAt'>): Promise<PatientProfile> => {
    const newProfile: PatientProfile = {
      ...data,
      id: `PAT-${Math.floor(10000 + Math.random() * 90000)}`,
      createdAt: new Date().toISOString().split('T')[0]
    };
    setCurrentPatient(newProfile);
    return newProfile;
  };

  const updateProfile = (updates: Partial<PatientProfile>) => {
    setCurrentPatient(prev => {
      if (!prev) return null;
      const updated = { ...prev, ...updates };
      try {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
      } catch (err) {
        console.warn('Failed saving updated profile to localStorage:', err);
      }
      return updated;
    });
  };

  const updateConditionScore = (
    score: number,
    riskLevel: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL',
    source: 'VOICE' | 'CHAT' | 'ASSESSMENT' | 'HOLISTIC' = 'HOLISTIC',
    breakdown?: {
      safetyThreat: number;
      psychologicalDistress: number;
      socialVulnerability: number;
      functionalImpairment: number;
    },
    meta?: {
      voiceFeatures?: AssessmentHistoryRecord['voiceFeatures'];
      chatSignals?: AssessmentHistoryRecord['chatSignals'];
      pss10RawScore?: number;
      pss10NormalizedScore?: number;
      notes?: string;
    }
  ) => {
    setCurrentPatient(prev => {
      const basePatient: PatientProfile = prev || {
        id: 'CASE-20481',
        fullName: 'Citizen (Instant Intake)',
        phoneNumber: '+91 98765 43210',
        state: 'Uttar Pradesh',
        district: 'Varanasi',
        preferredContactMode: 'WHATSAPP',
        preferredLanguage: 'hi',
        emergencyContact: {
          name: 'Sunita Devi',
          relationship: 'Mother',
          phone: '+91 98111 22334'
        },
        autoAlertEmergencyContact: true,
        createdAt: new Date().toISOString().split('T')[0]
      };

      const finalBreakdown = breakdown || {
        safetyThreat: Math.min(100, Math.round(score * 1.05)),
        psychologicalDistress: Math.round(score),
        socialVulnerability: Math.max(20, Math.round(score * 0.85)),
        functionalImpairment: Math.max(25, Math.round(score * 0.9))
      };

      const newRecord: AssessmentHistoryRecord = {
        id: `ASM-${Date.now()}`,
        timestamp: new Date().toISOString(),
        displayDate: 'Today, ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        source,
        score,
        riskLevel,
        voiceFeatures: meta?.voiceFeatures,
        chatSignals: meta?.chatSignals,
        pss10RawScore: meta?.pss10RawScore,
        pss10NormalizedScore: meta?.pss10NormalizedScore ?? score,
        breakdown: finalBreakdown,
        notes: meta?.notes || (source === 'VOICE' ? 'Voice check-in complete.' : source === 'CHAT' ? 'Chat session complete.' : 'Check-in completed.')
      };

      const prevHistory = basePatient.assessmentHistory || [];
      const updatedHistory = [newRecord, ...prevHistory];

      const updatedProfile: PatientProfile = {
        ...basePatient,
        hasCalculatedScore: true,
        latestConditionScore: score,
        latestRiskLevel: riskLevel,
        pss10RawScore: meta?.pss10RawScore,
        pss10NormalizedScore: meta?.pss10NormalizedScore ?? score,
        assessmentSource: source,
        assessmentTimestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ', Today',
        conditionBreakdown: finalBreakdown,
        assessmentHistory: updatedHistory
      };

      try {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updatedProfile));
      } catch (err) {
        console.warn('Failed saving updated score to localStorage:', err);
      }

      return updatedProfile;
    });
  };

  const recordFollowUpSurvey = (
    score: number,
    riskLevel: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL' = 'MODERATE',
    notes: string = 'Follow-up survey check-in after initial support.',
    breakdown?: {
      safetyThreat: number;
      psychologicalDistress: number;
      socialVulnerability: number;
      functionalImpairment: number;
    }
  ) => {
    updateConditionScore(score, riskLevel, 'ASSESSMENT', breakdown, { notes });
  };

  const resetConditionScore = () => {
    setCurrentPatient(prev => {
      if (!prev) return null;
      return {
        ...prev,
        hasCalculatedScore: false,
        latestConditionScore: undefined,
        latestRiskLevel: undefined,
        assessmentSource: undefined,
        assessmentTimestamp: undefined,
        conditionBreakdown: undefined
      };
    });
  };

  const logout = () => {
    setCurrentPatient(null);
  };

  const triggerEmergencyAlert = async (reason = 'SOS Triggered by Citizen'): Promise<{ success: boolean; log: EmergencyAlertLog }> => {
    const contact = currentPatient?.emergencyContact;
    const recipientName = contact ? `${contact.name} (${contact.relationship})` : 'Registered Emergency Contact';
    const recipientPhone = contact ? contact.phone : 'Helpline 14566 / 112';

    const newLog: EmergencyAlertLog = {
      id: `ALERT-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      recipientName,
      recipientPhone,
      message: `URGENT SAATHI ALERT: ${currentPatient?.fullName || 'A citizen'} triggered emergency assistance. Reason: ${reason}. Location: ${currentPatient?.district || 'India'}, ${currentPatient?.state || ''}. NHAA Helpline (14566) and Emergency Dispatch (112) notified.`,
      status: 'DELIVERED',
      locationInfo: `${currentPatient?.district || 'Varanasi'}, ${currentPatient?.state || 'Uttar Pradesh'}`
    };

    setAlertLogs(prev => [newLog, ...prev]);
    return { success: true, log: newLog };
  };

  return (
    <PatientAuthContext.Provider
      value={{
        currentPatient,
        isAuthenticated: !!currentPatient,
        alertLogs,
        login,
        loginWithProfile,
        register,
        updateProfile,
        updateConditionScore,
        recordFollowUpSurvey,
        resetConditionScore,
        logout,
        triggerEmergencyAlert
      }}
    >
      {children}
    </PatientAuthContext.Provider>
  );
};

export const usePatientAuth = () => {
  const context = useContext(PatientAuthContext);
  if (!context) {
    throw new Error('usePatientAuth must be used within a PatientAuthProvider');
  }
  return context;
};
