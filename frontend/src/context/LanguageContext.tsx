import React, { createContext, useContext, useState, useEffect } from 'react';
import type { IndianLanguageCode } from '../types';
import { SUPPORTED_INDIAN_LANGUAGES } from '../services/languageService';

export type Language = IndianLanguageCode;

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  detectedLanguage?: string;
  setDetectedLanguage: (lang: string) => void;
  t: (key: string) => string;
}

const translations: Record<string, Record<string, string>> = {
  // Brand & Header
  brandTitle: {
    hi: 'सारथी (SAATHI)',
    en: 'SAATHI',
    hinglish: 'SAATHI (सारथी)',
    bn: 'সারথী (SAATHI)',
    mr: 'सारथी (SAATHI)',
    ta: 'சாரதி (SAATHI)',
    te: 'సారథి (SAATHI)',
    gu: 'સારથી (SAATHI)',
    kn: 'ಸಾರಥಿ (SAATHI)',
    ml: 'സാരഥി (SAATHI)',
    pa: 'ਸਾਰਥੀ (SAATHI)',
    or: 'ସାରଥୀ (SAATHI)',
    ur: 'سارتھی (SAATHI)'
  },
  brandTagline: {
    hi: 'आप अकेले नहीं हैं। सारथी आपकी बात सुनने और सहायता से जोड़ने के लिए यहाँ है।',
    en: 'You are not alone. SAATHI is here to listen, support and connect you with help.',
    hinglish: 'Aap akele nahi hain. SAATHI aapki baat sunne aur help se jodne ke liye yahan hai.',
    bn: 'আপনি একা নন। সারথী আপনাকে শুনতে, সমর্থন করতে এবং সাহায্যের সাথে যুক্ত করতে এখানে রয়েছে।',
    mr: 'तुम्ही एकटे नाही आहात. सारथी तुमचे ऐकण्यासाठी आणि मदत मिळवून देण्यासाठी येथे आहे.'
  },
  heroMessage: {
    hi: 'आप अकेले नहीं हैं।',
    en: 'You are not alone.',
    hinglish: 'Aap akele nahi hain.',
    bn: 'আপনি একা নন।',
    mr: 'तुम्ही एकटे नाही आहात.',
    ta: 'நீங்கள் தனியாக இல்லை.',
    te: 'మీరు ఒంటరిగా లేరు.',
    gu: 'તમે એકલા નથી.',
    kn: 'ನೀವು ಒಂಟಿಯಾಗಿಲ್ಲ.',
    ml: 'നിങ്ങൾ തനിച്ചല്ല.',
    pa: 'ਤੁਸੀਂ ਇਕੱਲੇ ਨਹੀਂ ਹੋ।',
    or: 'ଆପଣ ଏକା ନୁହଁନ୍ତି।',
    ur: 'آپ اکیلے نہیں ہیں۔'
  },
  heroSubtitle: {
    hi: 'सारथी आपकी बात सुनने, सहायता देने और आपको सही मदद से जोड़ने के लिए तैयार है।',
    en: 'SAATHI is here to listen, support and connect you with safe, confidential help.',
    hinglish: 'SAATHI aapki baat sunne aur safe help se jodne ke liye yahan hai.',
    bn: 'সারথী আপনাকে শুনতে, সমর্থন করতে এবং গোপনীয় সাহায্যের সাথে যুক্ত করতে প্রস্তুত।',
    mr: 'सारथी तुमचे ऐकण्यासाठी, मदत करण्यासाठी आणि सुरक्षित मदतीशी जोडण्यासाठी येथे आहे.'
  },
  btnGetSupport: {
    hi: 'सहायता प्राप्त करें (Get Support)',
    en: 'GET SUPPORT',
    hinglish: 'GET SUPPORT'
  },
  btnCheckCase: {
    hi: 'मेरा केस देखें (Check My Case)',
    en: 'CHECK MY CASE',
    hinglish: 'CHECK MY CASE'
  },
  staffLoginLink: {
    hi: 'अधिकृत कर्मचारी लॉगिन (Staff Login)',
    en: 'STAFF LOGIN',
    hinglish: 'STAFF LOGIN'
  },
  
  // Patient Actions
  actionTalk: {
    hi: 'सारथी से बोलकर बात करें',
    en: 'Talk to SAATHI',
    hinglish: 'Talk to SAATHI'
  },
  actionTalkDesc: {
    hi: 'अपनी पसंदीदा भाषा में स्वाभाविक रूप से बोलें',
    en: 'Speak naturally in your own language',
    hinglish: 'Apni bhasha mein bolkar baat karein'
  },
  actionChat: {
    hi: 'सारथी से चैट करें',
    en: 'Chat with SAATHI',
    hinglish: 'Chat with SAATHI'
  },
  actionChatDesc: {
    hi: 'सुरक्षित और गोपनीय तरीके से संदेश लिखें',
    en: 'Type your thoughts in a safe private space',
    hinglish: 'Secure message type karein'
  },
  actionHuman: {
    hi: 'मानव सहायक से बात करें',
    en: 'Talk to a Person',
    hinglish: 'Talk to a Person'
  },
  actionHumanDesc: {
    hi: 'प्रशिक्षित परामर्शदाता या कानूनी सहायक से जुड़ें',
    en: 'Connect directly with a trained human counsellor',
    hinglish: 'Counsellor se baat karein'
  },
  actionCase: {
    hi: 'मेरा केस (My Case)',
    en: 'My Case Status',
    hinglish: 'My Case Status'
  },
  actionCaseDesc: {
    hi: 'अपनी सहायता का विवरण और प्रगति देखें',
    en: 'Track your ongoing support request simply',
    hinglish: 'Apna case status dekhein'
  },
  actionLanguage: {
    hi: 'भाषा बदलें (Language)',
    en: 'Select Language',
    hinglish: 'Language'
  },
  actionLanguageDesc: {
    hi: '22 से अधिक भारतीय भाषाओं में उपलब्ध',
    en: 'Available in 22+ official Indian languages',
    hinglish: 'Choose your language'
  },
  actionAccessibility: {
    hi: 'सरल एवं सुलभ मोड (Easy Mode)',
    en: 'Easy & Accessible Mode',
    hinglish: 'Easy Mode'
  },
  actionAccessibilityDesc: {
    hi: 'बड़े अक्षर, उच्च विषमता और आवाज मार्गदर्शन',
    en: 'Large text, high contrast, and voice guidance',
    hinglish: 'Bade akshar aur voice guidance'
  },

  // Return prompt
  continueInLang: {
    hi: 'क्या आप हिन्दी में जारी रखना चाहते हैं?',
    en: 'Would you like to continue in English?',
    hinglish: 'Continue in Hinglish?'
  },
  btnYes: { hi: 'हाँ, जारी रखें', en: 'Yes, Continue', hinglish: 'Yes, Continue' },
  btnChangeLang: { hi: 'भाषा बदलें', en: 'Change Language', hinglish: 'Change Language' },

  // Microcopy
  takeYourTime: {
    hi: 'अपना समय लें। हम आपकी बात सुनने के लिए यहाँ हैं।',
    en: 'Take your time. We are here to listen.',
    hinglish: 'Take your time. Hum sunne ke liye yahan hain.'
  },
  answerInOwnWords: {
    hi: 'आप अपने शब्दों में उत्तर दे सकते हैं।',
    en: 'You can answer in your own words.',
    hinglish: 'Aap apne shabdo mein bata sakte hain.'
  },
  stopAnytime: {
    hi: 'आप किसी भी समय रुक सकते हैं।',
    en: 'You can stop or take a break at any time.',
    hinglish: 'Aap kabhi bhi stop kar sakte hain.'
  },
  understandingText: {
    hi: 'सारथी आपकी बात समझ रहा है...',
    en: 'SAATHI is understanding your response...',
    hinglish: 'SAATHI samajh raha hai...'
  },
  needMoreSupport: {
    hi: 'हमें लगता है कि आपको अतिरिक्त सहायता की आवश्यकता हो सकती है।',
    en: 'We think you may need some additional support.',
    hinglish: 'Aapko additional support ki zaroorat ho sakti hai.'
  },
  talkToTrainedPerson: {
    hi: 'क्या आप किसी प्रशिक्षित परामर्शदाता से बात करना चाहेंगे?',
    en: 'Would you like to speak with a trained person?',
    hinglish: 'Kya aap counsellor se baat karna chahenge?'
  },

  // Timeline
  stepReceived: { hi: 'सहायता अनुरोध प्राप्त हुआ', en: 'Support Request Received', hinglish: 'Support Request Received' },
  stepReview: { hi: 'समीक्षा के अधीन', en: 'Under Review', hinglish: 'Under Review' },
  stepAssigned: { hi: 'सहायता नियुक्त की गई', en: 'Support Assigned', hinglish: 'Support Assigned' },
  stepFollowUp: { hi: 'अनुवर्ती निर्धारित', en: 'Follow-up Scheduled', hinglish: 'Follow-up Scheduled' },

  // Helplines
  helplineNhaa: {
    hi: 'राष्ट्रीय अत्याचार निवारण हेल्पलाइन: 14566',
    en: 'National Helpline Against Atrocities: 14566',
    hinglish: 'NHAA Helpline: 14566'
  },
  helplineTelemanas: {
    hi: 'टेली-मानस मानसिक स्वास्थ्य सहायता: 14416',
    en: 'Tele-MANAS Mental Health Support: 14416',
    hinglish: 'Tele-MANAS Helpline: 14416'
  },
  safeExit: { hi: 'सुरक्षित बाहर निकलें (Safe Exit)', en: 'Safe Exit', hinglish: 'Safe Exit' }
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguage] = useState<Language>('hi');
  const [detectedLanguage, setDetectedLanguage] = useState<string>('Hindi (हिन्दी)');

  useEffect(() => {
    try {
      const stored = localStorage.getItem('saarthi_language_pref');
      if (stored) {
        setLanguage(stored as Language);
      }
    } catch {
      // ignore
    }
  }, []);

  const handleSetLanguage = (lang: Language) => {
    setLanguage(lang);
    try {
      localStorage.setItem('saarthi_language_pref', lang);
    } catch {
      // ignore
    }
    const found = SUPPORTED_INDIAN_LANGUAGES.find(l => l.code === lang);
    if (found) {
      setDetectedLanguage(`${found.name} (${found.nativeName})`);
    }
  };

  const t = (key: string): string => {
    if (translations[key]) {
      if (translations[key][language]) {
        return translations[key][language];
      }
      if (translations[key]['en']) {
        return translations[key]['en'];
      }
      if (translations[key]['hi']) {
        return translations[key]['hi'];
      }
    }
    return key;
  };

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage: handleSetLanguage,
        detectedLanguage,
        setDetectedLanguage,
        t
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = (): LanguageContextType => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
