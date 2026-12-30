import React, { useState } from 'react';
import { Volume2, VolumeX, Mic, MicOff } from 'lucide-react';
import type { Language } from '../types';

const LANG_CODE: Record<Language, string> = {
  en: 'en-IN',
  ta: 'ta-IN',
  hi: 'hi-IN',
};

export const SpeakButton: React.FC<{ text: string; language: Language; label?: string }> = ({
  text,
  language,
  label = 'Listen',
}) => {
  const [speaking, setSpeaking] = useState(false);

  const handleToggle = () => {
    if (!('speechSynthesis' in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = LANG_CODE[language] || 'en-US';
    utter.rate = 0.95;
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={speaking ? 'Stop reading aloud' : label}
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold text-[#087F8C] bg-[#E6F4F5] hover:bg-[#D4ECEF] transition"
    >
      {speaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
      <span>{speaking ? 'Stop' : label}</span>
    </button>
  );
};

interface VoiceMicButtonProps {
  language: Language;
  onTranscript: (text: string) => void;
}

export const VoiceMicButton: React.FC<VoiceMicButtonProps> = ({ language, onTranscript }) => {
  const [listening, setListening] = useState(false);
  const [supported] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return Boolean((window as unknown as Record<string, unknown>).SpeechRecognition || (window as unknown as Record<string, unknown>).webkitSpeechRecognition);
  });

  if (!supported) return null;

  const start = () => {
    const W = window as unknown as {
      SpeechRecognition?: new () => SpeechRec;
      webkitSpeechRecognition?: new () => SpeechRec;
    };
    const SR = W.SpeechRecognition || W.webkitSpeechRecognition;
    if (!SR) return;
    const rec = new SR();
    rec.lang = LANG_CODE[language] || 'en-US';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (e) => {
      const t = e.results?.[0]?.[0]?.transcript;
      if (t) onTranscript(t);
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    setListening(true);
    rec.start();
  };

  return (
    <button
      type="button"
      onClick={start}
      disabled={listening}
      title="Voice input"
      aria-label={listening ? 'Listening for voice input' : 'Start voice input'}
      className={`p-2.5 rounded-xl border transition ${
        listening
          ? 'bg-[#E9B949] border-[#C99A2E] text-[#142B45]'
          : 'bg-white border-[#C8D6E0] text-[#087F8C] hover:bg-[#E6F4F5]'
      }`}
    >
      {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
    </button>
  );
};

interface SpeechRec {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: { results?: ArrayLike<ArrayLike<{ transcript?: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
}
