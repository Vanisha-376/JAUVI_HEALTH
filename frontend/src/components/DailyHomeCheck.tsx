import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Droplets,
  Eye,
  Heart,
  RotateCcw,
  Sun,
  Upload,
  CircleDot,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { SpeakButton } from './VoiceControls';
import type { Language, PatientProfile } from '../types';

interface DailyHomeCheckProps {
  language: Language;
  patient: PatientProfile | null;
  onSaved?: () => void;
}

type EyeChoice = 'clear' | 'mild' | 'yellow' | 'unsure';
type PeeChoice = 'light' | 'dark_yellow' | 'tea';
type PoopChoice = 'normal' | 'pale' | 'unsure';
type EnergyChoice = 'fine' | 'tired' | 'sleepy_urgent';

type LightVerdict = {
  tone: 'good' | 'yellow' | 'blue' | 'dark';
  title: string;
  tip: string;
  r: number;
  g: number;
  b: number;
};

const COPY: Record<
  Language,
  {
    eyebrow: string;
    heading: string;
    lead: string;
    paperTitle: string;
    paperHint: string;
    checkLightBtn: string;
    uploadLightBtn: string;
    useCameraBtn: string;
    takeSnapBtn: string;
    resetLight: string;
    lightGood: [string, string];
    lightYellow: [string, string];
    lightBlue: [string, string];
    lightDark: [string, string];
    cluesHeading: string;
    eyeQ: string;
    eyeOpts: Record<EyeChoice, string>;
    peeQ: string;
    peeOpts: Record<PeeChoice, string>;
    poopQ: string;
    poopOpts: Record<PoopChoice, string>;
    poopTag: string;
    energyQ: string;
    energyOpts: Record<EnergyChoice, string>;
    resultTitle: string;
    goNowTitle: string;
    goNowBody: string;
    seeSoonTitle: string;
    seeSoonBody: string;
    calmTitle: string;
    calmBody: string;
    askDoctorTitle: string;
    askPoints: string[];
    saveBtn: string;
    savedMsg: string;
    listenLabel: string;
    whyMatters: string;
  }
