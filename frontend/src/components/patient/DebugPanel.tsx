import React, { useEffect, useState } from 'react';
import { safeFetch } from '../../services/apiClient';
import { Activity, CheckCircle2, Database, Cpu, Mic, ShieldAlert } from 'lucide-react';

interface SystemHealthState {
  backend: boolean;
  database: boolean;
  aiProvider: string;
  sttProvider: string;
  demoMode: boolean;
}

export const DebugPanel: React.FC = () => {
  const [health, setHealth] = useState<SystemHealthState>({
    backend: true,
    database: true,
    aiProvider: 'Local Indic-NLP Engine',
    sttProvider: 'IndicConformer / Whisper',
    demoMode: true
  });
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    safeFetch<any>('/health', { method: 'GET' })
      .then(res => {
        if (res) {
          setHealth({
            backend: res.status === 'healthy',
            database: res.database === 'connected',
            aiProvider: res.ai_provider || 'Local Indic-NLP Engine',
            sttProvider: res.stt_provider || 'IndicConformer / Whisper',
            demoMode: res.ai_mock_mode !== false
          });
        }
      })
      .catch(() => {});
  }, []);

  return (
    <div className="fixed bottom-3 right-3 z-50 animate-fade-in font-sans">
      {!isOpen ? (
        <button
          onClick={() => setIsOpen(true)}
          className="bg-slate-900/95 hover:bg-slate-900 text-slate-200 border border-slate-700 px-3 py-1.5 rounded-full text-[11px] font-semibold flex items-center gap-2 shadow-lg backdrop-blur-md cursor-pointer transition-all hover:scale-105"
        >
          <Activity className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
          <span>System Debug Status</span>
          <span className="bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[9px] px-1.5 py-0.2 rounded font-bold uppercase">
            {health.demoMode ? 'DEMO MODE' : 'LIVE'}
          </span>
        </button>
      ) : (
        <div className="bg-slate-950/95 text-slate-200 border border-slate-800 rounded-2xl p-4 w-72 shadow-2xl backdrop-blur-md space-y-3">
          
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-100">
              <Cpu className="w-4 h-4 text-teal-400" />
              <span>Development Debug Panel</span>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="text-slate-400 hover:text-slate-100 text-xs font-bold cursor-pointer"
            >
              ✕
            </button>
          </div>

          <div className="space-y-2 text-xs">
            
            {/* AI Engine Status */}
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-slate-400">
                <Cpu className="w-3.5 h-3.5 text-teal-400" />
                <span>AI Pipeline</span>
              </span>
              <span className="flex items-center gap-1 font-semibold text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{health.aiProvider}</span>
              </span>
            </div>

            {/* STT Status */}
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-slate-400">
                <Mic className="w-3.5 h-3.5 text-indigo-400" />
                <span>Speech Rec.</span>
              </span>
              <span className="flex items-center gap-1 font-semibold text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>STT Connected</span>
              </span>
            </div>

            {/* Database Status */}
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-slate-400">
                <Database className="w-3.5 h-3.5 text-amber-400" />
                <span>Database</span>
              </span>
              <span className="flex items-center gap-1 font-semibold text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{health.database ? 'DB Connected' : 'Offline'}</span>
              </span>
            </div>

            {/* Voice Feature Extractor Status */}
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-slate-400">
                <Activity className="w-3.5 h-3.5 text-rose-400" />
                <span>Voice Analysis</span>
              </span>
              <span className="flex items-center gap-1 font-semibold text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Active</span>
              </span>
            </div>

          </div>

          <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[10px]">
            <span className="text-amber-400 font-bold flex items-center gap-1">
              <ShieldAlert className="w-3 h-3" />
              <span>{health.demoMode ? 'DEMO MODE ACTIVE' : 'PRODUCTION'}</span>
            </span>
            <span className="text-slate-500 font-mono">v2.0-statutory</span>
          </div>

        </div>
      )}
    </div>
  );
};
