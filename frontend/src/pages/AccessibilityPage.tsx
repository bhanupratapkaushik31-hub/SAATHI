import React from 'react';
import { useAccessibility } from '../context/AccessibilityContext';
import {
  Accessibility, Eye, Volume2, Type, MoveHorizontal,
  RotateCcw, ArrowLeft, Keyboard, Sparkles
} from 'lucide-react';
import { Button } from '../components/common/Button';

interface AccessibilityPageProps {
  setActiveTab: (tab: string) => void;
}

export const AccessibilityPage: React.FC<AccessibilityPageProps> = ({ setActiveTab }) => {
  const {
    fontSize,
    setFontSize,
    highContrast,
    toggleHighContrast,
    dyslexiaFont,
    toggleDyslexiaFont,
    reducedMotion,
    toggleReducedMotion,
    simplifiedLanguage,
    toggleSimplifiedLanguage,
    speakText,
    isReadingAloud,
    stopSpeaking,
    resetAccessibility
  } = useAccessibility();

  const handleTestNarration = () => {
    if (isReadingAloud) {
      stopSpeaking();
    } else {
      speakText('सारथी सुलभता केंद्र। यह पृष्ठ आपको फ़ॉन्ट आकार, उच्च कंट्रास्ट, डिस्लेक्सिया-अनुकूल अंतर, और सरल भाषा विकल्प सेट करने की सुविधा देता है।');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-6">
        
        {/* Back Button */}
        <button
          onClick={() => setActiveTab('home')}
          className="text-xs font-bold text-slate-600 hover:text-slate-900 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </button>

        {/* Page Title Header */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 text-teal-800 text-xs font-bold uppercase tracking-wider">
            <Accessibility className="w-3.5 h-3.5" />
            <span>WCAG 2.1 Level AAA & Rights of Persons with Disabilities Act</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Universal Accessibility & Assistive Tooling Hub
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            SAATHI is designed from the ground up for low-literacy, elderly, visual, auditory, and cognitive accommodations. Customize your viewing preferences below; they will be remembered on this device.
          </p>
        </div>

        {/* Interactive Accessibility Settings Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          
          {/* Card 1: Text Size */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-slate-100 text-slate-800">
                <Type className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">Adjust Text Size</h2>
                <span className="text-xs text-slate-500">Current: {fontSize}</span>
              </div>
            </div>
            <p className="text-xs text-slate-600">
              Increase typography scaling across all portal screens for enhanced readability.
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setFontSize('normal')}
                className={`px-3 py-2 rounded-xl text-xs font-bold border transition-colors ${
                  fontSize === 'normal' ? 'bg-teal-700 text-white border-teal-700' : 'bg-slate-50 text-slate-700 border-slate-200'
                }`}
              >
                Normal (100%)
              </button>
              <button
                onClick={() => setFontSize('large')}
                className={`px-3 py-2 rounded-xl text-xs font-bold border transition-colors ${
                  fontSize === 'large' ? 'bg-teal-700 text-white border-teal-700' : 'bg-slate-50 text-slate-700 border-slate-200'
                }`}
              >
                Large (115%)
              </button>
              <button
                onClick={() => setFontSize('extra-large')}
                className={`px-3 py-2 rounded-xl text-xs font-bold border transition-colors ${
                  fontSize === 'extra-large' ? 'bg-teal-700 text-white border-teal-700' : 'bg-slate-50 text-slate-700 border-slate-200'
                }`}
              >
                Extra Large (130%)
              </button>
            </div>
          </div>

          {/* Card 2: High Contrast Mode */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-amber-50 text-amber-800">
                  <Eye className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">High Contrast (WCAG AAA)</h2>
                  <span className="text-xs text-slate-500">{highContrast ? 'Enabled' : 'Disabled'}</span>
                </div>
              </div>
              <input
                type="checkbox"
                checked={highContrast}
                onChange={toggleHighContrast}
                className="w-5 h-5 accent-teal-700 cursor-pointer"
              />
            </div>
            <p className="text-xs text-slate-600">
              Switches the interface to high-contrast deep black backgrounds with vivid amber/white text and distinct borders for low-vision users.
            </p>
            <Button
              variant={highContrast ? 'gov' : 'outline'}
              size="sm"
              onClick={toggleHighContrast}
            >
              {highContrast ? 'Disable High Contrast' : 'Enable High Contrast'}
            </Button>
          </div>

          {/* Card 3: Dyslexia Friendly Mode */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-purple-50 text-purple-800">
                  <Type className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Dyslexia-Friendly Spacing</h2>
                  <span className="text-xs text-slate-500">{dyslexiaFont ? 'Active' : 'Standard'}</span>
                </div>
              </div>
              <input
                type="checkbox"
                checked={dyslexiaFont}
                onChange={toggleDyslexiaFont}
                className="w-5 h-5 accent-purple-700 cursor-pointer"
              />
            </div>
            <p className="text-xs text-slate-600">
              Applies wider character tracking, expanded word spacing, and increased line height to assist users with reading fatigue or dyslexia.
            </p>
            <Button
              variant={dyslexiaFont ? 'gov' : 'outline'}
              size="sm"
              onClick={toggleDyslexiaFont}
            >
              {dyslexiaFont ? 'Standard Font Spacing' : 'Enable Dyslexia Spacing'}
            </Button>
          </div>

          {/* Card 4: Reduced Motion Mode */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-blue-50 text-blue-800">
                  <MoveHorizontal className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Reduced Motion</h2>
                  <span className="text-xs text-slate-500">{reducedMotion ? 'Animations Off' : 'Standard'}</span>
                </div>
              </div>
              <input
                type="checkbox"
                checked={reducedMotion}
                onChange={toggleReducedMotion}
                className="w-5 h-5 accent-blue-700 cursor-pointer"
              />
            </div>
            <p className="text-xs text-slate-600">
              Disables all decorative transitions, pulsing indicators, and scrolling animations for users prone to vestibular discomfort.
            </p>
            <Button
              variant={reducedMotion ? 'gov' : 'outline'}
              size="sm"
              onClick={toggleReducedMotion}
            >
              {reducedMotion ? 'Restore Animations' : 'Reduce All Motion'}
            </Button>
          </div>

          {/* Card 5: Simplified Language Mode */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-teal-50 text-teal-800">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Simplified Language Mode</h2>
                  <span className="text-xs text-slate-500">{simplifiedLanguage ? 'Enabled' : 'Standard'}</span>
                </div>
              </div>
              <input
                type="checkbox"
                checked={simplifiedLanguage}
                onChange={toggleSimplifiedLanguage}
                className="w-5 h-5 accent-teal-700 cursor-pointer"
              />
            </div>
            <p className="text-xs text-slate-600">
              Replaces legal and administrative technical jargon with straightforward, low-literacy-friendly phrasing.
            </p>
            <Button
              variant={simplifiedLanguage ? 'gov' : 'outline'}
              size="sm"
              onClick={toggleSimplifiedLanguage}
            >
              {simplifiedLanguage ? 'Standard Wording' : 'Use Simple Words'}
            </Button>
          </div>

        </div>

        {/* Flagship Easy Mode (Simplified Mode) Interactive Questionnaire (Req 27, 28, 29, 61) */}
        <div className="bg-amber-50/70 border-2 border-amber-300 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-200 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-amber-200 text-amber-900 font-bold text-xs uppercase">
                  Easy Mode
                </span>
                <h2 className="text-xl sm:text-2xl font-black text-amber-950">
                  Simplified Mode Experience (सरल मोड)
                </h2>
              </div>
              <p className="text-xs text-amber-900 mt-1">
                For elderly, low-literacy, or visually impaired complainants. One question at a time, large touch buttons, audio narration, and zero complex psychiatric jargon.
              </p>
            </div>
            <button
              onClick={() => {
                if (isReadingAloud) stopSpeaking();
                else speakText('क्या आप अभी इस समय सुरक्षित महसूस कर रहे हैं? हाँ, नहीं, या निश्चित नहीं चुनें।');
              }}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-200 hover:bg-amber-300 text-amber-950 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Volume2 className="w-4 h-4 text-amber-800" />
              <span>{isReadingAloud ? 'Stop Audio' : 'Audio Question (आवाज़ में सुनें)'}</span>
            </button>
          </div>

          {/* Single Question Card with Large Targets */}
          <div className="bg-white rounded-2xl border-2 border-amber-200 p-6 sm:p-8 text-center space-y-6 shadow-sm">
            <span className="text-xs font-mono font-bold text-amber-800 bg-amber-100 px-3 py-1 rounded-full uppercase">
              Question 1 of 4 • Domain: Immediate Safety
            </span>
            <h3 className="text-xl sm:text-2xl font-black text-slate-900 leading-snug">
              &quot;Do you feel safe in your home right now?&quot;
            </h3>
            <p className="text-sm font-semibold text-slate-600">
              (क्या आप अभी अपने घर पर सुरक्षित महसूस कर रहे हैं?)
            </p>

            {/* Large One-Action Touch Options (Req 26, 28) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <button
                onClick={() => {
                  speakText('आपने हाँ चुना। आपकी स्थिति सुरक्षित दर्ज की गई है।');
                }}
                className="p-5 rounded-2xl border-2 border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 font-black text-base flex flex-col items-center justify-center gap-2 cursor-pointer transition-all hover:scale-102"
              >
                <div className="w-12 h-12 rounded-full bg-emerald-200 flex items-center justify-center text-emerald-800">
                  ✓
                </div>
                <span>YES (हाँ)</span>
                <span className="text-xs font-normal text-emerald-700">I feel safe</span>
              </button>

              <button
                onClick={() => {
                  speakText('आपने नहीं चुना। तत्काल सहायता और सुरक्षा अधिकारी को सतर्क किया जा रहा है।');
                }}
                className="p-5 rounded-2xl border-2 border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-900 font-black text-base flex flex-col items-center justify-center gap-2 cursor-pointer transition-all hover:scale-102"
              >
                <div className="w-12 h-12 rounded-full bg-rose-200 flex items-center justify-center text-rose-800">
                  ⚠
                </div>
                <span>NO (नहीं)</span>
                <span className="text-xs font-normal text-rose-700">I am unsafe</span>
              </button>

              <button
                onClick={() => {
                  speakText('आपने निश्चित नहीं चुना। एक परामर्शदाता आपसे संपर्क करेगा।');
                }}
                className="p-5 rounded-2xl border-2 border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 font-black text-base flex flex-col items-center justify-center gap-2 cursor-pointer transition-all hover:scale-102"
              >
                <div className="w-12 h-12 rounded-full bg-amber-200 flex items-center justify-center text-amber-800">
                  ?
                </div>
                <span>NOT SURE (पक्का नहीं)</span>
                <span className="text-xs font-normal text-amber-700">Need guidance</span>
              </button>
            </div>
          </div>
        </div>

        {/* Card 5: Text to Speech & Keyboard Nav Guide */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-teal-50 text-teal-800">
                <Keyboard className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">Keyboard Navigation & Screen Reader Shortcuts</h2>
                <span className="text-xs text-slate-500">Accessible without a mouse</span>
              </div>
            </div>
            <button
              onClick={handleTestNarration}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-all cursor-pointer ${
                isReadingAloud ? 'bg-rose-600 text-white' : 'bg-teal-50 text-teal-800 border-teal-200'
              }`}
            >
              <Volume2 className="w-4 h-4" />
              <span>{isReadingAloud ? 'Stop Voice' : 'Test Speech Synthesis'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <strong className="font-mono text-teal-800 block mb-1">Tab / Shift + Tab</strong>
              <span className="text-slate-600">Navigate forward and backward across buttons, forms, and cards.</span>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <strong className="font-mono text-teal-800 block mb-1">Enter / Spacebar</strong>
              <span className="text-slate-600">Activate selected buttons, record audio, and submit statements.</span>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <strong className="font-mono text-teal-800 block mb-1">Escape (ESC)</strong>
              <span className="text-slate-600">Dismiss open dialogs, emergency windows, and notification menus.</span>
            </div>
          </div>

          <div className="pt-2 text-right">
            <Button
              variant="outline"
              size="sm"
              onClick={resetAccessibility}
              leftIcon={<RotateCcw className="w-3.5 h-3.5 text-amber-600" />}
            >
              Reset All Accessibility Settings to Default
            </Button>
          </div>
        </div>

      </div>
    </div>
  );
};
