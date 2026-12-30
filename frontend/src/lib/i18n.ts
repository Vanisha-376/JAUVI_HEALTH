import type { Language, NavKey } from '../types';

export const LANGUAGE_LABELS: Record<Language, string> = {
  en: 'English',
  ta: 'தமிழ்',
  hi: 'हिन्दी',
};

export interface AppStrings {
  tagline: string;
  nav: Record<NavKey, string>;
  simpleMode: string;
  proMode: string;
  safetyShort: string;
  newbornNoteShort: string;
  cameraNoteShort: string;
  signOut: string;
  common: {
    loading: string;
    retry: string;
    cancel: string;
    save: string;
    saving: string;
    close: string;
    edit: string;
    confirm: string;
    delete: string;
    demo: string;
    optional: string;
    noData: string;
    activeProfile: string;
    selectProfileTitle: string;
    selectProfileDesc: string;
    notifications: string;
    markAllRead: string;
    noNotifications: string;
    role: string;
    listen: string;
    stop: string;
  };
  auth: {
    welcome: string;
    subtitle: string;
    tabEmail: string;
    tabPassword: string;
    tabRegister: string;
    tabReset: string;
    emailLabel: string;
    passwordLabel: string;
    fullNameLabel: string;
    roleLabel: string;
    continueEmail: string;
    sendCode: string;
    verifyContinue: string;
    signIn: string;
    createAccount: string;
    resetPassword: string;
    getCode: string;
    demoHint: string;
    roleDemos: string;
    consentText: string;
    newCodeLabel: string;
    newPasswordLabel: string;
  };
  home: {
    welcome: string;
    intro: string;
    startAssessment: string;
    cameraShortcut: string;
    uploadShortcut: string;
    profiles: string;
    reports: string;
    cameraChecks: string;
    assessments: string;
    upcomingVisits: string;
    manage: string;
    open: string;
    recentAssessments: string;
    remindersVisits: string;
    openMonitoring: string;
    jaundiceGuide: string;
    noProfiles: string;
    noAssessments: string;
    noVisits: string;
    reliability: string;
    uncertainty: string;
  };
  patients: {
    title: string;
    subtitle: string;
    addAdult: string;
    addChild: string;
    addNewborn: string;
    emptyTitle: string;
    emptyDesc: string;
    createFirst: string;
    runAssessment: string;
    age: string;
    symptoms: string;
    conditions: string;
    birthWeight: string;
    feeding: string;
    complete: string;
    saveProfile: string;
    displayName: string;
    sex: string;
  };
  camera: {
    title: string;
    subtitle: string;
    enableCamera: string;
    captureFrame: string;
    stopCamera: string;
    analyze: string;
    analyzing: string;
    retake: string;
    uploadImage: string;
    capturePreview: string;
    qualityOutput: string;
    emptyPreview: string;
    emptyResult: string;
    recentHistory: string;
    regions: {
      sclera: string;
      face: string;
      skin: string;
      palm: string;
    };
    primary: string;
    supplementary: string;
    pass: string;
    warn: string;
    retakeBadge: string;
    issuesTitle: string;
  };
  reports: {
    title: string;
    subtitle: string;
    upload: string;
    uploading: string;
    manualEntry: string;
    emptyTitle: string;
    emptyDesc: string;
    testName: string;
    value: string;
    reference: string;
    confidence: string;
    verification: string;
    actions: string;
    verified: string;
    needsReview: string;
    chartTitle: string;
    saveVerified: string;
  };
  assessment: {
    titleAdult: string;
    titleNewborn: string;
    subtitleAdult: string;
    subtitleNewborn: string;
    quickOverride: string;
    run: string;
    running: string;
    nextSteps: string;
    explanationTitle: string;
    missingInfo: string;
    emptyTitle: string;
    emptyDesc: string;
    ackClinician: string;
    reviewedBy: string;
    scorecardTitle: string;
    scorecardSubtitle: string;
  };
  monitoring: {
    title: string;
    subtitle: string;
    logEntry: string;
    scheduleVisit: string;
    trendTitle: string;
    noTrend: string;
    timelineTitle: string;
    visitsTitle: string;
    noEntries: string;
    noVisits: string;
    markDone: string;
    ackEntry: string;
  };
  assistant: {
    title: string;
    subtitle: string;
    clear: string;
    emptyTitle: string;
    emptyDesc: string;
    placeholder: string;
    send: string;
    urgentNotice: string;
  };
  info: {
    title: string;
    subtitle: string;
    regionTitle: string;
    allRegions: string;
    chartTitle: string;
    globalContext: string;
    guidelinesTitle: string;
    viewSource: string;
  };
  research: {
    title: string;
    subtitle: string;
    pillarsTitle: string;
    comparisonTitle: string;
    rocTitle: string;
    calibrationTitle: string;
    confusionTitle: string;
    fairnessTitle: string;
    missingTitle: string;
    lightingTitle: string;
    ablationTitle: string;
    datasetsTitle: string;
  };
  admin: {
    title: string;
    subtitle: string;
    exportTitle: string;
    downloadPdf: string;
    exportCsv: string;
    systemStatus: string;
    userMgmt: string;
    auditTrail: string;
    restrictedNote: string;
  };
  settings: {
    title: string;
    subtitle: string;
    modeLabel: string;
    langLabel: string;
    notifTitle: string;
    savePrefs: string;
    saved: string;
    sessionsTitle: string;
    privacyTitle: string;
    deleteAccount: string;
  };
}