> = {
  en: {
    eyebrow: 'Everyday Home Check · Inspired by rural & global care',
    heading: 'The tiny things people check at home — without guessing.',
    lead: 'Most families check under a yellow bedroom bulb and look only at eyes. Start with a plain white sheet of paper and 4 everyday clues.',
    paperTitle: '1. The White-Paper Light Test',
    paperHint: 'Hold plain white paper (or cloth) where you plan to look. Warm bulbs fool human eyes and phone cameras.',
    checkLightBtn: 'Test Room Light',
    uploadLightBtn: 'Pick Photo',
    useCameraBtn: 'Live Camera',
    takeSnapBtn: 'Check This Light',
    resetLight: 'Test Again',
    lightGood: ['Good natural light', 'This light is balanced — it will not add a fake yellow tint.'],
    lightYellow: ['Yellow room light detected', 'This bulb adds a warm tint that can trick your eyes. Step near a window in daylight.'],
    lightBlue: ['Cool / blue light detected', 'Very blue light can hide mild yellowing. Move near soft natural daylight.'],
    lightDark: ['Too dark to tell', 'Shadows hide subtle changes. Turn on an even white light or step near a window.'],
    cluesHeading: '2. Tap 4 everyday clues (no medical words)',
    eyeQ: 'Whites of the eyes',
    eyeOpts: { clear: 'Looks clear', mild: 'A little yellow', yellow: 'Clearly yellow', unsure: 'Not sure' },
    peeQ: 'Urine (pee) colour',
    peeOpts: { light: 'Clear / light', dark_yellow: 'Dark yellow', tea: 'Brown / tea-like' },
    poopQ: 'Stool (poop) colour',
    poopOpts: { normal: 'Yellow / brown', pale: 'Pale / white / clay', unsure: 'Not sure' },
    poopTag: 'Used in Japan & Taiwan home cards',
    energyQ: 'Energy & feeding',
    energyOpts: { fine: 'Active & eating well', tired: 'More tired than usual', sleepy_urgent: 'Hard to wake / won’t feed / fever' },
    resultTitle: 'Simple Family Summary',
    goNowTitle: 'Please see a doctor today',
    goNowBody: 'You tapped signs that need a prompt check with a doctor or clinic (especially for babies, never wait overnight).',
    seeSoonTitle: 'Plan a clinic visit & simple blood check',
    seeSoonBody: 'One or more everyday clues stand out. A quick clinic visit and simple blood test give clear answers.',
    calmTitle: 'Keep watching calmly',
    calmBody: 'Nothing urgent was tapped right now. Check again in daylight tomorrow and see a doctor anytime something feels wrong.',
    askDoctorTitle: 'Simple questions to bring to the doctor',
    askPoints: [
      'Do we need a simple bilirubin blood test today?',
      'Could lighting, feeding, or a medicine be behind what we noticed?',
      'Which signs mean we should come back right away?',
    ],
    saveBtn: 'Save to Timeline',
    savedMsg: 'Saved to your timeline.',
    listenLabel: 'Read Aloud',
    whyMatters: 'Works even offline — runs right on your phone.',
  },
  ta: {
    eyebrow: 'தினசரி வீட்டுச் சரிபார்ப்பு · கிராமப்புற & உலகளாவிய அனுபவம்',
    heading: 'வீட்டில் பலர் தவறவிடும் சிறிய அறிகுறிகள் — எளிமையாக.',
    lead: 'பல குடும்பங்கள் மஞ்சள் பல்ப் வெளிச்சத்தில் கண்களை மட்டுமே பார்க்கிறார்கள். ஒரு வெள்ளைத் தாள் மற்றும் 4 எளிய அறிகுறிகளுடன் தொடங்குங்கள்.',
    paperTitle: '1. வெள்ளைத் தாள் வெளிச்சச் சோதனை',
    paperHint: 'ஒரு வெள்ளைத் தாளை (அல்லது துணியை) அந்த வெளிச்சத்தில் காட்டுங்கள். மஞ்சள் பல்ப் கண்களை ஏமாற்றும்.',
    checkLightBtn: 'வெளிச்சம் சரிபார்',
    uploadLightBtn: 'புகைப்படம் எடு',
    useCameraBtn: 'கேமரா திற',
    takeSnapBtn: 'இந்த வெளிச்சத்தைப் பார்',
    resetLight: 'மீண்டும் பார்',
    lightGood: ['நல்ல இயற்கை வெளிச்சம்', 'இந்த வெளிச்சம் சரியாக உள்ளது; தவறான மஞ்சள் நிறம் சேராது.'],
    lightYellow: ['மஞ்சள் அறை வெளிச்சம்', 'இந்த பல்ப் மஞ்சள் நிறத்தைக் கூட்டும். ஜன்னல் அருகே பகல் வெளிச்சத்தில் பார்க்கவும்.'],
    lightBlue: ['நீல நிற வெளிச்சம்', 'இந்த வெளிச்சம் லேசான மஞ்சள் நிறத்தை மறைக்கும். இயற்கை வெளிச்சத்திற்குச் செல்லவும்.'],
    lightDark: ['மிக இருட்டாக உள்ளது', 'நிழலில் நிறம் சரியாகத் தெரியாது. நல்ல வெளிச்சத்திற்குச் செல்லவும்.'],
    cluesHeading: '2. தினசரி 4 அறிகுறிகளைத் தட்டவும்',
    eyeQ: 'கண்களின் வெள்ளைப் பகுதி',
    eyeOpts: { clear: 'தெளிவாக உள்ளது', mild: 'லேசான மஞ்சள்', yellow: 'தெளிவான மஞ்சள்', unsure: 'தெரியவில்லை' },
    peeQ: 'சிறுநீர் நிறம்',
    peeOpts: { light: 'தெளிவு / லேசானது', dark_yellow: 'அடர் மஞ்சள்', tea: 'டீ / பழுப்பு நிறம்' },
    poopQ: 'மலம் நிறம்',
    poopOpts: { normal: 'மஞ்சள் / பழுப்பு', pale: 'வெளிர் / வெள்ளை', unsure: 'தெரியவில்லை' },
    poopTag: 'ஜப்பான் & தைவான் வீட்டு அட்டை முறை',
    energyQ: 'சுறுசுறுப்பு & உணவு / பால்',
    energyOpts: { fine: 'நன்றாக உள்ளது', tired: 'சோர்வாக உள்ளது', sleepy_urgent: 'எழுப்ப சிரமம் / பால் குடிக்காமை / காய்ச்சல்' },
    resultTitle: 'குடும்பத்திற்கான எளிய சுருக்கம்',
    goNowTitle: 'இன்றே மருத்துவரைப் பார்க்கவும்',
    goNowBody: 'நீங்கள் குறிப்பிட்ட அறிகுறிகளுக்கு உடனடி மருத்துவர் ஆலோசனை அவசியம் (குறிப்பாகக் குழந்தைகளுக்குத் தாமதிக்க வேண்டாம்).',
    seeSoonTitle: 'மருத்துவர் சந்திப்பு & இரத்தப் பரிசோதனை',
    seeSoonBody: 'சில அறிகுறிகள் தெரிகின்றன. எளிய இரத்தப் பரிசோதனை தெளிவான பதிலைத் தரும்.',
    calmTitle: 'அமைதியாகக் கவனிக்கவும்',
    calmBody: 'இப்போது அவசர அறிகுறி இல்லை. நாளை பகல் வெளிச்சத்தில் மீண்டும் கவனிக்கவும்.',
    askDoctorTitle: 'மருத்துவரிடம் கேட்க எளிய கேள்விகள்',
    askPoints: [
      'இன்று பிலிரூபின் இரத்தப் பரிசோதனை தேவையா?',
      'வெளிச்சம், உணவு அல்லது மருந்து இதற்குக் காரணமா?',
      'எந்த அறிகுறி வந்தால் உடனே திரும்ப வர வேண்டும்?',
    ],
    saveBtn: 'பதிவில் சேமி',
    savedMsg: 'பதிவில் சேமிக்கப்பட்டது.',
    listenLabel: 'கேள்',
    whyMatters: 'இணையம் இல்லாமலும் உங்கள் போனிலேயே வேலை செய்யும்.',
  },
  hi: {
    eyebrow: 'रोज़मर्रा की घरेलू जांच · ग्रामीण व वैश्विक अनुभव',
    heading: 'घर पर छूट जाने वाले छोटे संकेत — अब आसान शब्दों में।',
    lead: 'अधिकतर परिवार पीले बल्ब में सिर्फ आंखें देखते हैं। एक सादे सफेद कागज़ और 4 आसान संकेतों से शुरुआत करें।',
    paperTitle: '1. सफेद कागज़ रोशनी जांच',
    paperHint: 'जहां आप देखना चाहते हैं वहां एक सफेद कागज़ (या कपड़ा) रखें। पीला बल्ब आंखों और कैमरे को धोखा देता है।',
    checkLightBtn: 'रोशनी जांचें',
    uploadLightBtn: 'फोटो चुनें',
    useCameraBtn: 'कैमरा खोलें',
    takeSnapBtn: 'यह रोशनी देखें',
    resetLight: 'फिर से जांचें',
    lightGood: ['अच्छी प्राकृतिक रोशनी', 'यह रोशनी संतुलित है और झूठा पीलापन नहीं दिखाती।'],
    lightYellow: ['पीली कमरे की रोशनी', 'यह बल्ब पीलापन बढ़ाकर दिखा सकता है। खिड़की के पास दिन की रोशनी में देखें।'],
    lightBlue: ['नीली / ठंडी रोशनी', 'बहुत नीली रोशनी हल्के पीलेपन को छिपा सकती है। सामान्य दिन की रोशनी में जाएं।'],
    lightDark: ['बहुत अंधेरा है', 'छाया में रंग सही नहीं दिखता। खिड़की के पास या अच्छी रोशनी में देखें।'],
    cluesHeading: '2. रोज़ के 4 आसान संकेत चुनें',
    eyeQ: 'आंखों का सफेद भाग',
    eyeOpts: { clear: 'साफ है', mild: 'हल्का पीला', yellow: 'साफ पीला', unsure: 'पता नहीं' },
    peeQ: 'पेशाब का रंग',
    peeOpts: { light: 'हल्का / साफ', dark_yellow: 'गहरा पीला', tea: 'चाय जैसा गहरा' },
    poopQ: 'मल (पॉटी) का रंग',
    poopOpts: { normal: 'पीला / भूरा', pale: 'हल्का / सफेद / मिट्टी जैसा', unsure: 'पता नहीं' },
    poopTag: 'जापान व ताइवान घरेलू कार्ड से प्रेरित',
    energyQ: 'चुस्ती और खाना / दूध',
    energyOpts: { fine: 'ठीक व सक्रिय', tired: 'थकान ज्यादा', sleepy_urgent: 'जगाने में दिक्कत / दूध न पीना / बुखार' },
    resultTitle: 'परिवार के लिए सरल सारांश',
    goNowTitle: 'कृपया आज ही डॉक्टर से मिलें',
    goNowBody: 'आपने जो संकेत चुने हैं उनकी तुरंत जांच ज़रूरी है (खासकर शिशु के लिए इंतज़ार न करें)।',
    seeSoonTitle: 'क्लिनिक और सामान्य ब्लड टेस्ट की योजना बनाएं',
    seeSoonBody: 'एक या अधिक संकेत ध्यान देने योग्य हैं। एक आसान खून की जांच सही जानकारी देगी।',
    calmTitle: 'शांति से ध्यान रखें',
    calmBody: 'अभी कोई आपातकालीन संकेत नहीं चुना गया। कल दिन की रोशनी में फिर देखें।',
    askDoctorTitle: 'डॉक्टर से पूछने योग्य आसान सवाल',
    askPoints: [
      'क्या आज बिलीरुबिन ब्लड टेस्ट कराना ज़रूरी है?',
      'क्या रोशनी, खान-पान या कोई दवा इसकी वजह हो सकती है?',
      'किन संकेतों पर हमें तुरंत वापस आना चाहिए?',
    ],
    saveBtn: 'रिकॉर्ड में सेव करें',
    savedMsg: 'रिकॉर्ड में सेव हो गया।',
    listenLabel: 'सुनें',
    whyMatters: 'ऑफलाइन भी आपके फोन पर तुरंत काम करता है।',
  },
};

