import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { SUPPORTED_INDIAN_LANGUAGES } from '../../services/languageService';
import type { LanguageOption } from '../../services/languageService';
import { Globe, Search, Check, Mic, FileText, ArrowLeft } from 'lucide-react';

interface Props {
  setActiveTab: (tab: string) => void;
}

export const LanguageSelectorPage: React.FC<Props> = ({ setActiveTab }) => {
  const { language, setLanguage } = useLanguage();
  const [searchQuery, setSearchQuery] = useState<string>('');

  const filteredLanguages = SUPPORTED_INDIAN_LANGUAGES.filter(l =>
    l.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    l.nativeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    l.script.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSelect = (code: any) => {
    setLanguage(code);
    setActiveTab('support-home');
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-8 animate-fade-in">
      
      {/* Back Button */}
      <button
        onClick={() => setActiveTab('support-home')}
        className="flex items-center gap-1.5 text-xs font-bold text-teal-800 hover:text-teal-950 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Support Home</span>
      </button>

      {/* Header */}
      <div className="text-center space-y-3">
        <div className="w-16 h-16 rounded-3xl bg-teal-100 text-teal-800 flex items-center justify-center mx-auto shadow-xs">
          <Globe className="w-8 h-8 text-teal-700" />
        </div>
        <h1 className="text-3xl font-extrabold text-teal-950 font-serif">
          Select Your Language / भाषा चुनें
        </h1>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          SAATHI supports 22 Eighth Schedule Indian languages, Hinglish, and English.
        </p>
      </div>

      {/* Search Input Bar */}
      <div className="max-w-md mx-auto relative">
        <Search className="w-5 h-5 text-slate-400 absolute left-4 top-3.5" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="🔍 Search language / भाषा खोजें..."
          className="w-full pl-12 pr-4 py-3 bg-white border border-slate-300 rounded-2xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-teal-600 shadow-2xs"
        />
      </div>

      {/* Language Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
        {filteredLanguages.map((lang: LanguageOption) => {
          const isSelected = language === lang.code;
          return (
            <button
              key={lang.code}
              onClick={() => handleSelect(lang.code)}
              className={`p-4 rounded-2xl text-left border transition-all cursor-pointer flex flex-col justify-between space-y-3 ${
                isSelected
                  ? 'bg-gradient-to-br from-teal-50 to-emerald-50 border-teal-600 ring-2 ring-teal-600/30 shadow-sm'
                  : 'bg-white border-slate-200 hover:border-teal-300 hover:shadow-xs'
              }`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-2xl font-bold text-teal-950 block">
                    {lang.nativeName}
                  </span>
                  <span className="text-xs font-semibold text-slate-500 block mt-0.5">
                    {lang.name} • {lang.script}
                  </span>
                </div>
                {isSelected && (
                  <div className="w-6 h-6 rounded-full bg-teal-600 text-white flex items-center justify-center">
                    <Check className="w-4 h-4" />
                  </div>
                )}
              </div>

              {/* Capability Badges */}
              <div className="flex items-center gap-2 text-[10px] font-bold">
                <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                  <FileText className="w-3 h-3" />
                  ✓ Text available
                </span>
                {lang.voiceAvailable ? (
                  <span className="px-2 py-0.5 rounded bg-teal-100 text-teal-800 border border-teal-200 flex items-center gap-1">
                    <Mic className="w-3 h-3" />
                    ✓ Voice available
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-500 border border-slate-200">
                    Text mode only
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

    </div>
  );
};
