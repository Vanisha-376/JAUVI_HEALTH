import React, { useEffect, useRef, useState } from 'react';
import { Send, Trash2, AlertTriangle, BookOpen, Bot } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { LANGUAGE_LABELS } from '../lib/i18n';
import type { Language } from '../types';
import { SpeakButton, VoiceMicButton } from '../components/VoiceControls';

interface ChatMsg {
  id: number;
  role: 'user' | 'assistant';
  language: Language;
  content: string;
  urgent_flag: boolean;
  sources: string[];
  created_at: string | null;
}

interface AssistantPageProps {
  language: Language;
}

export const AssistantPage: React.FC<AssistantPageProps> = ({ language }) => {
  const [chatLang, setChatLang] = useState<Language>(language);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [quickPrompts, setQuickPrompts] = useState<Record<string, string[]>>({});
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setChatLang(language);
  }, [language]);

  const loadHistory = async () => {
    try {
      const res = await apiFetch<{ messages: ChatMsg[]; quick_prompts: Record<string, string[]> }>('/api/assistant/history');
      setMessages(res.messages);
      setQuickPrompts(res.quick_prompts || {});
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load assistant history.');
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (textToSend?: string) => {
    const query = (textToSend ?? input).trim();
    if (!query || sending) return;
    setError(null);
    setSending(true);
    setInput('');
    const optimistic: ChatMsg = {
      id: Date.now(),
      role: 'user',
      language: chatLang,
      content: query,
      urgent_flag: false,
      sources: [],
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimistic]);
    try {
      const res = await apiFetch<{ reply: ChatMsg }>('/api/assistant/ask', {
        method: 'POST',
        body: JSON.stringify({ message: query, language: chatLang }),
      });
      setMessages((prev) => [...prev, res.reply]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Assistant request failed.');
    } finally {
      setSending(false);
    }
  };

  const handleClear = async () => {
    await apiFetch('/api/assistant/history', { method: 'DELETE' });
    setMessages([]);
  };

  const prompts = quickPrompts[chatLang] || quickPrompts.en || [];

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#142B45]">Universal Multilingual Healthcare Assistant</h2>
          <p className="text-sm text-[#52677C] mt-1">
            Retrieval-grounded health education in English, Tamil (தமிழ்), and Hindi (हिन्दी) with urgent red-flag detection & voice support.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            aria-label="Assistant language"
            value={chatLang}
            onChange={(e) => setChatLang(e.target.value as Language)}
            className="jauvi-input !w-auto text-xs font-semibold"
          >
            {(['en', 'ta', 'hi'] as Language[]).map((l) => (
              <option key={l} value={l}>{LANGUAGE_LABELS[l]}</option>
            ))}
          </select>
          {messages.length > 0 && (
            <button type="button" onClick={handleClear} className="jauvi-btn-secondary px-3 py-2 text-xs flex items-center gap-1.5">
              <Trash2 className="w-3.5 h-3.5" /> Clear
            </button>
          )}
        </div>
      </div>

      {/* Quick Prompts */}
      <div className="flex flex-wrap gap-2">
        {prompts.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => sendMessage(p)}
            className="px-3 py-1.5 rounded-full text-xs font-medium bg-white border border-[#DDE6EC] hover:border-[#087F8C] hover:bg-[#E6F4F5]/60 text-[#142B45] transition"
          >
            {p}
          </button>
        ))}
      </div>

      {/* Chat Container */}
      <div className="jauvi-card flex flex-col h-[520px] overflow-hidden">
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center text-[#627D98] gap-2 px-6">
              <div className="w-12 h-12 rounded-2xl bg-[#E6F4F5] text-[#087F8C] flex items-center justify-center">
                <Bot className="w-6 h-6" />
              </div>
              <p className="text-sm font-semibold text-[#142B45]">Ask a verified question about jaundice</p>
              <p className="text-xs max-w-md">
                Answers are grounded on curated public-health references (WHO, CDC, AAP 2022, MedlinePlus). The assistant will never prescribe medication or invent facts.
              </p>
            </div>
          ) : (
            messages.map((m) => (
              <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed space-y-2 ${
                    m.role === 'user'
                      ? 'bg-[#087F8C] text-white'
                      : m.urgent_flag
                      ? 'bg-red-50 border border-red-300 text-red-950'
                      : 'bg-[#F5F8FA] border border-[#E5EDF2] text-[#142B45]'
                  }`}
                >
                  {m.urgent_flag && (
                    <div className="flex items-center gap-1.5 text-xs font-bold text-red-800">
                      <AlertTriangle className="w-4 h-4" /> Urgent Medical Safety Notice Triggered
                    </div>
                  )}
                  <p className="m-0 whitespace-pre-line">{m.content}</p>
                  {m.role === 'assistant' && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-black/10">
                      <div className="flex items-center gap-1 text-[11px] text-[#52677C]">
                        <BookOpen className="w-3 h-3" />
                        <span>{m.sources.length > 0 ? m.sources.join(' · ') : 'Public health reference'}</span>
                      </div>
                      <SpeakButton text={m.content} language={m.language} label="Listen" />
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
          <div ref={bottomRef} />
        </div>

        {error && <div className="px-4 py-2 bg-red-50 text-red-800 text-xs border-t border-red-200">{error}</div>}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="p-3 border-t border-[#DDE6EC] bg-white flex items-center gap-2"
        >
          <VoiceMicButton language={chatLang} onTranscript={(txt) => setInput((prev) => (prev ? `${prev} ${txt}` : txt))} />
          <input
            className="jauvi-input flex-1"
            placeholder={
              chatLang === 'ta'
                ? 'மஞ்சள் காமாலை பற்றி கேளுங்கள்...'
                : chatLang === 'hi'
                ? 'पीलिया के बारे में पूछें...'
                : 'Ask about jaundice signs, newborn safety, labs, or camera limits...'
            }
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={sending}
          />
          <button type="submit" disabled={sending || !input.trim()} className="jauvi-btn-primary px-4 py-2.5 text-sm flex items-center gap-1.5">
            <Send className="w-4 h-4" /> <span className="hidden sm:inline">Send</span>
          </button>
        </form>
      </div>
    </div>
  );
};
