import type { IndianLanguageCode } from '../types';

export interface LanguageOption {
  code: IndianLanguageCode;
  name: string;
  nativeName: string;
  script: string;
  textAvailable: boolean;
  voiceAvailable: boolean;
  rtl?: boolean;
}

export const SUPPORTED_INDIAN_LANGUAGES: LanguageOption[] = [
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', script: 'Devanagari', textAvailable: true, voiceAvailable: true },
  { code: 'en', name: 'English', nativeName: 'English', script: 'Latin', textAvailable: true, voiceAvailable: true },
  { code: 'hinglish', name: 'Hinglish', nativeName: 'हिंग्लिश', script: 'Latin/Devanagari', textAvailable: true, voiceAvailable: true },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', script: 'Bengali', textAvailable: true, voiceAvailable: true },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी', script: 'Devanagari', textAvailable: true, voiceAvailable: true },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', script: 'Tamil', textAvailable: true, voiceAvailable: true },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', script: 'Telugu', textAvailable: true, voiceAvailable: true },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', script: 'Gujarati', textAvailable: true, voiceAvailable: true },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', script: 'Kannada', textAvailable: true, voiceAvailable: true },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', script: 'Malayalam', textAvailable: true, voiceAvailable: true },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', script: 'Gurmukhi', textAvailable: true, voiceAvailable: true },
  { code: 'or', name: 'Odia', nativeName: 'ଓଡ଼ିଆ', script: 'Odia', textAvailable: true, voiceAvailable: true },
  { code: 'as', name: 'Assamese', nativeName: 'অসমীয়া', script: 'Bengali-Assamese', textAvailable: true, voiceAvailable: false },
  { code: 'ur', name: 'Urdu', nativeName: 'اردو', script: 'Perso-Arabic', textAvailable: true, voiceAvailable: true, rtl: true },
  { code: 'brx', name: 'Bodo', nativeName: 'बड़ो', script: 'Devanagari', textAvailable: true, voiceAvailable: false },
  { code: 'doi', name: 'Dogri', nativeName: 'डोगरी', script: 'Devanagari', textAvailable: true, voiceAvailable: false },
  { code: 'ks', name: 'Kashmiri', nativeName: 'कॉशुर', script: 'Perso-Arabic', textAvailable: true, voiceAvailable: false, rtl: true },
  { code: 'kok', name: 'Konkani', nativeName: 'कोंकणी', script: 'Devanagari', textAvailable: true, voiceAvailable: false },
  { code: 'mai', name: 'Maithili', nativeName: 'मैथिली', script: 'Devanagari', textAvailable: true, voiceAvailable: false },
  { code: 'mni', name: 'Manipuri', nativeName: 'মৈতৈলোন্', script: 'Meitei Mayek / Bengali', textAvailable: true, voiceAvailable: false },
  { code: 'ne', name: 'Nepali', nativeName: 'नेपाली', script: 'Devanagari', textAvailable: true, voiceAvailable: false },
  { code: 'sa', name: 'Sanskrit', nativeName: 'संस्कृतम्', script: 'Devanagari', textAvailable: true, voiceAvailable: false },
  { code: 'sat', name: 'Santali', nativeName: 'ᱥᱟᱱᱛᱟᱲᱤ', script: 'Ol Chiki', textAvailable: true, voiceAvailable: false },
  { code: 'sd', name: 'Sindhi', nativeName: 'سنڌي', script: 'Perso-Arabic', textAvailable: true, voiceAvailable: false, rtl: true }
];

export const languageService = {
  getSupportedLanguages(): LanguageOption[] {
    return SUPPORTED_INDIAN_LANGUAGES;
  },

  detectLanguage(text: string): { code: IndianLanguageCode; confidence: number; label: string } {
    if (!text || text.trim() === '') {
      return { code: 'hi', confidence: 0.8, label: 'Hindi (Default)' };
    }

    const trimmed = text.trim();

    // Script range checks
    if (/[\u0900-\u097F]/.test(trimmed)) {
      if (/(आहे|नाही|करणार|झाले)/i.test(trimmed)) {
        return { code: 'mr', confidence: 0.94, label: 'Marathi' };
      }
      return { code: 'hi', confidence: 0.98, label: 'Hindi' };
    }
    if (/[\u0980-\u09FF]/.test(trimmed)) {
      if (/(হয়|নয়|আছে)/i.test(trimmed)) {
        return { code: 'bn', confidence: 0.95, label: 'Bengali' };
      }
      return { code: 'as', confidence: 0.91, label: 'Assamese' };
    }
    if (/[\u0B80-\u0BFF]/.test(trimmed)) {
      return { code: 'ta', confidence: 0.96, label: 'Tamil' };
    }
    if (/[\u0C00-\u0C7F]/.test(trimmed)) {
      return { code: 'te', confidence: 0.96, label: 'Telugu' };
    }
    if (/[\u0A80-\u0AFF]/.test(trimmed)) {
      return { code: 'gu', confidence: 0.96, label: 'Gujarati' };
    }
    if (/[\u0C80-\u0CFF]/.test(trimmed)) {
      return { code: 'kn', confidence: 0.96, label: 'Kannada' };
    }
    if (/[\u0D00-\u0D7F]/.test(trimmed)) {
      return { code: 'ml', confidence: 0.96, label: 'Malayalam' };
    }
    if (/[\u0A00-\u0A7F]/.test(trimmed)) {
      return { code: 'pa', confidence: 0.96, label: 'Punjabi' };
    }
    if (/[\u0B00-\u0B7F]/.test(trimmed)) {
      return { code: 'or', confidence: 0.95, label: 'Odia' };
    }
    if (/[\u0600-\u06FF]/.test(trimmed)) {
      return { code: 'ur', confidence: 0.97, label: 'Urdu' };
    }

    if (/^[A-Za-z0-9\s.,!?'"-]+$/.test(trimmed)) {
      const hinglishMarkers = ['mujhe', 'bahut', 'darr', 'lagta', 'hai', 'kya', 'nahi', 'karna', 'aap', 'mera', 'police', 'court', 'dhanyawad'];
      const words = trimmed.toLowerCase().split(/\s+/);
      const matchCount = words.filter(w => hinglishMarkers.includes(w)).length;
      if (matchCount > 0) {
        return { code: 'hinglish', confidence: 0.92, label: 'Hinglish (Colloquial)' };
      }
      return { code: 'en', confidence: 0.95, label: 'English' };
    }

    return { code: 'hi', confidence: 0.85, label: 'Hindi' };
  }
};