function evaluateCanvasLight(ctx: CanvasRenderingContext2D, width: number, height: number, lang: Language): LightVerdict {
  const c = COPY[lang];
  const sampleW = Math.min(width, 200);
  const sampleH = Math.min(height, 200);
  const startX = Math.floor((width - sampleW) / 2);
  const startY = Math.floor((height - sampleH) / 2);
  const data = ctx.getImageData(startX, startY, sampleW, sampleH).data;

  let rSum = 0, gSum = 0, bSum = 0, count = 0;
  for (let i = 0; i < data.length; i += 16) {
    rSum += data[i];
    gSum += data[i + 1];
    bSum += data[i + 2];
    count += 1;
  }
  const r = Math.round(rSum / Math.max(count, 1));
  const g = Math.round(gSum / Math.max(count, 1));
  const b = Math.round(bSum / Math.max(count, 1));
  const avg = (r + g + b) / 3;
  const warmth = (r - b) / Math.max(avg, 1);

  if (avg < 85) {
    return { tone: 'dark', title: c.lightDark[0], tip: c.lightDark[1], r, g, b };
  }
  if (warmth > 0.14) {
    return { tone: 'yellow', title: c.lightYellow[0], tip: c.lightYellow[1], r, g, b };
  }
  if (warmth < -0.14) {
    return { tone: 'blue', title: c.lightBlue[0], tip: c.lightBlue[1], r, g, b };
  }
  return { tone: 'good', title: c.lightGood[0], tip: c.lightGood[1], r, g, b };
}

