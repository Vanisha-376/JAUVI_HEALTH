import type { Language, NavKey } from '../types';

export const LANGUAGE_LABELS: Record<Language, string> = {
  en: 'English',
  ta: 'தமிழ்',
  hi: 'हिन्दी',
};

type Dict = {
  tagline: string;
  nav: Record<NavKey, string>;
  simpleMode: string;
  proMode: string;
  safetyBanner: string;
  welcome: string;
  intro: string;
  startAssessment: string;
  cameraShortcut: string;
  uploadShortcut: string;
  signOut: string;
};

export const I18N: Record<Language, Dict> = {
  en: {
    tagline: 'See the Signs. Understand the Risk. Take Action.',
    nav: {
      home: 'Home',
      patients: 'My Health',
      camera: 'Camera Screening',
      reports: 'Medical Reports',
      assessment: 'AI Assessment',
      monitoring: 'Monitoring',
      assistant: 'Health Assistant',
      info: 'Health Information',
      research: 'Research',
      admin: 'Reports & Admin',
      settings: 'Account & Privacy',
    },
    simpleMode: 'Simple Mode',
    proMode: 'Professional Mode',
    safetyBanner:
      'Medical Safety Notice: JAUVI HEALTH is a healthcare-support and research platform, NOT a diagnostic medical device. A camera cannot confirm or rule out jaundice — always confirm with laboratory bilirubin testing and clinical care, especially for newborns.',
    welcome: 'Welcome back',
    intro:
      'Track visible signs, verify laboratory reports, review explainable assessments, and know when to seek medical care — all in one calm, organized workspace.',
    startAssessment: 'Start Assessment',
    cameraShortcut: 'Camera Screening',
    uploadShortcut: 'Upload Report',
    signOut: 'Sign Out',
  },
  ta: {
    tagline: 'அறிகுறிகளைக் காணுங்கள். ஆபத்தைப் புரிந்துகொள்ளுங்கள். நடவடிக்கை எடுங்கள்.',
    nav: {
      home: 'முகப்பு',
      patients: 'எனது உடல்நலம்',
      camera: 'கேமரா பரிசோதனை',
      reports: 'மருத்துவ அறிக்கைகள்',
      assessment: 'AI மதிப்பீடு',
      monitoring: 'கண்காணிப்பு',
      assistant: 'மருத்துவ உதவியாளர்',
      info: 'மருத்துவத் தகவல்',
      research: 'ஆராய்ச்சி',
      admin: 'அறிக்கைகள் & நிர்வாகம்',
      settings: 'கணக்கு & தனியுரிமை',
    },
    simpleMode: 'எளிய முறை',
    proMode: 'நிபுணர் முறை',
    safetyBanner:
      'மருத்துவப் பாதுகாப்பு அறிவிப்பு: JAUVI HEALTH ஒரு சுகாதார ஆதரவு மற்றும் ஆராய்ச்சி தளம் மட்டுமே; இது நோயறிதல் கருவி அல்ல. கேமரா மூலம் மஞ்சள் காமாலையை உறுதிப்படுத்தவோ நிராகரிக்கவோ முடியாது.',
    welcome: 'மீண்டும் வருக',
    intro:
      'அறிகுறிகளைக் கண்காணித்து, பரிசோதனை அறிக்கைகளைச் சரிபார்த்து, எப்போது மருத்துவரை அணுக வேண்டும் என்பதைத் தெளிவாக அறிந்துகொள்ளுங்கள்.',
    startAssessment: 'மதிப்பீட்டைத் தொடங்கு',
    cameraShortcut: 'கேமரா பரிசோதனை',
    uploadShortcut: 'அறிக்கை பதிவேற்று',
    signOut: 'வெளியேறு',
  },
  hi: {
    tagline: 'संकेतों को पहचानें। जोखिम समझें। समय पर कदम उठाएं।',
    nav: {
      home: 'होम',
      patients: 'मेरा स्वास्थ्य',
      camera: 'कैमरा स्क्रीनिंग',
      reports: 'मेडिकल रिपोर्ट',
      assessment: 'AI मूल्यांकन',
      monitoring: 'निगरानी',
      assistant: 'स्वास्थ्य सहायक',
      info: 'स्वास्थ्य जानकारी',
      research: 'शोध',
      admin: 'रिपोर्ट और प्रशासन',
      settings: 'खाता और गोपनीयता',
    },
    simpleMode: 'सरल मोड',
    proMode: 'प्रोफेशनल मोड',
    safetyBanner:
      'चिकित्सा सुरक्षा सूचना: JAUVI HEALTH एक स्वास्थ्य-सहायता और शोध मंच है, नैदानिक उपकरण नहीं। कैमरा पीलिया की पुष्टि या इसे खारिज नहीं कर सकता — विशेष रूप से नवजात शिशुओं के लिए बिलीरुबिन जांच अनिवार्य है।',
    welcome: 'फिर से स्वागत है',
    intro:
      'लक्षणों को व्यवस्थित करें, लैब रिपोर्ट सत्यापित करें, स्पष्ट मूल्यांकन देखें और समझें कि कब डॉक्टर से मिलना आवश्यक है।',
    startAssessment: 'मूल्यांकन शुरू करें',
    cameraShortcut: 'कैमरा स्क्रीनिंग',
    uploadShortcut: 'रिपोर्ट अपलोड करें',
    signOut: 'साइन आउट',
  },
};
