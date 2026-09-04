import React, { useState, useEffect, useRef } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useAccessibility } from '../context/AccessibilityContext';
import { chatService } from '../services/chatService';
import type { ChatMessage } from '../types';
import {
  Send, Copy, Check, ArrowLeft, Volume2, UserCheck,
  AlertTriangle, Loader2
} from 'lucide-react';

interface ChatbotPageProps {
  setActiveTab: (tab: string) => void;
  onOpenEmergency: () => void;
}

export const ChatbotPage: React.FC<ChatbotPageProps> = ({
  setActiveTab,
  onOpenEmergency
}) => {
  const { language, t } = useLanguage();
  const { speakText } = useAccessibility();

  const [messages, setMessages] = useState<ChatMessage[]>(chatService.getConversationHistory());
  const [inputText, setInputText] = useState<string>('');
  const [isSending, setIsSending] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isCardMode, setIsCardMode] = useState<boolean>(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isSending]);

  const quickReplies = [
    { label: "I WANT TO TALK", text: "I want to talk about what happened." },
    { label: "I FEEL UNSAFE", text: "I am feeling unsafe right now." },
    { label: "I NEED LEGAL HELP", text: "I need information on legal aid and FIR registration." },
    { label: "I NEED COUNSELLING", text: "I need emotional support and counselling." },
    { label: "I'M NOT SURE", text: "I'm not sure what to do next. Can you help me?" },
  ];

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputText).trim();
    if (!text || isSending) return;

    setInputText('');
    setIsSending(true);

    try {
      await chatService.sendMessage(text, language);
      setMessages(chatService.getConversationHistory());
    } finally {
      setIsSending(false);
    }
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const currentStepNum = Math.min(Math.ceil(messages.length / 2), 5);

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 space-y-6 animate-fade-in flex flex-col h-[calc(100vh-5rem)]">
      
      {/* Header Bar */}
      <div className="bg-white border border-slate-200 p-4 rounded-3xl shadow-2xs flex flex-wrap items-center justify-between gap-3">
        
        <div className="flex items-center gap-3">
          <button
            onClick={() => setActiveTab('support-home')}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
            title="Back to Support Home"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="font-extrabold text-base text-teal-950 flex items-center gap-2">
              SAATHI
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-teal-100 text-teal-800 font-bold">
                Private Support Assistant
              </span>
            </h1>
            <p className="text-xs text-slate-500">
              {t('takeYourTime')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Toggle Card Mode */}
          <button
            onClick={() => setIsCardMode(!isCardMode)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
              isCardMode ? 'bg-teal-700 text-white border-teal-700' : 'bg-slate-100 text-slate-700 border-slate-200'
            }`}
          >
            {isCardMode ? 'Card Mode' : 'Chat Mode'}
          </button>

          <button
            onClick={() => setActiveTab('human-support')}
            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs"
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>Human Support</span>
          </button>
        </div>

      </div>

      {/* Progress Indicator (Simple & Reassuring) */}
      <div className="bg-teal-50 border border-teal-100 px-4 py-2 rounded-2xl flex items-center justify-between text-xs font-medium text-teal-950">
        <span>Getting to know what happened</span>
        <div className="flex items-center gap-1.5 font-bold">
          {[1, 2, 3, 4, 5].map((s) => (
            <span
              key={s}
              className={`w-2.5 h-2.5 rounded-full ${
                s <= currentStepNum ? 'bg-teal-700' : 'bg-teal-200'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Messages Scroll View */}
      <div className="flex-1 bg-white border border-slate-200 rounded-3xl p-4 sm:p-6 overflow-y-auto space-y-4 shadow-sm scrollbar-thin">
        
        {messages.map((msg) => {
          const isUser = msg.sender === 'user';
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[85%] p-4 rounded-3xl text-xs leading-relaxed space-y-2 shadow-2xs ${
                  isUser
                    ? 'bg-teal-700 text-white rounded-br-none'
                    : 'bg-slate-100/90 text-slate-900 border border-slate-200 rounded-bl-none font-serif text-sm'
                }`}
              >
                <p className="whitespace-pre-wrap">{msg.text}</p>

                {/* Patient Safety Alert Indicator */}
                {msg.isEmergencyTrigger && (
                  <div className="mt-2 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-xs space-y-2">
                    <div className="flex items-center gap-1.5 font-bold">
                      <AlertTriangle className="w-4 h-4 text-rose-600" />
                      <span>Your safety is important</span>
                    </div>
                    <p className="text-[11px]">You can speak with a human support officer right now.</p>
                    <button
                      onClick={onOpenEmergency}
                      className="px-3 py-1.5 bg-rose-600 text-white rounded-xl text-xs font-bold cursor-pointer"
                    >
                      Call Emergency 14566
                    </button>
                  </div>
                )}
              </div>

              {/* Message Actions */}
              <div className="flex items-center gap-2 mt-1 px-2 text-[10px] text-slate-400">
                <span>{msg.timestamp}</span>
                {!isUser && (
                  <>
                    <button
                      onClick={() => speakText(msg.text)}
                      className="hover:text-teal-700 cursor-pointer flex items-center gap-1"
                      title="Read aloud"
                    >
                      <Volume2 className="w-3 h-3" />
                      <span>Listen</span>
                    </button>
                    <button
                      onClick={() => handleCopy(msg.id, msg.text)}
                      className="hover:text-teal-700 cursor-pointer flex items-center gap-1"
                      title="Copy"
                    >
                      {copiedId === msg.id ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    </button>
                  </>
                )}
              </div>

            </div>
          );
        })}

        {/* Calm Thinking Message */}
        {isSending && (
          <div className="flex items-center gap-2 text-xs text-teal-800 bg-teal-50 border border-teal-100 p-3 rounded-2xl max-w-xs animate-pulse">
            <Loader2 className="w-4 h-4 animate-spin text-teal-600" />
            <span>Taking a moment to understand...</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Quick Reply Pills */}
      <div className="flex items-center overflow-x-auto gap-2 py-1 scrollbar-none">
        {quickReplies.map((qr, idx) => (
          <button
            key={idx}
            onClick={() => handleSendMessage(qr.text)}
            className="flex-shrink-0 px-3 py-1.5 rounded-full bg-teal-50 hover:bg-teal-100 border border-teal-200 text-teal-950 text-xs font-bold cursor-pointer transition-all shadow-2xs"
          >
            {qr.label}
          </button>
        ))}
      </div>

      {/* Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSendMessage();
        }}
        className="flex items-center gap-2"
      >
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Type your message in your own words..."
          className="flex-1 px-4 py-3 bg-white border border-slate-300 rounded-2xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-teal-600 shadow-2xs"
          disabled={isSending}
        />
        
        {/* Optional Prefer Not to Say Button */}
        <button
          type="button"
          onClick={() => handleSendMessage("I prefer not to say right now.")}
          className="hidden sm:block px-3 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-700 text-xs font-semibold cursor-pointer whitespace-nowrap"
          title="Skip this detail"
        >
          Prefer not to say
        </button>

        <button
          type="submit"
          disabled={!inputText.trim() || isSending}
          className="px-5 py-3 rounded-2xl bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-2 shadow-xs cursor-pointer transition-all"
        >
          <span>Send</span>
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>

    </div>
  );
};