export const I18N: Record<Language, AppStrings> = {
  en: {
    tagline: 'See the Signs. Understand the Risk. Take Action.',
    nav: {
      home: 'Home',
      patients: 'My Health',
      camera: 'Camera Check',
      reports: 'Lab Reports',
      assessment: 'Health Check',
      monitoring: 'Tracking',
      assistant: 'Assistant',
      info: 'Learn',
      research: 'Research',
      admin: 'Reports & Admin',
      settings: 'Settings',
    },
    simpleMode: 'Simple',
    proMode: 'Pro',
    safetyShort: 'Support & research app only — not a medical diagnosis. Confirm jaundice with a doctor and lab test.',
    newbornNoteShort: 'Newborns need a doctor and bilirubin test — never rely on a camera check alone.',
    cameraNoteShort: 'Photos show visual quality only; they cannot measure bilirubin.',
    signOut: 'Sign Out',
    common: {
      loading: 'Loading...',
      retry: 'Retry',
      cancel: 'Cancel',
      save: 'Save',
      saving: 'Saving...',
      close: 'Close',
      edit: 'Edit',
      confirm: 'Confirm',
      delete: 'Delete',
      demo: 'DEMO',
      optional: 'optional',
      noData: 'No data yet',
      activeProfile: 'Active profile',
      selectProfileTitle: 'Select a profile first',
      selectProfileDesc: 'Open My Health to choose or add a profile.',
      notifications: 'Notifications',
      markAllRead: 'Mark all read',
      noNotifications: 'No new alerts.',
      role: 'Role',
      listen: 'Listen',
      stop: 'Stop',
    },
    auth: {
      welcome: 'Welcome',
      subtitle: 'Enter any email to explore quickly in demo mode.',
      tabEmail: 'Email',
      tabPassword: 'Password',
      tabRegister: 'Register',
      tabReset: 'Reset',
      emailLabel: 'Email address',
      passwordLabel: 'Password',
      fullNameLabel: 'Full name',
      roleLabel: 'Account type',
      continueEmail: 'Continue with Email',
      sendCode: 'Send Code',
      verifyContinue: 'Verify & Continue',
      signIn: 'Sign In',
      createAccount: 'Create Account',
      resetPassword: 'Reset Password',
      getCode: 'Get Code',
      demoHint: 'Local demo: enter any email to open the sample Patient account (no email sent).',
      roleDemos: 'Quick Role Demos',
      consentText: 'I understand this is a support prototype, not a diagnosis.',
      newCodeLabel: 'Recovery code',
      newPasswordLabel: 'New password',
    },
    home: {
      welcome: 'Hello',
      intro: 'Simple tools to check signs, save lab reports, and track care calmly.',
      startAssessment: 'Start Check',
      cameraShortcut: 'Camera Check',
      uploadShortcut: 'Add Report',
      profiles: 'Profiles',
      reports: 'Reports',
      cameraChecks: 'Photos',
      assessments: 'Checks',
      upcomingVisits: 'Visits',
      manage: 'Manage',
      open: 'Open',
      recentAssessments: 'Recent Checks',
      remindersVisits: 'Upcoming Visits',
      openMonitoring: 'Open Tracking',
      jaundiceGuide: 'Read Guide',
      noProfiles: 'Add your first profile in My Health.',
      noAssessments: 'No checks run yet.',
      noVisits: 'No upcoming visits.',
      reliability: 'Data quality',
      uncertainty: 'Uncertainty',
    },
    patients: {
      title: 'My Health Profiles',
      subtitle: 'Separate, simple forms for adults, children, and newborns.',
      addAdult: 'Add Adult',
      addChild: 'Add Child',
      addNewborn: 'Add Newborn',
      emptyTitle: 'No profiles yet',
      emptyDesc: 'Add a profile to start tracking health records.',
      createFirst: 'Add First Profile',
      runAssessment: 'Start Check',
      age: 'Age',
      symptoms: 'Symptoms',
      conditions: 'Conditions',
      birthWeight: 'Birth weight',
      feeding: 'Feeding',
      complete: 'complete',
      saveProfile: 'Save Profile',
      displayName: 'Name',
      sex: 'Sex (optional)',
    },
    camera: {
      title: 'Camera Check',
      subtitle: 'Checks photo clarity and lighting before recording an observation.',
      enableCamera: 'Start Camera',
      captureFrame: 'Take Photo',
      stopCamera: 'Stop',
      analyze: 'Check Quality',
      analyzing: 'Checking...',
      retake: 'Retake',
      uploadImage: 'Upload Photo',
      capturePreview: 'Preview',
      qualityOutput: 'Quality Result',
      emptyPreview: 'Start the camera or upload a clear photo in daylight.',
      emptyResult: 'Take or upload a photo to check lighting, focus, and framing.',
      recentHistory: 'Past Checks',
      regions: {
        sclera: 'Eye White',
        face: 'Face',
        skin: 'Skin',
        palm: 'Palm',
      },
      primary: 'Main',
      supplementary: 'Extra',
      pass: 'GOOD',
      warn: 'FAIR',
      retakeBadge: 'RETAKE',
      issuesTitle: 'Tips to improve',
    },
    reports: {
      title: 'Lab Reports',
      subtitle: 'Upload a report or enter values, then review before saving.',
      upload: 'Upload Report',
      uploading: 'Reading...',
      manualEntry: 'Enter Values',
      emptyTitle: 'No reports yet',
      emptyDesc: 'Upload a PDF or image, or add numbers directly.',
      testName: 'Test',
      value: 'Value',
      reference: 'Typical Range',
      confidence: 'Match',
      verification: 'Status',
      actions: 'Action',
      verified: 'Verified',
      needsReview: 'Review',
      chartTitle: 'Saved Lab Values',
      saveVerified: 'Save Values',
    },
    assessment: {
      titleAdult: 'Health Check',
      titleNewborn: 'Newborn Check',
      subtitleAdult: 'Combines verified labs, symptoms, and clear data-quality feedback.',
      subtitleNewborn: 'Uses age in hours, gestational age, and measured bilirubin.',
      quickOverride: 'Optional quick numbers',
      run: 'Run Check',
      running: 'Running...',
      nextSteps: 'Next Steps',
      explanationTitle: 'What influenced this result',
      missingInfo: 'Missing info',
      emptyTitle: 'No check yet',
      emptyDesc: 'Click Run Check to view results and data quality.',
      ackClinician: 'Mark Reviewed',
      reviewedBy: 'Clinician reviewed',
      scorecardTitle: 'Data Quality Scorecard',
      scorecardSubtitle: 'Shows how complete your info is — not your risk of illness.',
    },
    monitoring: {
      title: 'Tracking & Visits',
      subtitle: 'Keep bilirubin logs, symptoms, and visits in one calm timeline.',
      logEntry: 'Log Entry',
      scheduleVisit: 'Add Visit',
      trendTitle: 'Bilirubin Over Time (mg/dL)',
      noTrend: 'Add a bilirubin value to see the chart.',
      timelineTitle: 'Timeline',
      visitsTitle: 'Visits',
      noEntries: 'No entries yet.',
      noVisits: 'No visits scheduled.',
      markDone: 'Done',
      ackEntry: 'Mark Reviewed',
    },
    assistant: {
      title: 'Health Assistant',
      subtitle: 'Calm, plain answers in English, Tamil, and Hindi with voice.',
      clear: 'Clear',
      emptyTitle: 'Ask a question',
      emptyDesc: 'Pick a topic above or type in English, Tamil, or Hindi.',
      placeholder: 'Type your question...',
      send: 'Send',
      urgentNotice: 'Please contact a doctor promptly for urgent symptoms.',
    },
    info: {
      title: 'Learn About Jaundice',
      subtitle: 'Trusted public-health guidance in simple words.',
      regionTitle: 'Global Coverage',
      allRegions: 'All',
      chartTitle: 'Reference Entries by Region',
      globalContext: 'Global Summary',
      guidelinesTitle: 'Official Guidelines',
      viewSource: 'Open source',
    },
    research: {
      title: 'Research & Fairness',
      subtitle: 'Model metrics, explainability, and fairness audits on synthetic data.',
      pillarsTitle: 'Research Pillars',
      comparisonTitle: 'Model Comparison (Test Set)',
      rocTitle: 'ROC Curve',
      calibrationTitle: 'Calibration',
      confusionTitle: 'Confusion Matrix',
      fairnessTitle: 'Skin-Tone Fairness Audit',
      missingTitle: 'Missing-Data Impact',
      lightingTitle: 'Lighting Robustness',
      ablationTitle: 'Input Ablation',
      datasetsTitle: 'Dataset Registry',
    },
    admin: {
      title: 'Reports & Admin',
      subtitle: 'Download summaries and manage authorized system controls.',
      exportTitle: 'Download Summary',
      downloadPdf: 'Download PDF',
      exportCsv: 'Export CSV',
      systemStatus: 'System Overview',
      userMgmt: 'Users & Roles',
      auditTrail: 'Activity Log',
      restrictedNote: 'Admin controls are visible only to Administrator accounts.',
    },
    settings: {
      title: 'Settings & Privacy',
      subtitle: 'Adjust language, mode, alerts, and account controls.',
      modeLabel: 'Display mode',
      langLabel: 'Language',
      notifTitle: 'Alerts & Accessibility',
      savePrefs: 'Save Changes',
      saved: 'Settings saved.',
      sessionsTitle: 'Recent Sign-Ins',
      privacyTitle: 'Data & Deletion',
      deleteAccount: 'Delete My Account',
    },
  },
  ta: {
    tagline: 'அறிகுறிகளைக் காணுங்கள். ஆபத்தைப் புரிந்துகொள்ளுங்கள். நடவடிக்கை எடுங்கள்.',
    nav: {
      home: 'முகப்பு',
      patients: 'எனது உடல்நலம்',
      camera: 'கேமரா சோதனை',
      reports: 'பரிசோதனை அறிக்கை',
      assessment: 'உடல்நலச் சரிபார்ப்பு',
      monitoring: 'கண்காணிப்பு',
      assistant: 'உதவியாளர்',
      info: 'தெரிந்துகொள்ள',
      research: 'ஆராய்ச்சி',
      admin: 'அறிக்கை & நிர்வாகம்',
      settings: 'அமைப்புகள்',
    },
    simpleMode: 'எளிமை',
    proMode: 'நிபுணர்',
    safetyShort: 'இது சுகாதார வழிகாட்டி மட்டுமே — நோயறிதல் அல்ல. மருத்துவர் மற்றும் இரத்தப் பரிசோதனை மூலம் உறுதி செய்யவும்.',
    newbornNoteShort: 'பிறந்த குழந்தைகளுக்கு மருத்துவர் மற்றும் பிலிரூபின் பரிசோதனை அவசியம்; கேமராவை மட்டும் நம்ப வேண்டாம்.',
    cameraNoteShort: 'புகைப்படம் தரத்தை மட்டுமே காட்டும்; பிலிரூபின் அளவைக் கண்டறியாது.',
    signOut: 'வெளியேறு',
    common: {
      loading: 'ஏற்றுகிறது...',
      retry: 'மீண்டும் முயல்க',
      cancel: 'ரத்து செய்',
      save: 'சேமி',
      saving: 'சேமிக்கிறது...',
      close: 'மூடு',
      edit: 'திருத்து',
      confirm: 'உறுதி செய்',
      delete: 'நீக்கு',
      demo: 'மாதிரி',
      optional: 'விருப்பம்',
      noData: 'தகவல் இல்லை',
      activeProfile: 'தேர்ந்தெடுத்த நபர்',
      selectProfileTitle: 'முதலில் ஒருவரைத் தேர்ந்தெடுக்கவும்',
      selectProfileDesc: 'எனது உடல்நலம் பகுதியில் சுயவிவரத்தை உருவாக்கவும்.',
      notifications: 'அறிவிப்புகள்',
      markAllRead: 'படித்ததாகக் குறி',
      noNotifications: 'புதிய அறிவிப்புகள் இல்லை.',
      role: 'பங்கு',
      listen: 'கேள்',
      stop: 'நிறுத்து',
    },
    auth: {
      welcome: 'வரவேற்கிறோம்',
      subtitle: 'எளிதாக உள்நுழைய உங்கள் மின்னஞ்சலை மட்டும் உள்ளிடவும்.',
      tabEmail: 'மின்னஞ்சல்',
      tabPassword: 'கடவுச்சொல்',
      tabRegister: 'பதிவு',
      tabReset: 'மீட்டமை',
      emailLabel: 'மின்னஞ்சல் முகவரி',
      passwordLabel: 'கடவுச்சொல்',
      fullNameLabel: 'முழுப் பெயர்',
      roleLabel: 'கணக்கு வகை',
      continueEmail: 'மின்னஞ்சல் மூலம் தொடர்',
      sendCode: 'குறியீடு அனுப்பு',
      verifyContinue: 'உறுதிப்படுத்தித் தொடர்',
      signIn: 'உள்நுழை',
      createAccount: 'கணக்கு தொடங்கு',
      resetPassword: 'கடவுச்சொல் மாற்று',
      getCode: 'குறியீடு பெறு',
      demoHint: 'உள்ளூர் மாதிரி: எந்த மின்னஞ்சலை உள்ளிட்டாலும் நோயாளி மாதிரி கணக்கு திறக்கும்.',
      roleDemos: 'மாதிரி கணக்குகள்',
      consentText: 'இது வழிகாட்டுதல் தளம் மட்டுமே, நோயறிதல் கருவி அல்ல என்பதைப் புரிந்துகொள்கிறேன்.',
      newCodeLabel: 'மீட்டமைப்பு குறியீடு',
      newPasswordLabel: 'புதிய கடவுச்சொல்',
    },
    home: {
      welcome: 'வணக்கம்',
      intro: 'அறிகுறிகளைப் பார்த்து, அறிக்கைகளைச் சேமித்து, அமைதியாகக் கண்காணிக்க எளிய தளம்.',
      startAssessment: 'சரிபார்ப்பு தொடங்கு',
      cameraShortcut: 'கேமரா சோதனை',
      uploadShortcut: 'அறிக்கை சேர்',
      profiles: 'நபர்கள்',
      reports: 'அறிக்கைகள்',
      cameraChecks: 'புகைப்படங்கள்',
      assessments: 'சரிபார்ப்புகள்',
      upcomingVisits: 'மருத்துவர் சந்திப்பு',
      manage: 'நிர்வகி',
      open: 'திற',
      recentAssessments: 'சமீபத்திய சரிபார்ப்புகள்',
      remindersVisits: 'அடுத்த சந்திப்புகள்',
      openMonitoring: 'கண்காணிப்பு திற',
      jaundiceGuide: 'வழிகாட்டி படி',
      noProfiles: 'முதலில் எனது உடல்நலம் பகுதியில் சேர்க்கவும்.',
      noAssessments: 'இன்னும் சரிபார்ப்பு இல்லை.',
      noVisits: 'சந்திப்புகள் இல்லை.',
      reliability: 'தகவல் தரம்',
      uncertainty: 'நிச்சயமற்ற நிலை',
    },
    patients: {
      title: 'எனது உடல்நலச் சுயவிவரங்கள்',
      subtitle: 'பெரியவர்கள், குழந்தைகள், பிறந்த குழந்தைகளுக்கு தனித்தனி எளிய படிவங்கள்.',
      addAdult: 'பெரியவர் சேர்',
      addChild: 'குழந்தை சேர்',
      addNewborn: 'பிறந்த குழந்தை சேர்',
      emptyTitle: 'சுயவிவரங்கள் இல்லை',
      emptyDesc: 'தகவல்களைக் கண்காணிக்க ஒரு சுயவிவரத்தைச் சேர்க்கவும்.',
      createFirst: 'முதல் சுயவிவரத்தைச் சேர்',
      runAssessment: 'சரிபார்',
      age: 'வயது',
      symptoms: 'அறிகுறிகள்',
      conditions: 'முந்தைய நிலை',
      birthWeight: 'பிறந்த எடை',
      feeding: 'பால் குடிப்பு',
      complete: 'நிறைவு',
      saveProfile: 'சேமி',
      displayName: 'பெயர்',
      sex: 'பாலினம் (விருப்பம்)',
    },
    camera: {
      title: 'கேமரா சோதனை',
      subtitle: 'பதிவு செய்யும் முன் புகைப்படத்தின் தெளிவு மற்றும் வெளிச்சத்தைச் சரிபார்க்கும்.',
      enableCamera: 'கேமரா திற',
      captureFrame: 'புகைப்படம் எடு',
      stopCamera: 'நிறுத்து',
      analyze: 'தரம் சரிபார்',
      analyzing: 'பார்க்கிறது...',
      retake: 'மீண்டும் எடு',
      uploadImage: 'புகைப்படம் பதிவேற்று',
      capturePreview: 'முன்னோட்டம்',
      qualityOutput: 'தர முடிவு',
      emptyPreview: 'நல்ல வெளிச்சத்தில் கேமரா திறக்கவும் அல்லது புகைப்படம் பதிவேற்றவும்.',
      emptyResult: 'வெளிச்சம் மற்றும் தெளிவைச் சரிபார்க்க புகைப்படத்தைத் தேர்ந்தெடுக்கவும்.',
      recentHistory: 'முந்தைய சோதனைகள்',
      regions: {
        sclera: 'கண் வெள்ளை',
        face: 'முகம்',
        skin: 'தோல்',
        palm: 'உள்ளங்கை',
      },
      primary: 'முக்கியம்',
      supplementary: 'கூடுதல்',
      pass: 'நல்லது',
      warn: 'சராசரி',
      retakeBadge: 'மீண்டும் எடு',
      issuesTitle: 'மேம்படுத்தும் குறிப்புகள்',
    },
    reports: {
      title: 'பரிசோதனை அறிக்கைகள்',
      subtitle: 'அறிக்கையைப் பதிவேற்றி, எண்களைச் சரிபார்த்துச் சேமிக்கவும்.',
      upload: 'அறிக்கை பதிவேற்று',
      uploading: 'படிக்கிறது...',
      manualEntry: 'எண்களை உள்ளிடு',
      emptyTitle: 'அறிக்கைகள் இல்லை',
      emptyDesc: 'PDF அல்லது புகைப்படத்தைச் சேர்க்கவும், அல்லது எண்களை நேராக உள்ளிடவும்.',
      testName: 'பரிசோதனை',
      value: 'அளவு',
      reference: 'சாதாரண அளவு',
      confidence: 'நம்பகம்',
      verification: 'நிலை',
      actions: 'செயல்',
      verified: 'சரிபார்க்கப்பட்டது',
      needsReview: 'சரிபார்க்கவும்',
      chartTitle: 'சேமிக்கப்பட்ட அளவுகள்',
      saveVerified: 'சேமி',
    },
    assessment: {
      titleAdult: 'உடல்நலச் சரிபார்ப்பு',
      titleNewborn: 'பிறந்த குழந்தை சரிபார்ப்பு',
      subtitleAdult: 'சரிபார்க்கப்பட்ட அறிக்கை, அறிகுறிகள் மற்றும் தகவல் தரத்தை இணைத்து காட்டும்.',
      subtitleNewborn: 'மணிநேர வயது, பிறந்த வாரம் மற்றும் பிலிரூபின் அளவைப் பயன்படுத்தும்.',
      quickOverride: 'விரைவான எண்கள் (விருப்பம்)',
      run: 'சரிபார்ப்பு இயக்கு',
      running: 'கணக்கிடுகிறது...',
      nextSteps: 'அடுத்த படிகள்',
      explanationTitle: 'முடிவுக்குக் காரணமானவை',
      missingInfo: 'விடுபட்ட தகவல்கள்',
      emptyTitle: 'இன்னும் சரிபார்ப்பு இல்லை',
      emptyDesc: 'முடிவைப் பார்க்க சரிபார்ப்பு இயக்கு என்பதைத் தட்டவும்.',
      ackClinician: 'பார்த்ததாகக் குறி',
      reviewedBy: 'மருத்துவர் பார்த்தது',
      scorecardTitle: 'தகவல் தர அட்டவணை',
      scorecardSubtitle: 'தகவல் முழுமையை மட்டுமே காட்டும் — நோய் ஆபத்தை அல்ல.',
    },
    monitoring: {
      title: 'கண்காணிப்பு & சந்திப்புகள்',
      subtitle: 'பிலிரூபின், அறிகுறிகள், மருத்துவ சந்திப்புகளை ஒரே இடத்தில் பார்க்கவும்.',
      logEntry: 'குறிப்பு சேர்',
      scheduleVisit: 'சந்திப்பு சேர்',
      trendTitle: 'பிலிரூபின் காலப்போக்கு (mg/dL)',
      noTrend: 'வரைபடத்தைப் பார்க்க பிலிரூபின் அளவைச் சேர்க்கவும்.',
      timelineTitle: 'பதிவுகள்',
      visitsTitle: 'மருத்துவர் சந்திப்புகள்',
      noEntries: 'பதிவுகள் இல்லை.',
      noVisits: 'சந்திப்புகள் இல்லை.',
      markDone: 'முடிந்தது',
      ackEntry: 'பார்த்ததாகக் குறி',
    },
    assistant: {
      title: 'மருத்துவ உதவியாளர்',
      subtitle: 'தமிழ், ஆங்கிலம், இந்தியில் எளிய குரல் வழிப் பதில்கள்.',
      clear: 'அழி',
      emptyTitle: 'கேள்வி கேளுங்கள்',
      emptyDesc: 'மேலே உள்ள தலைப்பைத் தேர்ந்தெடுக்கவும் அல்லது உங்கள் கேள்வியை எழுதவும்.',
      placeholder: 'உங்கள் கேள்வியை எழுதுங்கள்...',
      send: 'அனுப்பு',
      urgentNotice: 'அவசர அறிகுறிகளுக்கு உடனடியாக மருத்துவரை அணுகவும்.',
    },
    info: {
      title: 'மஞ்சள் காமாலை அறிவோம்',
      subtitle: 'நம்பகமான பொதுச் சுகாதாரத் தகவல்கள் எளிய வார்த்தைகளில்.',
      regionTitle: 'உலகளாவிய தகவல்கள்',
      allRegions: 'அனைத்தும்',
      chartTitle: 'பிராந்திய வாரியான குறிப்புகள்',
      globalContext: 'உலகச் சுருக்கம்',
      guidelinesTitle: 'அதிகாரப்பூர்வ வழிகாட்டுதல்கள்',
      viewSource: 'மூலம் பார்',
    },
    research: {
      title: 'ஆராய்ச்சி & நேர்மை',
      subtitle: 'மாதிரி அளவீடுகள், விளக்கம் மற்றும் நியாய ஆய்வுகள் (மாதிரித் தரவு).',
      pillarsTitle: 'ஆராய்ச்சித் தூண்கள்',
      comparisonTitle: 'மாதிரி ஒப்பீடு (சோதனைத் தரவு)',
      rocTitle: 'ROC வளைவு',
      calibrationTitle: 'அளவுத்திருத்தம்',
      confusionTitle: 'குழப்ப அணி',
      fairnessTitle: 'தோல் நிற நியாய ஆய்வு',
      missingTitle: 'விடுபட்ட தரவு தாக்கம்',
      lightingTitle: 'வெளிச்ச நிலைத்தன்மை',
      ablationTitle: 'உள்ளீடு ஒப்பீடு',
      datasetsTitle: 'தரவுத்தொகுப்புகள்',
    },
    admin: {
      title: 'அறிக்கைகள் & நிர்வாகம்',
      subtitle: 'சுருக்கங்களைப் பதிவிறக்கவும் மற்றும் அனுமதிக்கப்பட்ட நிர்வாகத்தைக் கையாளவும்.',
      exportTitle: 'சுருக்கம் பதிவிறக்கு',
      downloadPdf: 'PDF பதிவிறக்கு',
      exportCsv: 'CSV பதிவிறக்கு',
      systemStatus: 'அமைப்பு நிலை',
      userMgmt: 'பயனர்கள் & பங்குகள்',
      auditTrail: 'செயல் பதிவு',
      restrictedNote: 'நிர்வாகக் கட்டுப்பாடுகள் நிர்வாகி கணக்கிற்கு மட்டுமே தெரியும்.',
    },
    settings: {
      title: 'அமைப்புகள் & தனியுரிமை',
      subtitle: 'மொழி, முறை, அறிவிப்புகள் மற்றும் கணக்குக் கட்டுப்பாடுகள்.',
      modeLabel: 'காட்சி முறை',
      langLabel: 'மொழி',
      notifTitle: 'அறிவிப்புகள் & அணுகல்தன்மை',
      savePrefs: 'மாற்றங்களைச் சேமி',
      saved: 'அமைப்புகள் சேமிக்கப்பட்டன.',
      sessionsTitle: 'சமீபத்திய உள்நுழைவுகள்',
      privacyTitle: 'தரவு & நீக்கம்',
      deleteAccount: 'என் கணக்கை நீக்கு',
    },
  },
  hi: {
    tagline: 'संकेतों को पहचानें। जोखिम समझें। समय पर कदम उठाएं।',
    nav: {
      home: 'होम',
      patients: 'मेरा स्वास्थ्य',
      camera: 'कैमरा जांच',
      reports: 'लैब रिपोर्ट',
      assessment: 'स्वास्थ्य जांच',
      monitoring: 'ट्रैकिंग',
      assistant: 'सहायक',
      info: 'जानकारी',
      research: 'शोध',
      admin: 'रिपोर्ट और प्रशासन',
      settings: 'सेटिंग्स',
    },
    simpleMode: 'सरल',
    proMode: 'प्रो',
    safetyShort: 'यह केवल स्वास्थ्य सहायता ऐप है — निदान नहीं। पीलिया की पुष्टि डॉक्टर और लैब जांच से कराएं।',
    newbornNoteShort: 'नवजात शिशु के लिए डॉक्टर और बिलीरुबिन जांच जरूरी है — केवल कैमरे पर निर्भर न रहें।',
    cameraNoteShort: 'फोटो केवल दृश्य गुणवत्ता दिखाती है; बिलीरुबिन नहीं माप सकती।',
    signOut: 'साइन आउट',
    common: {
      loading: 'लोड हो रहा है...',
      retry: 'फिर से कोशिश करें',
      cancel: 'रद्द करें',
      save: 'सेव करें',
      saving: 'सेव हो रहा है...',
      close: 'बंद करें',
      edit: 'बदलें',
      confirm: 'पुष्टि करें',
      delete: 'हटाएं',
      demo: 'डेमो',
      optional: 'वैकल्पिक',
      noData: 'अभी डेटा नहीं',
      activeProfile: 'चुनी हुई प्रोफाइल',
      selectProfileTitle: 'पहले प्रोफाइल चुनें',
      selectProfileDesc: 'मेरा स्वास्थ्य में प्रोफाइल चुनें या जोड़ें।',
      notifications: 'सूचनाएं',
      markAllRead: 'सब पढ़ा हुआ करें',
      noNotifications: 'कोई नई सूचना नहीं।',
      role: 'भूमिका',
      listen: 'सुनें',
      stop: 'रोकें',
    },
    auth: {
      welcome: 'स्वागत है',
      subtitle: 'डेमो में जल्दी आने के लिए बस कोई भी ईमेल डालें।',
      tabEmail: 'ईमेल',
      tabPassword: 'पासवर्ड',
      tabRegister: 'रजिस्टर',
      tabReset: 'रीसेट',
      emailLabel: 'ईमेल पता',
      passwordLabel: 'पासवर्ड',
      fullNameLabel: 'पूरा नाम',
      roleLabel: 'खाते का प्रकार',
      continueEmail: 'ईमेल से आगे बढ़ें',
      sendCode: 'कोड भेजें',
      verifyContinue: 'पुष्टि कर आगे बढ़ें',
      signIn: 'साइन इन',
      createAccount: 'खाता बनाएं',
      resetPassword: 'पासवर्ड बदलें',
      getCode: 'कोड पाएं',
      demoHint: 'लोकल डेमो: कोई भी ईमेल डालकर सैंपल रोगी खाता खोलें (कोई ईमेल नहीं भेजा जाता)।',
      roleDemos: 'त्वरित डेमो खाते',
      consentText: 'मैं समझता/समझती हूं कि यह सहायता ऐप है, निदान उपकरण नहीं।',
      newCodeLabel: 'रीसेट कोड',
      newPasswordLabel: 'नया पासवर्ड',
    },
    home: {
      welcome: 'नमस्ते',
      intro: 'संकेत देखने, रिपोर्ट रखने और शांत ढंग से देखभाल ट्रैक करने के सरल साधन।',
      startAssessment: 'जांच शुरू करें',
      cameraShortcut: 'कैमरा जांच',
      uploadShortcut: 'रिपोर्ट जोड़ें',
      profiles: 'प्रोफाइल',
      reports: 'रिपोर्ट',
      cameraChecks: 'फोटो',
      assessments: 'जांच',
      upcomingVisits: 'भेंट',
      manage: 'संभालें',
      open: 'खोलें',
      recentAssessments: 'हालिया जांच',
      remindersVisits: 'अगली भेंट',
      openMonitoring: 'ट्रैकिंग खोलें',
      jaundiceGuide: 'गाइड पढ़ें',
      noProfiles: 'पहले मेरा स्वास्थ्य में प्रोफाइल जोड़ें।',
      noAssessments: 'अभी कोई जांच नहीं।',
      noVisits: 'कोई अगली भेंट नहीं।',
      reliability: 'डेटा गुणवत्ता',
      uncertainty: 'अनिश्चितता',
    },
    patients: {
      title: 'मेरी स्वास्थ्य प्रोफाइल',
      subtitle: 'वयस्क, बच्चे और नवजात के लिए अलग और आसान फॉर्म।',
      addAdult: 'वयस्क जोड़ें',
      addChild: 'बच्चा जोड़ें',
      addNewborn: 'नवजात जोड़ें',
      emptyTitle: 'कोई प्रोफाइल नहीं',
      emptyDesc: 'स्वास्थ्य रिकॉर्ड रखने के लिए एक प्रोफाइल जोड़ें।',
      createFirst: 'पहली प्रोफाइल जोड़ें',
      runAssessment: 'जांच शुरू करें',
      age: 'उम्र',
      symptoms: 'लक्षण',
      conditions: 'स्थितियां',
      birthWeight: 'जन्म वजन',
      feeding: 'दूध पिलाना',
      complete: 'पूर्ण',
      saveProfile: 'सेव करें',
      displayName: 'नाम',
      sex: 'लिंग (वैकल्पिक)',
    },
    camera: {
      title: 'कैमरा जांच',
      subtitle: 'अवलोकन सहेजने से पहले फोटो की साफ-सफाई और रोशनी जांचता है।',
      enableCamera: 'कैमरा चालू करें',
      captureFrame: 'फोटो लें',
      stopCamera: 'रोकें',
      analyze: 'गुणवत्ता जांचें',
      analyzing: 'जांच हो रही है...',
      retake: 'फिर से लें',
      uploadImage: 'फोटो अपलोड करें',
      capturePreview: 'पूर्वावलोकन',
      qualityOutput: 'गुणवत्ता परिणाम',
      emptyPreview: 'साफ रोशनी में कैमरा चालू करें या फोटो अपलोड करें।',
      emptyResult: 'रोशनी और फोकस जांचने के लिए फोटो चुनें।',
      recentHistory: 'पिछली जांच',
      regions: {
        sclera: 'आंख का सफेद भाग',
        face: 'चेहरा',
        skin: 'त्वचा',
        palm: 'हथेली',
      },
      primary: 'मुख्य',
      supplementary: 'अतिरिक्त',
      pass: 'अच्छा',
      warn: 'ठीक',
      retakeBadge: 'फिर लें',
      issuesTitle: 'सुधार के सुझाव',
    },
    reports: {
      title: 'लैब रिपोर्ट',
      subtitle: 'रिपोर्ट अपलोड करें या मान डालें और सेव से पहले जांच लें।',
      upload: 'रिपोर्ट अपलोड',
      uploading: 'पढ़ रहा है...',
      manualEntry: 'मान डालें',
      emptyTitle: 'अभी कोई रिपोर्ट नहीं',
      emptyDesc: 'PDF या फोटो जोड़ें, या सीधे संख्या भरें।',
      testName: 'टेस्ट',
      value: 'मान',
      reference: 'सामान्य सीमा',
      confidence: 'मैच',
      verification: 'स्थिति',
      actions: 'कार्य',
      verified: 'सत्यापित',
      needsReview: 'जांचें',
      chartTitle: 'सहेजे गए लैब मान',
      saveVerified: 'सेव करें',
    },
    assessment: {
      titleAdult: 'स्वास्थ्य जांच',
      titleNewborn: 'नवजात जांच',
      subtitleAdult: 'सत्यापित रिपोर्ट, लक्षण और डेटा गुणवत्ता को साथ दिखाता है।',
      subtitleNewborn: 'घंटों में उम्र, गर्भकाल और मापे गए बिलीरुबिन का उपयोग करता है।',
      quickOverride: 'वैकल्पिक त्वरित मान',
      run: 'जांच करें',
      running: 'गणना हो रही है...',
      nextSteps: 'अगले कदम',
      explanationTitle: 'परिणाम के मुख्य कारण',
      missingInfo: 'गायब जानकारी',
      emptyTitle: 'अभी कोई जांच नहीं',
      emptyDesc: 'परिणाम और डेटा गुणवत्ता देखने के लिए जांच करें दबाएं।',
      ackClinician: 'समीक्षित करें',
      reviewedBy: 'डॉक्टर द्वारा देखा गया',
      scorecardTitle: 'डेटा गुणवत्ता स्कोरकार्ड',
      scorecardSubtitle: 'जानकारी कितनी पूरी है यह दिखाता है — बीमारी का जोखिम नहीं।',
    },
    monitoring: {
      title: 'ट्रैकिंग और भेंट',
      subtitle: 'बिलीरुबिन, लक्षण और डॉक्टर भेंट एक शांत सूची में रखें।',
      logEntry: 'नोट जोड़ें',
      scheduleVisit: 'भेंट जोड़ें',
      trendTitle: 'समय के साथ बिलीरुबिन (mg/dL)',
      noTrend: 'चार्ट देखने के लिए बिलीरुबिन मान जोड़ें।',
      timelineTitle: 'इतिहास',
      visitsTitle: 'भेंट',
      noEntries: 'अभी कोई नोट नहीं।',
      noVisits: 'कोई भेंट तय नहीं।',
      markDone: 'पूर्ण',
      ackEntry: 'समीक्षित करें',
    },
    assistant: {
      title: 'स्वास्थ्य सहायक',
      subtitle: 'हिंदी, तमिल और अंग्रेजी में सरल व आवाज वाले उत्तर।',
      clear: 'साफ करें',
      emptyTitle: 'सवाल पूछें',
      emptyDesc: 'ऊपर से विषय चुनें या अपना सवाल लिखें।',
      placeholder: 'अपना सवाल लिखें...',
      send: 'भेजें',
      urgentNotice: 'गंभीर लक्षण होने पर तुरंत डॉक्टर से मिलें।',
    },
    info: {
      title: 'पीलिया की जानकारी',
      subtitle: 'सरल शब्दों में विश्वसनीय स्वास्थ्य जानकारी।',
      regionTitle: 'वैश्विक कवरेज',
      allRegions: 'सभी',
      chartTitle: 'क्षेत्र अनुसार संदर्भ प्रविष्टियां',
      globalContext: 'वैश्विक सारांश',
      guidelinesTitle: 'आधिकारिक दिशानिर्देश',
      viewSource: 'स्रोत खोलें',
    },
    research: {
      title: 'शोध और निष्पक्षता',
      subtitle: 'सिंथेटिक डेटा पर मॉडल माप, व्याख्या और निष्पक्षता जांच।',
      pillarsTitle: 'शोध स्तंभ',
      comparisonTitle: 'मॉडल तुलना (टेस्ट सेट)',
      rocTitle: 'ROC वक्र',
      calibrationTitle: 'कैलिब्रेशन',
      confusionTitle: 'कन्फ्यूजन मैट्रिक्स',
      fairnessTitle: 'त्वचा-रंग निष्पक्षता जांच',
      missingTitle: 'गायब डेटा प्रभाव',
      lightingTitle: 'रोशनी स्थिरता',
      ablationTitle: 'इनपुट तुलना',
      datasetsTitle: 'डेटासेट सूची',
    },
    admin: {
      title: 'रिपोर्ट और प्रशासन',
      subtitle: 'सारांश डाउनलोड करें और अधिकृत प्रशासनिक विकल्प देखें।',
      exportTitle: 'सारांश डाउनलोड',
      downloadPdf: 'PDF डाउनलोड',
      exportCsv: 'CSV डाउनलोड',
      systemStatus: 'सिस्टम स्थिति',
      userMgmt: 'उपयोगकर्ता और भूमिकाएं',
      auditTrail: 'गतिविधि लॉग',
      restrictedNote: 'प्रशासनिक नियंत्रण केवल एडमिन खातों के लिए हैं।',
    },
    settings: {
      title: 'सेटिंग्स और गोपनीयता',
      subtitle: 'भाषा, मोड, सूचनाएं और खाता नियंत्रण बदलें।',
      modeLabel: 'डिस्प्ले मोड',
      langLabel: 'भाषा',
      notifTitle: 'सूचनाएं और सुलभता',
      savePrefs: 'बदलाव सेव करें',
      saved: 'सेटिंग्स सेव हो गईं।',
      sessionsTitle: 'हालिया साइन-इन',
      privacyTitle: 'डेटा और हटाना',
      deleteAccount: 'मेरा खाता हटाएं',
    },
  },
};
