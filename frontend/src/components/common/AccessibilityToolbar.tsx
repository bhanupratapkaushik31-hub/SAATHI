import React, { useState } from 'react';
import { useAccessibility } from '../../context/AccessibilityContext';
import {
  Volume2, VolumeX, Eye, Sparkles, RotateCcw,
  ChevronDown, ChevronUp, Accessibility,
  Type, MoveHorizontal, Mic, X
} from 'lucide-react';

export const AccessibilityToolbar: React.FC = () => {
  const {
    fontSize,
    increaseFontSize,
    decreaseFontSize,
    setFontSize,
    highContrast,
    toggleHighContrast,
    dyslexiaFont,
    toggleDyslexiaFont,
    reducedMotion,
    toggleReducedMotion,
    simplifiedLanguage,
    toggleSimplifiedLanguage,
    isReadingAloud,
    speakText,
    stopSpeaking,
    voiceModeActive,
    toggleVoiceMode,
    resetAccessibility
  } = useAccessibility();

  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [isDismissed, setIsDismissed] = useState<boolean>(() => {
    return localStorage.getItem('saarthi_accessibility_dismissed') === 'true';
  });

  const handleDismiss = () => {
    setIsDismissed(true);
    localStorage.setItem('saarthi_accessibility_dismissed', 'true');
  };

  const handleRestore = () => {
    setIsDismissed(false);
    localStorage.setItem('saarthi_accessibility_dismissed', 'false');
  };

  const handleReadCurrentPage = () => {
    if (isReadingAloud) {
      stopSpeaking();
    } else {
      // Find main content or header text to read
      const mainEl = document.querySelector('main') || document.body;
      const textToRead = mainEl.innerText.slice(0, 1500); // Read first chunk
      speakText(textToRead);
    }
  };

  if (isDismissed) {
    return (
      <button
        onClick={handleRestore}
        className="fixed bottom-4 left-4 z-50 bg-slate-900/90 hover:bg-slate-900 text-teal-300 border border-slate-700 shadow-xl px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all hover:scale-105 backdrop-blur-xs"
        title="Show Accessibility Mode Toolbar (Font, Contrast, Audio)"
        aria-label="Show Accessibility Mode"
      >
        <Accessibility className="w-3.5 h-3.5 text-teal-400" />
        <span className="text-[11px]">Accessibility Mode</span>
      </button>
    );
  }

  return (
    <aside
      aria-label="Accessibility Options and Tools"
      className="w-full max-w-full overflow-x-hidden bg-slate-900 text-white text-xs border-b border-slate-800 transition-all duration-200"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between py-1.5 gap-2 flex-wrap">
          
          {/* Left Title & Status */}
          <div className="flex items-center gap-2">
            <span className="p-1 rounded bg-teal-800 text-teal-200 flex items-center gap-1 font-semibold text-[11px]">
              <Accessibility className="w-3.5 h-3.5" />
              <span>Accessibility Mode</span>
            </span>
            <span className="text-[11px] text-slate-400 hidden sm:inline">
              WCAG 2.1 AA Compliant • Assistive Tools
            </span>
          </div>

          {/* Quick Action Icons */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {/* Font Size controls */}
            <div className="inline-flex items-center bg-slate-800 rounded-md p-0.5 border border-slate-700">
              <button
                onClick={decreaseFontSize}
                title="Decrease text size (Font -)"
                aria-label="Decrease text size"
                className={`px-2 py-0.5 rounded text-[11px] font-bold transition-colors ${
                  fontSize === 'normal' ? 'text-slate-500' : 'text-slate-200 hover:text-white hover:bg-slate-700'
                }`}
              >
                A-
              </button>
              <button
                onClick={() => setFontSize('normal')}
                title="Default text size"
                aria-label="Default text size"
                className={`px-2 py-0.5 rounded text-[11px] font-semibold transition-colors ${
                  fontSize === 'normal' ? 'bg-teal-700 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                A
              </button>
              <button
                onClick={increaseFontSize}
                title="Increase text size (Font +)"
                aria-label="Increase text size"
                className={`px-2 py-0.5 rounded text-[11px] font-bold transition-colors ${
                  fontSize === 'extra-large' ? 'text-slate-500' : 'text-slate-200 hover:text-white hover:bg-slate-700'
                }`}
              >
                A+
              </button>
            </div>

            {/* High Contrast */}
            <button
              onClick={toggleHighContrast}
              title={highContrast ? 'Disable high contrast' : 'Enable high contrast (WCAG AAA)'}
              aria-label="Toggle high contrast"
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium flex items-center gap-1 transition-all border ${
                highContrast
                  ? 'bg-amber-400 text-slate-950 font-bold border-amber-300'
                  : 'bg-slate-800 text-slate-300 hover:text-white border-slate-700'
              }`}
            >
              <Eye className="w-3 h-3" />
              <span>High Contrast</span>
            </button>

            {/* Read Aloud / Stop Reading */}
            <button
              onClick={handleReadCurrentPage}
              title={isReadingAloud ? 'Stop reading aloud' : 'Read screen text aloud'}
              aria-label={isReadingAloud ? 'Stop reading aloud' : 'Read screen text aloud'}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium flex items-center gap-1 transition-all border ${
                isReadingAloud
                  ? 'bg-rose-600 text-white animate-pulse border-rose-500'
                  : 'bg-slate-800 text-slate-300 hover:text-white border-slate-700'
              }`}
            >
              {isReadingAloud ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
              <span>{isReadingAloud ? 'Stop Audio' : 'Read Aloud'}</span>
            </button>

            {/* More Options Toggle */}
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              aria-expanded={isExpanded}
              aria-label="Toggle more accessibility options"
              className="p-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 cursor-pointer"
              title="More accessibility tools"
            >
              {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>

            {/* Close / Dismiss Toolbar */}
            <button
              onClick={handleDismiss}
              aria-label="Hide accessibility toolbar"
              title="Hide Accessibility Toolbar"
              className="p-1 rounded-md bg-slate-800 hover:bg-rose-900/60 hover:text-rose-200 text-slate-400 border border-slate-700 transition-colors cursor-pointer ml-1"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Expanded Drawer for additional accommodations */}
        {isExpanded && (
          <div className="py-3 border-t border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
            {/* Dyslexia Mode */}
            <button
              onClick={toggleDyslexiaFont}
              className={`p-2 rounded-lg border text-left flex items-center justify-between transition-colors ${
                dyslexiaFont
                  ? 'bg-teal-900/60 border-teal-500 text-teal-100 font-semibold'
                  : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-750'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <Type className="w-3.5 h-3.5 text-teal-400" />
                <span>Dyslexia Spacing</span>
              </span>
              <span className={`w-2 h-2 rounded-full ${dyslexiaFont ? 'bg-teal-400' : 'bg-slate-600'}`} />
            </button>

            {/* Reduced Motion */}
            <button
              onClick={toggleReducedMotion}
              className={`p-2 rounded-lg border text-left flex items-center justify-between transition-colors ${
                reducedMotion
                  ? 'bg-teal-900/60 border-teal-500 text-teal-100 font-semibold'
                  : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-750'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <MoveHorizontal className="w-3.5 h-3.5 text-teal-400" />
                <span>Reduce Motion</span>
              </span>
              <span className={`w-2 h-2 rounded-full ${reducedMotion ? 'bg-teal-400' : 'bg-slate-600'}`} />
            </button>

            {/* Simplified Language */}
            <button
              onClick={toggleSimplifiedLanguage}
              className={`p-2 rounded-lg border text-left flex items-center justify-between transition-colors ${
                simplifiedLanguage
                  ? 'bg-teal-900/60 border-teal-500 text-teal-100 font-semibold'
                  : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-750'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-teal-400" />
                <span>Simple Words Mode</span>
              </span>
              <span className={`w-2 h-2 rounded-full ${simplifiedLanguage ? 'bg-teal-400' : 'bg-slate-600'}`} />
            </button>

            {/* Voice Mode Toggle */}
            <button
              onClick={toggleVoiceMode}
              className={`p-2 rounded-lg border text-left flex items-center justify-between transition-colors ${
                voiceModeActive
                  ? 'bg-teal-900/60 border-teal-500 text-teal-100 font-semibold'
                  : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-750'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <Mic className="w-3.5 h-3.5 text-teal-400" />
                <span>Voice Nav Mode</span>
              </span>
              <span className={`w-2 h-2 rounded-full ${voiceModeActive ? 'bg-teal-400' : 'bg-slate-600'}`} />
            </button>

            {/* Reset All Settings */}
            <button
              onClick={resetAccessibility}
              className="p-2 rounded-lg border bg-slate-800 border-slate-700 text-slate-300 hover:text-white hover:bg-slate-700 text-left flex items-center justify-between"
            >
              <span className="flex items-center gap-1.5">
                <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
                <span>Reset Defaults</span>
              </span>
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};
