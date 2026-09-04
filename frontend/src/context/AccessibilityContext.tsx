import React, { createContext, useContext, useState, useEffect } from 'react';

export type FontSize = 'normal' | 'large' | 'extra-large';

interface AccessibilityContextType {
  fontSize: FontSize;
  setFontSize: (size: FontSize) => void;
  increaseFontSize: () => void;
  decreaseFontSize: () => void;
  highContrast: boolean;
  setHighContrast: (val: boolean) => void;
  toggleHighContrast: () => void;
  dyslexiaFont: boolean;
  setDyslexiaFont: (val: boolean) => void;
  toggleDyslexiaFont: () => void;
  reducedMotion: boolean;
  setReducedMotion: (val: boolean) => void;
  toggleReducedMotion: () => void;
  simplifiedLanguage: boolean;
  setSimplifiedLanguage: (val: boolean) => void;
  toggleSimplifiedLanguage: () => void;
  isReadingAloud: boolean;
  speakText: (text: string, lang?: string) => void;
  stopSpeaking: () => void;
  voiceModeActive: boolean;
  setVoiceModeActive: (val: boolean) => void;
  toggleVoiceMode: () => void;
  resetAccessibility: () => void;
}

const AccessibilityContext = createContext<AccessibilityContextType | undefined>(undefined);

const STORAGE_KEY = 'saarthi_accessibility_prefs_v1';

export const AccessibilityProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [fontSize, setFontSizeState] = useState<FontSize>('normal');
  const [highContrast, setHighContrastState] = useState<boolean>(false);
  const [dyslexiaFont, setDyslexiaFontState] = useState<boolean>(false);
  const [reducedMotion, setReducedMotionState] = useState<boolean>(false);
  const [simplifiedLanguage, setSimplifiedLanguageState] = useState<boolean>(false);
  const [isReadingAloud, setIsReadingAloud] = useState<boolean>(false);
  const [voiceModeActive, setVoiceModeActive] = useState<boolean>(false);

  // Load saved preferences
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.fontSize) setFontSizeState(parsed.fontSize);
        if (parsed.highContrast !== undefined) setHighContrastState(parsed.highContrast);
        if (parsed.dyslexiaFont !== undefined) setDyslexiaFontState(parsed.dyslexiaFont);
        if (parsed.reducedMotion !== undefined) setReducedMotionState(parsed.reducedMotion);
        if (parsed.simplifiedLanguage !== undefined) setSimplifiedLanguageState(parsed.simplifiedLanguage);
      }
    } catch {
      // ignore
    }
  }, []);

  // Save preferences and apply DOM updates
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        fontSize,
        highContrast,
        dyslexiaFont,
        reducedMotion,
        simplifiedLanguage
      }));
    } catch {
      // ignore
    }

    // Font size scaling
    const root = document.documentElement;
    if (fontSize === 'large') {
      root.style.setProperty('--saarthi-font-scale', '1.15rem');
    } else if (fontSize === 'extra-large') {
      root.style.setProperty('--saarthi-font-scale', '1.3rem');
    } else {
      root.style.setProperty('--saarthi-font-scale', '1rem');
    }

    // High Contrast class
    if (highContrast) {
      document.documentElement.classList.add('high-contrast');
    } else {
      document.documentElement.classList.remove('high-contrast');
    }

    // Dyslexia class
    if (dyslexiaFont) {
      document.documentElement.classList.add('dyslexia-font');
    } else {
      document.documentElement.classList.remove('dyslexia-font');
    }

    // Reduced Motion class
    if (reducedMotion) {
      document.documentElement.classList.add('reduce-motion');
    } else {
      document.documentElement.classList.remove('reduce-motion');
    }
  }, [fontSize, highContrast, dyslexiaFont, reducedMotion, simplifiedLanguage]);

  const setFontSize = (size: FontSize) => setFontSizeState(size);
  const increaseFontSize = () => {
    if (fontSize === 'normal') setFontSizeState('large');
    else if (fontSize === 'large') setFontSizeState('extra-large');
  };
  const decreaseFontSize = () => {
    if (fontSize === 'extra-large') setFontSizeState('large');
    else if (fontSize === 'large') setFontSizeState('normal');
  };

  const setHighContrast = (val: boolean) => setHighContrastState(val);
  const toggleHighContrast = () => setHighContrastState(prev => !prev);

  const setDyslexiaFont = (val: boolean) => setDyslexiaFontState(val);
  const toggleDyslexiaFont = () => setDyslexiaFontState(prev => !prev);

  const setReducedMotion = (val: boolean) => setReducedMotionState(val);
  const toggleReducedMotion = () => setReducedMotionState(prev => !prev);

  const setSimplifiedLanguage = (val: boolean) => setSimplifiedLanguageState(val);
  const toggleSimplifiedLanguage = () => setSimplifiedLanguageState(prev => !prev);

  const toggleVoiceMode = () => setVoiceModeActive(prev => !prev);

  // Web Speech API: Text to Speech
  const speakText = (text: string, lang = 'hi-IN') => {
    if (!('speechSynthesis' in window)) {
      console.warn('Speech synthesis not supported in this browser.');
      return;
    }

    window.speechSynthesis.cancel(); // stop any prior speech

    // Clean html/markdown tags if any
    const cleanText = text.replace(/<[^>]*>?/gm, '').replace(/[*#_`]/g, '');
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = lang;
    utterance.rate = 0.95; // slightly slower for maximum clarity
    utterance.pitch = 1.0;

    utterance.onstart = () => setIsReadingAloud(true);
    utterance.onend = () => setIsReadingAloud(false);
    utterance.onerror = () => setIsReadingAloud(false);

    window.speechSynthesis.speak(utterance);
  };

  const stopSpeaking = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsReadingAloud(false);
  };

  const resetAccessibility = () => {
    setFontSizeState('normal');
    setHighContrastState(false);
    setDyslexiaFontState(false);
    setReducedMotionState(false);
    setSimplifiedLanguageState(false);
    stopSpeaking();
  };

  return (
    <AccessibilityContext.Provider
      value={{
        fontSize,
        setFontSize,
        increaseFontSize,
        decreaseFontSize,
        highContrast,
        setHighContrast,
        toggleHighContrast,
        dyslexiaFont,
        setDyslexiaFont,
        toggleDyslexiaFont,
        reducedMotion,
        setReducedMotion,
        toggleReducedMotion,
        simplifiedLanguage,
        setSimplifiedLanguage,
        toggleSimplifiedLanguage,
        isReadingAloud,
        speakText,
        stopSpeaking,
        voiceModeActive,
        setVoiceModeActive,
        toggleVoiceMode,
        resetAccessibility
      }}
    >
      {children}
    </AccessibilityContext.Provider>
  );
};

export const useAccessibility = (): AccessibilityContextType => {
  const context = useContext(AccessibilityContext);
  if (!context) {
    throw new Error('useAccessibility must be used within an AccessibilityProvider');
  }
  return context;
};