export const DailyHomeCheck: React.FC<DailyHomeCheckProps> = ({ language, patient, onSaved }) => {
  const t = COPY[language];
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [camOn, setCamOn] = useState(false);
  const [camReady, setCamReady] = useState(false);
  const [camErr, setCamErr] = useState<string | null>(null);
  const [light, setLight] = useState<LightVerdict | null>(null);

  const [eye, setEye] = useState<EyeChoice>('clear');
  const [pee, setPee] = useState<PeeChoice>('light');
  const [poop, setPoop] = useState<PoopChoice>('normal');
  const [energy, setEnergy] = useState<EnergyChoice>('fine');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const stopCam = () => {
    streamRef.current?.getTracks().forEach((tr) => tr.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCamReady(false);
    setCamOn(false);
  };

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    };
  }, []);

  useEffect(() => {
    const v = videoRef.current;
    const s = streamRef.current;
    if (!camOn || !v || !s) return;
    let cancelled = false;
    const markReady = () => {
      if (!cancelled && v.videoWidth > 0 && v.videoHeight > 0) setCamReady(true);
    };
    if (v.srcObject !== s) v.srcObject = s;
    v.onloadedmetadata = () => {
      v.play().then(markReady).catch(() => {});
    };
    v.oncanplay = markReady;
    v.play().then(markReady).catch(() => {});
    const id = window.setInterval(markReady, 250);
    return () => {
      cancelled = true;
      window.clearInterval(id);
      v.onloadedmetadata = null;
      v.oncanplay = null;
    };
  }, [camOn]);

  const startCam = async () => {
    setCamErr(null);
    setCamReady(false);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCamErr('Use the photo picker button if live camera is unavailable.');
      return;
    }
    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
      } catch (err) {
        if (err instanceof DOMException && (err.name === 'OverconstrainedError' || err.name === 'NotFoundError')) {
          stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        } else {
          throw err;
        }
      }
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(() => {});
      }
      setCamOn(true);
    } catch {
      setCamErr('Camera permission blocked — you can upload any photo instead.');
    }
  };

  const snapLight = () => {
    const v = videoRef.current;
    const cv = canvasRef.current;
    if (!v || !cv) return;
    if (!v.videoWidth || !v.videoHeight) {
      setCamErr('Camera is still loading — wait a moment until you see the live image.');
      return;
    }
    cv.width = v.videoWidth;
    cv.height = v.videoHeight;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(v, 0, 0, cv.width, cv.height);
    setLight(evaluateCanvasLight(ctx, cv.width, cv.height, language));
    stopCam();
  };

  const pickPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    const img = new Image();
    const url = URL.createObjectURL(f);
    img.onload = () => {
      const cv = canvasRef.current;
      if (cv) {
        cv.width = img.naturalWidth || 320;
        cv.height = img.naturalHeight || 240;
        const ctx = cv.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, cv.width, cv.height);
          setLight(evaluateCanvasLight(ctx, cv.width, cv.height, language));
        }
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  const isUrgent =
    energy === 'sleepy_urgent' ||
    poop === 'pale' ||
    (patient?.patient_group === 'newborn' && eye === 'yellow');
  const shouldSeeSoon =
    !isUrgent && (eye === 'yellow' || eye === 'mild' || pee === 'tea' || pee === 'dark_yellow' || energy === 'tired');

  const verdictTitle = isUrgent ? t.goNowTitle : shouldSeeSoon ? t.seeSoonTitle : t.calmTitle;
  const verdictBody = isUrgent ? t.goNowBody : shouldSeeSoon ? t.seeSoonBody : t.calmBody;
  const verdictBox = isUrgent
    ? 'bg-red-50 border-red-300 text-red-950'
    : shouldSeeSoon
    ? 'bg-[#FDF5DF] border-[#E9B949] text-[#5C4A00]'
    : 'bg-[#E6F4F5] border-[#B4DDE1] text-[#06636E]';

  const saveToTimeline = async () => {
    if (!patient) return;
    setSaving(true);
    setSavedNotice(null);
    try {
      await apiFetch('/api/monitoring/records', {
        method: 'POST',
        body: JSON.stringify({
          patient_id: patient.id,
          record_type: 'observation',
          title: `Daily Check — ${verdictTitle}`,
          severity: isUrgent ? 'urgent' : shouldSeeSoon ? 'moderate' : 'info',
          details: `Eyes: ${eye} · Pee: ${pee} · Stool: ${poop} · Energy: ${energy}${light ? ` · Light: ${light.tone}` : ''}`,
        }),
      });
      setSavedNotice(t.savedMsg);
      onSaved?.();
    } catch {
      // silent non-blocking UX
    } finally {
      setSaving(false);
    }
  };

  const speakSummary = `${verdictTitle}. ${verdictBody}. ${light ? `${light.title}. ${light.tip}` : ''}`;

  return (
    <section className="space-y-5">
      {/* Calm Signature Header */}
      <div className="rounded-2xl bg-[#142B45] text-white p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="max-w-2xl space-y-2">
          <div className="text-[11px] font-bold uppercase tracking-widest text-[#E9B949]">{t.eyebrow}</div>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white leading-tight">{t.heading}</h2>
          <p className="text-sm text-[#CFE6EA] leading-relaxed">{t.lead}</p>
        </div>
        <div className="shrink-0 flex flex-col items-start lg:items-end gap-2 text-xs text-[#CFE6EA]">
          <span className="px-3 py-1 rounded-full bg-white/10 border border-white/20 font-semibold">
            {t.whyMatters}
          </span>
          <SpeakButton text={speakSummary} language={language} label={t.listenLabel} />
        </div>
      </div>

      {/* Step 1: White-Paper Light Test */}
      <div className="jauvi-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-base text-[#142B45] flex items-center gap-2">
              <Sun className="w-5 h-5 text-[#E9B949]" /> {t.paperTitle}
            </h3>
            <p className="text-xs text-[#52677C] mt-0.5">{t.paperHint}</p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            {!camOn && (
              <>
                <button type="button" onClick={startCam} className="jauvi-btn-primary px-4 py-2 text-xs sm:text-sm flex items-center gap-1.5">
                  <Camera className="w-4 h-4" /> {t.useCameraBtn}
                </button>
                <button type="button" onClick={() => fileRef.current?.click()} className="jauvi-btn-secondary px-4 py-2 text-xs sm:text-sm flex items-center gap-1.5">
                  <Upload className="w-4 h-4" /> {t.uploadLightBtn}
                </button>
              </>
            )}
            {camOn && (
              <button type="button" onClick={snapLight} disabled={!camReady} className="jauvi-btn-primary px-4 py-2 text-xs sm:text-sm disabled:opacity-60">
                {camReady ? t.takeSnapBtn : 'Loading...'}
              </button>
            )}
            {light && (
              <button type="button" onClick={() => setLight(null)} className="jauvi-btn-secondary px-3 py-2 text-xs flex items-center gap-1">
                <RotateCcw className="w-3.5 h-3.5" /> {t.resetLight}
              </button>
            )}
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={pickPhoto} />
          </div>
        </div>

        <canvas ref={canvasRef} className="hidden" />
        {camErr && <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">{camErr}</p>}

        <div className={`relative rounded-xl overflow-hidden bg-[#142B45] max-h-64 flex items-center justify-center ${camOn ? 'block' : 'hidden'}`}>
          <video ref={videoRef} autoPlay playsInline muted className="w-full max-h-64 object-cover" />
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-40 h-28 border-2 border-dashed border-white rounded-xl bg-white/10 flex items-center justify-center text-white text-xs font-semibold">
              White Paper
            </div>
          </div>
        </div>

        {light && (
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-xl bg-[#F5F8FA] border border-[#DDE6EC]">
            <div
              className="w-14 h-14 rounded-2xl border-2 border-[#142B45]/20 shrink-0 shadow-inner"
              style={{ backgroundColor: `rgb(${light.r}, ${light.g}, ${light.b})` }}
              title="Measured paper swatch"
            />
            <div className="space-y-0.5">
              <div className="font-bold text-sm text-[#142B45]">{light.title}</div>
              <p className="text-xs text-[#334E68]">{light.tip}</p>
            </div>
          </div>
        )}
      </div>

      {/* Step 2: 4 Everyday Clues (Zero Medical Jargon) */}
      <div className="space-y-3">
        <h3 className="font-bold text-base text-[#142B45]">{t.cluesHeading}</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Eyes */}
          <div className="jauvi-card p-4 space-y-3">
            <div className="font-bold text-sm text-[#142B45] flex items-center gap-2">
              <Eye className="w-4 h-4 text-[#087F8C]" /> {t.eyeQ}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {([
                { id: 'clear' as const, swatch: '#F8FAFC' },
                { id: 'mild' as const, swatch: '#FEF3C7' },
                { id: 'yellow' as const, swatch: '#FACC15' },
                { id: 'unsure' as const, swatch: '#E2E8F0' },
              ]).map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => setEye(o.id)}
                  className={`p-2.5 rounded-xl border text-left text-xs font-semibold flex items-center gap-2 transition ${
                    eye === o.id ? 'border-[#087F8C] bg-[#E6F4F5] text-[#06636E]' : 'border-[#DDE6EC] bg-white text-[#334E68] hover:border-[#087F8C]'
                  }`}
                >
                  <span className="w-4 h-4 rounded-full border border-black/20 shrink-0" style={{ backgroundColor: o.swatch }} />
                  <span>{t.eyeOpts[o.id]}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Pee */}
          <div className="jauvi-card p-4 space-y-3">
            <div className="font-bold text-sm text-[#142B45] flex items-center gap-2">
              <Droplets className="w-4 h-4 text-[#087F8C]" /> {t.peeQ}
            </div>
            <div className="grid grid-cols-3 gap-2">
              {([
                { id: 'light' as const, swatch: '#FEF9C3' },
                { id: 'dark_yellow' as const, swatch: '#EAB308' },
                { id: 'tea' as const, swatch: '#92400E' },
              ]).map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => setPee(o.id)}
                  className={`p-2.5 rounded-xl border text-center text-xs font-semibold flex flex-col items-center gap-1.5 transition ${
                    pee === o.id ? 'border-[#087F8C] bg-[#E6F4F5] text-[#06636E]' : 'border-[#DDE6EC] bg-white text-[#334E68] hover:border-[#087F8C]'
                  }`}
                >
                  <span className="w-5 h-5 rounded-full border border-black/20" style={{ backgroundColor: o.swatch }} />
                  <span>{t.peeOpts[o.id]}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Poop (Taiwan / Japan Infant Stool Card inspiration!) */}
          <div className="jauvi-card p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="font-bold text-sm text-[#142B45] flex items-center gap-2">
                <CircleDot className="w-4 h-4 text-[#087F8C]" /> {t.poopQ}
              </div>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#F5F8FA] text-[#52677C] border border-[#DDE6EC]">
                {t.poopTag}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {([
                { id: 'normal' as const, swatch: '#B45309' },
                { id: 'pale' as const, swatch: '#F5F5F0' },
                { id: 'unsure' as const, swatch: '#CBD5E1' },
              ]).map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => setPoop(o.id)}
                  className={`p-2.5 rounded-xl border text-center text-xs font-semibold flex flex-col items-center gap-1.5 transition ${
                    poop === o.id ? 'border-[#087F8C] bg-[#E6F4F5] text-[#06636E]' : 'border-[#DDE6EC] bg-white text-[#334E68] hover:border-[#087F8C]'
                  }`}
                >
                  <span className="w-5 h-5 rounded-full border border-black/20" style={{ backgroundColor: o.swatch }} />
                  <span>{t.poopOpts[o.id]}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Energy & Feeding */}
          <div className="jauvi-card p-4 space-y-3">
            <div className="font-bold text-sm text-[#142B45] flex items-center gap-2">
              <Heart className="w-4 h-4 text-[#087F8C]" /> {t.energyQ}
            </div>
            <div className="space-y-1.5">
              {(['fine', 'tired', 'sleepy_urgent'] as EnergyChoice[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setEnergy(id)}
                  className={`w-full px-3 py-2 rounded-xl border text-left text-xs font-semibold transition ${
                    energy === id ? 'border-[#087F8C] bg-[#E6F4F5] text-[#06636E]' : 'border-[#DDE6EC] bg-white text-[#334E68] hover:border-[#087F8C]'
                  }`}
                >
                  {t.energyOpts[id]}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Step 3: Calm Family Summary Card */}
      <div className={`rounded-2xl border p-5 sm:p-6 space-y-3 ${verdictBox}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider opacity-80">{t.resultTitle}</div>
            <h3 className="text-lg font-extrabold mt-0.5">{verdictTitle}</h3>
          </div>
          {patient && (
            <button
              type="button"
              disabled={saving}
              onClick={saveToTimeline}
              className="px-4 py-2 rounded-xl bg-white/90 hover:bg-white text-[#142B45] border border-black/15 text-xs font-bold flex items-center gap-1.5 shrink-0"
            >
              <CheckCircle2 className="w-4 h-4 text-[#087F8C]" /> {savedNotice ?? t.saveBtn}
            </button>
          )}
        </div>
        <p className="text-sm leading-relaxed">{verdictBody}</p>
        <div className="pt-2 border-t border-black/10">
          <div className="text-xs font-bold mb-1.5">{t.askDoctorTitle}</div>
          <ul className="list-disc pl-5 text-xs space-y-1 m-0">
            {t.askPoints.map((pt, i) => <li key={i}>{pt}</li>)}
          </ul>
        </div>
      </div>
    </section>
  );
};
