import React, { useState, useEffect, useRef } from 'react';
import { voiceService } from '../../services/voiceService';
import type { VoiceTranscriptionResult } from '../../services/voiceService';
import {
  Mic, Square, RotateCcw, Play, Pause,
  CheckCircle2, AlertCircle, Loader2, Volume2, Heart
} from 'lucide-react';
import { Button } from './Button';

export type VoiceState =
  | 'Ready'
  | 'Listening'
  | 'Recording'
  | 'Uploading'
  | 'Transcribing'
  | 'Thinking'
  | 'Speaking'
  | 'Complete'
  | 'Error';

interface VoiceRecorderProps {
  languageHint?: string;
  onTranscriptionComplete?: (result: VoiceTranscriptionResult) => void;
  onAudioReady?: (audioBlob: Blob, audioUrl: string) => void;
  autoPlayResponse?: boolean;
  onStateChange?: (state: VoiceState) => void;
}

export const VoiceRecorder: React.FC<VoiceRecorderProps> = ({
  languageHint = 'hi',
  onTranscriptionComplete,
  onAudioReady,
  autoPlayResponse = false,
  onStateChange
}) => {
  const [state, setState] = useState<VoiceState>('Ready');

  useEffect(() => {
    if (onStateChange) onStateChange(state);
  }, [state, onStateChange]);
  const [recordingSeconds, setRecordingSeconds] = useState<number>(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isPlayingRecorded, setIsPlayingRecorded] = useState<boolean>(false);
  const [transcriptionResult, setTranscriptionResult] = useState<VoiceTranscriptionResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [audioLevels, setAudioLevels] = useState<number[]>([15, 25, 40, 60, 45, 30, 20, 35]);

  const timerRef = useRef<any>(null);
  const audioElementRef = useRef<HTMLAudioElement | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (audioContextRef.current) audioContextRef.current.close();
      voiceService.cancelRecording();
    };
  }, [audioUrl]);

  const setupAudioVisualization = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const audioCtx = new AudioCtx();
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 32;
      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);

      audioContextRef.current = audioCtx;
      analyserRef.current = analyser;

      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      const updateWaveform = () => {
        analyser.getByteFrequencyData(dataArray);
        const bars: number[] = [];
        const step = Math.floor(dataArray.length / 8);
        for (let i = 0; i < 8; i++) {
          const val = dataArray[i * step] || 0;
          bars.push(Math.max(12, Math.min(val * 0.45, 64)));
        }
        setAudioLevels(bars);
        animFrameRef.current = requestAnimationFrame(updateWaveform);
      };
      updateWaveform();
    } catch {
      // Fallback synthetic pulses if audio context fails
      const timer = setInterval(() => {
        setAudioLevels([
          12 + Math.random() * 30,
          15 + Math.random() * 45,
          20 + Math.random() * 50,
          25 + Math.random() * 40,
          18 + Math.random() * 35,
          15 + Math.random() * 45,
          12 + Math.random() * 30,
          10 + Math.random() * 25
        ]);
      }, 120);
      return () => clearInterval(timer);
    }
  };

  const startRecording = async () => {
    setErrorMessage(null);
    setAudioUrl(null);
    setTranscriptionResult(null);
    setState('Listening');

    try {
      await voiceService.startRecording();
      setState('Recording');
      setRecordingSeconds(0);
      setupAudioVisualization();

      timerRef.current = setInterval(() => {
        setRecordingSeconds(s => s + 1);
      }, 1000);
    } catch (err: any) {
      console.warn('Microphone access issue:', err);
      setState('Error');
      setErrorMessage('Microphone access was denied or not supported. You can still test with our calibrated benchmark statements.');
    }
  };

  const stopRecording = async () => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }

    try {
      setState('Uploading');
      const { audioBlob: blob, audioUrl: url } = await voiceService.stopRecording();
      setAudioUrl(url);
      if (onAudioReady) onAudioReady(blob, url);
      await processRecording(blob);
    } catch (err: any) {
      setState('Error');
      setErrorMessage(err.message || 'Error processing audio recording.');
    }
  };

  const cancelRecording = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    voiceService.cancelRecording();
    setState('Ready');
    setRecordingSeconds(0);
    setAudioUrl(null);
  };

  const processRecording = async (blob: Blob) => {
    setState('Transcribing');
    try {
      const result = await voiceService.uploadAndTranscribe(blob, languageHint);
      
      setState('Thinking');
      setTimeout(() => {
        setTranscriptionResult(result);
        setState('Complete');
        if (onTranscriptionComplete) onTranscriptionComplete(result);

        if (autoPlayResponse && result.assistant_response && 'speechSynthesis' in window) {
          setState('Speaking');
          const utterance = new SpeechSynthesisUtterance(result.assistant_response);
          utterance.lang = languageHint === 'hi' ? 'hi-IN' : 'en-IN';
          utterance.onend = () => setState('Complete');
          utterance.onerror = () => setState('Complete');
          window.speechSynthesis.speak(utterance);
        }
      }, 600);
    } catch (err: any) {
      setState('Error');
      setErrorMessage('Could not process speech. Please retry.');
    }
  };

  const togglePlayAudio = () => {
    if (!audioElementRef.current || !audioUrl) return;
    if (isPlayingRecorded) {
      audioElementRef.current.pause();
      setIsPlayingRecorded(false);
    } else {
      audioElementRef.current.play();
      setIsPlayingRecorded(true);
    }
  };

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const getStateBadgeStyle = () => {
    switch (state) {
      case 'Recording': return 'bg-rose-100 text-rose-800 animate-pulse';
      case 'Uploading': return 'bg-amber-100 text-amber-800';
      case 'Transcribing': return 'bg-indigo-100 text-indigo-800 animate-pulse';
      case 'Thinking': return 'bg-purple-100 text-purple-800 animate-pulse';
      case 'Speaking': return 'bg-teal-100 text-teal-800 animate-pulse';
      case 'Complete': return 'bg-emerald-100 text-emerald-800';
      case 'Error': return 'bg-red-100 text-red-800';
      default: return 'bg-slate-100 text-slate-700';
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-6">
      
      {/* State Status Banner */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Voice Pipeline:</span>
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold ${getStateBadgeStyle()}`}>
            <span className={`w-2 h-2 rounded-full ${
              state === 'Recording' ? 'bg-rose-600' :
              state === 'Complete' ? 'bg-emerald-600' :
              state === 'Error' ? 'bg-red-600' : 'bg-teal-600'
            }`} />
            <span>{state}</span>
          </span>
        </div>

        {state === 'Recording' && (
          <div className="font-mono text-sm font-bold text-rose-600 flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-600 animate-ping" />
            <span>{formatTimer(recordingSeconds)}</span>
          </div>
        )}
      </div>

      {/* Main Recording Interactive Section */}
      <div className="flex flex-col items-center justify-center py-6 text-center space-y-4">
        
        {/* Pulsing Mic Circle */}
        <div className="relative">
          {state === 'Recording' && (
            <div className="absolute -inset-3 rounded-full bg-rose-400 opacity-30 animate-ping" />
          )}
          <button
            onClick={state === 'Recording' ? stopRecording : startRecording}
            aria-label={state === 'Recording' ? 'Stop recording voice' : 'Start speaking with SAATHI'}
            className={`relative w-20 h-20 rounded-full flex items-center justify-center transition-all transform hover:scale-105 shadow-md cursor-pointer ${
              state === 'Recording'
                ? 'bg-rose-600 hover:bg-rose-700 text-white ring-4 ring-rose-200'
                : 'bg-teal-700 hover:bg-teal-800 text-white ring-4 ring-teal-100'
            }`}
          >
            {state === 'Recording' ? (
              <Square className="w-8 h-8 fill-current" />
            ) : ['Uploading', 'Transcribing', 'Thinking'].includes(state) ? (
              <Loader2 className="w-8 h-8 animate-spin" />
            ) : (
              <Mic className="w-8 h-8" />
            )}
          </button>
        </div>

        {/* Live Audio Waveform Visualization during Recording */}
        {state === 'Recording' && (
          <div className="flex items-end justify-center gap-1 h-12 py-1">
            {audioLevels.map((lvl, idx) => (
              <div
                key={idx}
                style={{ height: `${lvl}px` }}
                className="w-2 bg-rose-500 rounded-full transition-all duration-75"
              />
            ))}
          </div>
        )}

        <div>
          <h3 className="text-base font-bold text-slate-900">
            {state === 'Recording' ? 'Listening to your voice...' :
             state === 'Uploading' ? 'Uploading recording to secure storage...' :
             state === 'Transcribing' ? 'Converting speech to text via ASR...' :
             state === 'Thinking' ? 'Analyzing distress indicators & generating response...' :
             state === 'Speaking' ? 'Assistant is speaking response aloud...' :
             state === 'Complete' ? 'Statement transcribed and analyzed' :
             'Tap to Speak with SAATHI'}
          </h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
            {state === 'Recording' ? 'Speak naturally in your mother tongue. Tap the square button when finished.' :
             state === 'Complete' ? 'Review your transcription, speech features, and assistant response below.' :
             'Press the microphone to express how you are feeling or report intimidation safely.'}
          </p>
        </div>

        {/* Action Controls during recording */}
        {state === 'Recording' && (
          <div className="flex items-center gap-3 pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={cancelRecording}
              leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={stopRecording}
              leftIcon={<Square className="w-3.5 h-3.5" />}
            >
              Finish & Process
            </Button>
          </div>
        )}
      </div>

      {/* Audio Playback Element */}
      {audioUrl && (
        <audio
          ref={audioElementRef}
          src={audioUrl}
          onEnded={() => setIsPlayingRecorded(false)}
          className="hidden"
        />
      )}

      {/* Error state */}
      {state === 'Error' && errorMessage && (
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 text-xs text-rose-800 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold block mb-0.5">Recording Notice:</span>
            <span>{errorMessage}</span>
          </div>
        </div>
      )}

      {/* Response Ready: Transcript & AI Feedback */}
      {state === 'Complete' && transcriptionResult && (
        <div className="space-y-4 pt-2 border-t border-slate-100">
          
          {/* Transcript Box */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Speech Transcription:</span>
              </span>
              <span className="text-[11px] font-mono px-2 py-0.5 bg-white border rounded text-slate-600">
                {transcriptionResult.detected_language} • {(transcriptionResult.confidence * 100).toFixed(0)}% Match
              </span>
            </div>
            <p className="text-sm font-medium text-slate-900 italic">
              &quot;{transcriptionResult.text}&quot;
            </p>

            {/* Speech Prosodic Measurements */}
            <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-200 text-[11px] text-slate-500 font-mono">
              <span className="bg-white px-2 py-0.5 rounded border">
                Pacing: {transcriptionResult.speech_rate_wpm || 108} WPM
              </span>
              <span className="bg-white px-2 py-0.5 rounded border">
                Pause Ratio: {((transcriptionResult.pause_ratio || 0.25) * 100).toFixed(0)}%
              </span>
              <span className="bg-white px-2 py-0.5 rounded border text-teal-800">
                Non-diagnostic behavioral signal
              </span>
            </div>

            {audioUrl && (
              <div className="pt-2 flex items-center gap-2">
                <button
                  onClick={togglePlayAudio}
                  className="text-xs text-teal-700 hover:text-teal-900 font-semibold inline-flex items-center gap-1 bg-teal-50 px-2.5 py-1 rounded-md border border-teal-200 cursor-pointer"
                >
                  {isPlayingRecorded ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                  <span>{isPlayingRecorded ? 'Pause Audio' : 'Play My Voice'}</span>
                </button>
              </div>
            )}
          </div>

          {/* Emotion Analysis Box */}
          {transcriptionResult.emotion_analysis && (
            <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-4 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-indigo-700 flex items-center gap-1.5">
                  <Heart className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Detected Emotion:</span>
                </span>
                <span className="text-[11px] font-mono px-2 py-0.5 bg-white border rounded text-indigo-700">
                  {(transcriptionResult.emotion_analysis.confidence * 100).toFixed(0)}% confidence
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-100 text-indigo-800 border border-indigo-200">
                  {transcriptionResult.emotion_analysis.primary_emotion}
                </span>
                {transcriptionResult.emotion_analysis.secondary_emotion && (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-white text-indigo-700 border border-indigo-200">
                    {transcriptionResult.emotion_analysis.secondary_emotion}
                  </span>
                )}
              </div>
              {transcriptionResult.emotion_analysis.emotion_scores && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {Object.entries(transcriptionResult.emotion_analysis.emotion_scores)
                    .filter(([, score]) => score > 0)
                    .sort(([, a], [, b]) => b - a)
                    .slice(0, 5)
                    .map(([emotion, score]) => (
                      <span key={emotion} className="text-[10px] font-mono text-indigo-700 bg-white px-2 py-0.5 rounded border border-indigo-100">
                        {emotion}: {(score * 100).toFixed(0)}%
                      </span>
                    ))}
                </div>
              )}
              <p className="text-[10px] text-indigo-600 pt-1">
                Non-diagnostic behavioral signal only.
              </p>
            </div>
          )}

          {/* Assistant Voice Response */}
          {transcriptionResult.assistant_response && (
            <div className="bg-teal-900 text-white rounded-xl p-4 space-y-2">
              <div className="flex items-center gap-2 text-teal-200 text-xs font-semibold">
                <Volume2 className="w-3.5 h-3.5" />
                <span>SAATHI Assistant Response:</span>
              </div>
              <p className="text-xs sm:text-sm text-slate-100 leading-relaxed">
                {transcriptionResult.assistant_response}
              </p>
            </div>
          )}

          {/* New Recording Button */}
          <div className="text-right">
            <Button
              variant="outline"
              size="sm"
              onClick={startRecording}
              leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
            >
              Record Another Statement
            </Button>
          </div>
        </div>
      )}

    </div>
  );
};
