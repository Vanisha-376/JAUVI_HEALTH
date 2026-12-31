/**
 * Offline-first browser storage adapter used ONLY when the frontend is deployed
 * statically (e.g., Netlify) without a configured VITE_API_BASE backend URL.
 * When VITE_API_BASE is set (or in local dev), all calls go to FastAPI.
 */
import evaluationReport from '../data/evaluation_report.json';
import { analyzeImageBlob } from './imageQuality';
import type { Language, PatientProfile, User } from '../types';

const STORE_KEY = 'jauvi_offline_state_v1';

interface OfflineState {
  user: User;
  patients: PatientProfile[];
  reports: Array<Record<string, unknown>>;
  observations: Array<Record<string, unknown>>;
  assessments: Array<Record<string, unknown>>;
  monitoring: Array<Record<string, unknown>>;
  appointments: Array<Record<string, unknown>>;
  notifications: Array<Record<string, unknown>>;
  messages: Array<Record<string, unknown>>;
  nextId: number;
}

function nowIso(): string {
  return new Date().toISOString();
}

function seedState(): OfflineState {
  const now = Date.now();
  const adultId = 1;
  const newbornId = 2;
  return {
    nextId: 100,
    user: {
      id: 1,
      email: 'visitor@jauvi.health',
      full_name: 'Ananya R.',
      role: 'patient',
      role_display_name: 'Patient',
      is_professional: false,
      is_demo: true,
      ui_mode: 'simple',
      preferred_language: 'en',
      notifications_enabled: true,
      email_alerts: false,
      reminder_alerts: true,
      high_contrast: false,
      consent_accepted: true,
      consent_timestamp: nowIso(),
      data_processing_opt_in: true,
      last_login_at: nowIso(),
      created_at: nowIso(),
    },
    patients: [
      {
        id: adultId,
        owner_id: 1,
        display_name: 'Ananya R.',
        patient_group: 'adult',
        relationship_to_user: 'self',
        sex: 'female',
        is_demo: false,
        age_years: 34,
        medical_history: 'Mild fatigue and routine follow-up check.',
        current_symptoms: ['Fatigue', 'Dark urine', 'Mild yellowing of eyes'],
        known_conditions: [],
        medications: '',
        caregiver_name: '',
        caregiver_contact: '',
        previous_notes: '',
        birth_datetime: null,
        age_hours: null,
        gestational_age_weeks: null,
        birth_weight_grams: null,
        current_weight_grams: null,
        feeding_type: '',
        newborn_risk_factors: [],
        previous_bilirubin_mg_dl: null,
        phototherapy_history: false,
        phototherapy_notes: '',
        skin_tone_group: 'fitzpatrick_III_IV',
        completeness: 0.9,
        created_at: nowIso(),
        updated_at: nowIso(),
      },
      {
        id: newbornId,
        owner_id: 1,
        display_name: 'Baby Aarav',
        patient_group: 'newborn',
        relationship_to_user: 'child',
        sex: 'male',
        is_demo: false,
        age_years: null,
        medical_history: '',
        current_symptoms: [],
        known_conditions: [],
        medications: '',
        caregiver_name: 'Karthik S.',
        caregiver_contact: '',
        previous_notes: '',
        birth_datetime: new Date(now - 56 * 3600_000).toISOString(),
        age_hours: 56,
        gestational_age_weeks: 37.5,
        birth_weight_grams: 2920,
        current_weight_grams: 2810,
        feeding_type: 'breastfeeding',
        newborn_risk_factors: ['Late preterm (35–37 weeks)'],
        previous_bilirubin_mg_dl: 11.8,
        phototherapy_history: false,
        phototherapy_notes: '',
        skin_tone_group: 'fitzpatrick_III_IV',
        completeness: 1.0,
        created_at: nowIso(),
        updated_at: nowIso(),
      },
    ],
    reports: [
      {
        id: 1,
        patient_id: adultId,
        original_filename: 'Adult_LFT_Panel_Sample.pdf',
        file_mime: 'application/pdf',
        file_size_bytes: 0,
        report_date: new Date(now - 2 * 86400_000).toISOString().slice(0, 10),
        extraction_engine: 'browser_local_store',
        extraction_status: 'verified',
        extraction_message: 'Verified sample panel.',
        raw_text_preview: 'Total Bilirubin: 2.8 mg/dL, ALT: 78 U/L, AST: 64 U/L, ALP: 138 U/L',
        is_demo: false,
        created_at: nowIso(),
        lab_values: [
          { id: 1, report_id: 1, patient_id: adultId, test_name: 'Total Bilirubin', value: 2.8, unit: 'mg/dL', reference_range: '0.1–1.2 mg/dL', confidence: 0.94, verified_by_user: true, verification_note: '', measured_date: new Date(now - 2 * 86400_000).toISOString().slice(0, 10) },
          { id: 2, report_id: 1, patient_id: adultId, test_name: 'Direct Bilirubin', value: 1.1, unit: 'mg/dL', reference_range: '0.0–0.3 mg/dL', confidence: 0.92, verified_by_user: true, verification_note: '', measured_date: new Date(now - 2 * 86400_000).toISOString().slice(0, 10) },
          { id: 3, report_id: 1, patient_id: adultId, test_name: 'ALT (SGPT)', value: 78, unit: 'U/L', reference_range: '7–56 U/L', confidence: 0.91, verified_by_user: true, verification_note: '', measured_date: new Date(now - 2 * 86400_000).toISOString().slice(0, 10) },
          { id: 4, report_id: 1, patient_id: adultId, test_name: 'AST (SGOT)', value: 64, unit: 'U/L', reference_range: '10–40 U/L', confidence: 0.91, verified_by_user: true, verification_note: '', measured_date: new Date(now - 2 * 86400_000).toISOString().slice(0, 10) },
        ],
      },
    ],
    observations: [
      {
        id: 1,
        patient_id: adultId,
        region: 'sclera',
        device_label: 'Browser Camera',
        lighting_note: 'Natural daylight',
        quality_status: 'pass',
        quality_score: 84,
        metrics: { resolution_width: 1280, resolution_height: 720, blur_laplacian_var: 148.5, brightness_mean: 142, overexposed_fraction: 0.02, warm_ambient_cast_index: 0.04, cielab_b_star_white_balanced: 13.4 },
        issues: [],
        recommendations: ['Balanced daylight capture.'],
        is_demo: false,
        created_at: nowIso(),
      },
    ],
    assessments: [
      {
        id: 1,
        patient_id: adultId,
        workflow_type: 'adult',
        model_name: 'Gradient Boosting (Offline Reference)',
        model_status: 'experimental',
        support_tier: 'moderate_followup',
        risk_score: 0.58,
        uncertainty_level: 'low',
        reliability_score: 86,
        reliability_status: 'assessable',
        reliability_breakdown: {
          reliability_score: 86,
          status: 'assessable',
          is_medical_risk_score: false,
          components: {
            image_quality_score: 84,
            lighting_suitability: 'Suitable',
            image_clarity: 'Clear',
            lab_availability_score: 100,
            lab_availability_status: '4 verified marker(s)',
            profile_completeness_score: 90,
            missing_count: 0,
            missing_fields: [],
            model_validation_status: 'Experimental Benchmark (Synthetic data)',
          },
          insufficiency_reasons: [],
        },
        feature_contributions: [
          { feature: 'total_bilirubin', label: 'Total Bilirubin (mg/dL)', value: 2.8, contribution: 0.21, direction: 'increases_concern', note: 'Above adult typical 0.1–1.2 mg/dL.' },
          { feature: 'alt', label: 'ALT / SGPT (U/L)', value: 78, contribution: 0.11, direction: 'increases_concern', note: 'Mildly elevated.' },
          { feature: 'dark_urine', label: 'Dark Urine Reported', value: 1, contribution: 0.08, direction: 'increases_concern', note: 'Reported symptom.' },
        ],
        missing_fields: [],
        inputs_snapshot: { total_bilirubin: 2.8, alt: 78 },
        explanation_summary: 'Moderate follow-up priority informed by elevated total bilirubin (2.8 mg/dL), ALT (78 U/L), and dark urine.',
        next_steps: ['Plan a clinic visit to review your verified lab report.', 'Watch for fever, severe pain, or worsening yellowing.'],
        disclaimer: 'Healthcare-support guidance only — confirm with a licensed clinician.',
        clinician_acknowledged: false,
        acknowledged_note: '',
        is_demo: false,
        created_at: nowIso(),
      },
      {
        id: 2,
        patient_id: newbornId,
        workflow_type: 'newborn',
        model_name: 'AAP 2022–Aligned Neonatal Reference',
        model_status: 'guideline_reference',
        support_tier: 'high_priority',
        risk_score: null,
        uncertainty_level: 'moderate',
        reliability_score: 92,
        reliability_status: 'assessable',
        reliability_breakdown: {
          reliability_score: 92,
          status: 'assessable',
          is_medical_risk_score: false,
          components: {
            image_quality_score: null,
            lighting_suitability: 'No image needed',
            image_clarity: 'N/A',
            lab_availability_score: 100,
            lab_availability_status: 'TSB 11.8 mg/dL recorded',
            profile_completeness_score: 100,
            missing_count: 0,
            missing_fields: [],
            model_validation_status: 'Guideline Reference (AAP 2022–aligned)',
          },
          insufficiency_reasons: [],
        },
        feature_contributions: [
          { feature: 'measured_bilirubin', label: 'Measured Bilirubin (TSB)', value: 11.8, contribution: 0.16, direction: 'increases_concern', note: 'Compared against ~11.8 mg/dL reference band at 56h, 37.5w.' },
          { feature: 'gestational_age_weeks', label: 'Gestational Age (weeks)', value: 37.5, contribution: 0.12, direction: 'increases_concern', note: 'Late preterm infants have lower thresholds.' },
        ],
        missing_fields: [],
        inputs_snapshot: { age_hours: 56, gestational_age_weeks: 37.5, bilirubin_mg_dl: 11.8 },
        explanation_summary: 'At 56 hours & 37.5 weeks gestation, TSB 11.8 mg/dL is near the AAP 2022–aligned reference band.',
        next_steps: ['Confirm exact threshold with your pediatrician using official AAP 2022 nomograms.', 'Never rely on a camera check alone for newborns.'],
        disclaimer: 'Educational reference only — seek prompt pediatric evaluation.',
        clinician_acknowledged: false,
        acknowledged_note: '',
        is_demo: false,
        created_at: nowIso(),
      },
    ],
    monitoring: [
      { id: 1, patient_id: adultId, record_type: 'bilirubin', title: 'Baseline bilirubin check', severity: 'info', numeric_value: 1.1, unit: 'mg/dL', details: 'Baseline reading.', acknowledged_by_clinician: false, clinician_note: '', recorded_at: new Date(now - 7 * 86400_000).toISOString() },
      { id: 2, patient_id: adultId, record_type: 'bilirubin', title: 'Repeat LFT panel', severity: 'moderate', numeric_value: 2.8, unit: 'mg/dL', details: 'Scheduled for clinician review.', acknowledged_by_clinician: false, clinician_note: '', recorded_at: new Date(now - 2 * 86400_000).toISOString() },
      { id: 3, patient_id: newbornId, record_type: 'bilirubin', title: 'Newborn TSB at 36h', severity: 'info', numeric_value: 10.4, unit: 'mg/dL', details: 'Routine newborn check.', acknowledged_by_clinician: false, clinician_note: '', recorded_at: new Date(now - 20 * 3600_000).toISOString() },
      { id: 4, patient_id: newbornId, record_type: 'bilirubin', title: 'Newborn TSB at 56h', severity: 'moderate', numeric_value: 11.8, unit: 'mg/dL', details: 'Follow-up scheduled.', acknowledged_by_clinician: false, clinician_note: '', recorded_at: new Date(now - 2 * 3600_000).toISOString() },
    ],
    appointments: [
      { id: 1, patient_id: adultId, title: 'Liver Function Follow-up', provider_name: 'Dr. Meera Nair', location: 'Community Health Center', scheduled_for: new Date(now + 3 * 86400_000).toISOString(), status: 'scheduled', reminder_enabled: true, notes: 'Bring printed lab report.' },
      { id: 2, patient_id: newbornId, title: 'Newborn Bilirubin Check', provider_name: 'Pediatric OPD', location: 'District Hospital', scheduled_for: new Date(now + 18 * 3600_000).toISOString(), status: 'scheduled', reminder_enabled: true, notes: 'Repeat TSB/TcB measurement.' },
    ],
    notifications: [
      { id: 1, title: 'Welcome to JAUVI HEALTH', message: 'Offline-ready workspace active. Records stay safely in your browser until you connect a cloud API.', level: 'info', category: 'general', is_read: false, link_route: 'home', created_at: nowIso() },
    ],
    messages: [],
  };
}

function loadState(): OfflineState {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return JSON.parse(raw) as OfflineState;
  } catch {
    // reset on corrupt state
  }
  const s = seedState();
  saveState(s);
  return s;
}

function saveState(s: OfflineState): void {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(s));
  } catch {
    // ignore storage quota errors
  }
}

function assistantAnswer(message: string, lang: Language): { content: string; urgent_flag: boolean; sources: string[] } {
  const q = message.toLowerCase();
  const urgent = ['newborn', 'baby', 'fever', 'sleepy', 'poor feeding', 'not feeding', 'bleed', 'confusion', 'pain', 'காய்ச்சல்', 'மயக்கம்', 'बुखार', 'बेहोश', 'नवजात'].some((k) => q.includes(k));

  const pick = (en: string, ta: string, hi: string) => (lang === 'ta' ? ta : lang === 'hi' ? hi : en);

  let content = pick(
    'Jaundice is a yellow tint in the whites of the eyes or skin caused by bilirubin build-up. A simple blood test and doctor check confirm the cause. Ask about home light checks, stool/urine clues, newborn care, or lab reports.',
    'மஞ்சள் காமாலை என்பது பிலிரூபின் அதிகமாவதால் கண் அல்லது தோல் மஞ்சள் நிறமாக மாறும் நிலை. எளிய இரத்தப் பரிசோதனை மற்றும் மருத்துவர் ஆலோசனை மூலம் காரணத்தை அறியலாம்.',
    'पीलिया बिलीरुबिन बढ़ने से आंखों या त्वचा में पीलेपन का संकेत है। कारण जानने के लिए डॉक्टर और साधारण ब्लड टेस्ट ज़रूरी है।'
  );
  let sources = ['WHO', 'CDC', 'AAP 2022'];

  if (q.includes('camera') || q.includes('photo') || q.includes('light') || q.includes('கேமரா') || q.includes('कैमरा')) {
    content = pick(
      'Room bulbs add fake yellow or blue tints. Use the White-Paper Light Test in daylight first — photos alone cannot confirm or rule out jaundice or measure bilirubin.',
      'அறை பல்ப் வெளிச்சம் தவறான மஞ்சள் நிறத்தைக் காட்டும். முதலில் பகல் வெளிச்சத்தில் வெள்ளைத் தாள் சோதனை செய்யுங்கள்; புகைப்படம் மட்டும் போதாது.',
      'कमरे की रोशनी झूठा पीला या नीला रंग दिखा सकती है। पहले दिन की रोशनी में सफेद कागज़ जांच करें; केवल फोटो बिलीरुबिन नहीं माप सकती।'
    );
    sources = ['JAUVI Safety Policy'];
  } else if (q.includes('newborn') || q.includes('baby') || q.includes('குழந்தை') || q.includes('नवजात')) {
    content = pick(
      'For newborns, yellowing in the first 24 hours, poor feeding, fever, or hard-to-wake sleepiness needs a doctor right away. Doctors check exact age in hours and a bilirubin test.',
      'பிறந்த குழந்தைகளுக்கு முதல் 24 மணி நேரத்தில் மஞ்சள் நிறம், பால் குடிக்காமை, காய்ச்சல் அல்லது அதிக தூக்கம் இருந்தால் உடனே மருத்துவரைப் பார்க்கவும்.',
      'नवजात शिशु में पहले 24 घंटे में पीलापन, दूध न पीना, बुखार या न जागना होने पर तुरंत डॉक्टर से मिलें।'
    );
    sources = ['AAP 2022', 'WHO Newborn Health'];
  } else if (q.includes('lab') || q.includes('alt') || q.includes('ast') || q.includes('report') || q.includes('रिपोर्ट')) {
    content = pick(
      'Liver reports usually show Total/Direct/Indirect Bilirubin and enzymes (ALT, AST, ALP, GGT). Always compare units (mg/dL vs µmol/L) with the original printed report.',
      'பரிசோதனை அறிக்கையில் பிலிரூபின் மற்றும் ALT, AST, ALP, GGT ஆகியவை இருக்கும். அலகுகளை (mg/dL / µmol/L) அசல் அறிக்கையுடன் சரிபார்க்கவும்.',
      'लिवर रिपोर्ट में बिलीरुबिन और ALT, AST, ALP, GGT होते हैं। इकाइयों (mg/dL या µmol/L) को मूल रिपोर्ट से ज़रूर मिलाएं।'
    );
    sources = ['MedlinePlus'];
  }

  if (urgent) {
    content = pick('⚠️ Please contact a doctor promptly for these signs.\n\n', '⚠️ இந்த அறிகுறிகளுக்கு உடனே மருத்துவரை அணுகவும்.\n\n', '⚠️ इन संकेतों के लिए तुरंत डॉक्टर से मिलें।\n\n') + content;
  }
  return { content, urgent_flag: urgent, sources };
}

const INFO_STATIC = {
  education_sections: [
    { id: 'overview', title: 'What is Jaundice?', summary: 'A yellow tint in the eyes or skin from extra bilirubin — a sign, not a single disease.', points: ['Bilirubin forms naturally as red blood cells renew.', 'The liver clears bilirubin into bile and stool.', 'A doctor and simple blood test identify the real cause.'] },
    { id: 'everyday', title: 'Everyday Clues at Home', summary: 'Looking only at eyes under a bedroom bulb misses important context.', points: ['White-Paper Light Test: check room bulbs before looking.', 'Dark tea-coloured urine can be an early clue.', 'Pale/white/clay stools (inspired by Japan & Taiwan home cards) need prompt care.'] },
    { id: 'newborn', title: 'Extra Care for Newborns', summary: 'Babies need exact hours of life and measured bilirubin — never guess from a photo.', points: ['First-24-hour yellowing always needs urgent care.', 'Watch feeding, wet diapers, fever, and alertness.'] },
    { id: 'prevention', title: 'Simple Prevention', summary: 'Clean habits and timely care protect liver health.', points: ['Hepatitis A & B vaccines when recommended.', 'Safe drinking water and clean food.', 'Avoid unverified home cures or self-medication.'] },
  ],
  regional_profiles: [
    { region: 'India', focus: 'Newborn screening & hepatitis prevention', sources: 'MoHFW (FBNC & NVHCP)', year: '2023–2024', population: 'Rural & urban families', definition: 'Programme access summary', accessibility_note: 'Gap persists between tertiary hospitals and primary health centers for timely TSB testing.', limitations: 'No fabricated state percentages.', reference_count: 3 },
    { region: 'Other Asian Countries', focus: 'G6PD awareness & stool colour home cards', sources: 'WHO SEARO/WPRO, Taiwan/Japan cards', year: '2022–2024', population: 'South & East Asian families', definition: 'Home awareness programmes', accessibility_note: 'Simple visual stool cards help parents act early even in rural homes.', limitations: 'Multi-country overview.', reference_count: 2 },
    { region: 'Africa', focus: 'Preventable severe newborn jaundice', sources: 'WHO AFRO, UNICEF', year: '2015–2023', population: 'Newborns & caregivers', definition: 'Access & referral burden', accessibility_note: 'Objective bilirubin checks matter where visual skin inspection is harder.', limitations: 'Home-birth under-reporting.', reference_count: 2 },
    { region: 'Europe', focus: 'Hospital TSB/TcB & postnatal care', sources: 'WHO Europe, NICE', year: '2022–2024', population: 'Newborns & adults', definition: 'National clinical guidance', accessibility_note: 'Multilingual guides help rural and migrant families.', limitations: 'Guidelines vary by country.', reference_count: 2 },
    { region: 'North America', focus: 'AAP 2022 hour-specific thresholds', sources: 'AAP (2022), CDC (2024)', year: '2022–2024', population: '≥35w newborns & adults', definition: 'Published guidelines', accessibility_note: 'Equity gaps remain for rural households.', limitations: 'Adapt locally worldwide.', reference_count: 2 },
    { region: 'South America', focus: 'Maternal-newborn awareness & vaccines', sources: 'PAHO / WHO', year: '2022–2024', population: 'General population', definition: 'Regional care frameworks', accessibility_note: 'Remote areas benefit from community health workers.', limitations: 'Check local bulletins.', reference_count: 1 },
    { region: 'Australia & Oceania', focus: 'Remote telehealth referral', sources: 'Perinatal frameworks, WHO WPRO', year: '2022–2024', population: 'Urban & remote islands', definition: 'Regional care pathways', accessibility_note: 'Remote transport planning supports timely follow-up.', limitations: 'High-level overview.', reference_count: 1 },
  ],
  guidelines: [
    { code: 'AAP_2022', title: 'AAP 2022 Newborn Hyperbilirubinemia Guideline', source_org: 'American Academy of Pediatrics', year_or_date: '2022', population: 'Newborns ≥35 weeks', region: 'US / Global ref', license_or_access: 'Published', key_points: ['Use hour-specific TSB/TcB by gestational age.', 'Visual inspection alone is unreliable.'], url: 'https://publications.aap.org/pediatrics/article/150/3/e2022058859/188726/Clinical-Practice-Guideline-Revision-Management-of', limitations: 'Educational band approximation only.' },
    { code: 'WHO_NB', title: 'WHO Newborn Health Recommendations', source_org: 'World Health Organization', year_or_date: '2022', population: 'Newborns globally', region: 'Global', license_or_access: 'Open Access', key_points: ['Recognize danger signs early.', 'Prompt referral for suspected severe jaundice.'], url: 'https://www.who.int/health-topics/newborn-health', limitations: 'Adapt to local protocols.' },
  ],
  global_statistics: [
    { code: 'NNJ', title: 'Neonatal Jaundice Context', source_org: 'WHO / Bhutani et al. / Olusanya et al.', year_or_date: '2013–2015', population: 'Live-born neonates', region: 'Global', metric: 'Mild jaundice is common after 24 hours; severe burden concentrates where screening and phototherapy access are limited.', definition: 'Elevated bilirubin relative to postnatal hours.', note: 'Rates vary by registry.', limitations: 'Under-reporting in home births.' },
    { code: 'HEP', title: 'Viral Hepatitis Context', source_org: 'WHO Global Hepatitis Report', year_or_date: '2024', population: 'General population', region: 'Global', metric: 'Viral hepatitis B and C remain major preventable causes of liver illness where jaundice may appear.', definition: 'Lab-confirmed infection.', note: 'Verify national rates directly.', limitations: 'Many non-viral causes also exist.' },
  ],
  integrity_note: 'Source-cited public-health guidance (WHO, UNICEF, CDC, AAP, MoHFW India). Zero invented numbers.',
};

const RESEARCH_PILLARS = [
  { code: 'A', title: 'White-Paper Light Check', existing: 'Rooms bulbs mislead eyes & phones.', proposed: 'On-device paper balance test before capture.', status: 'Live on Home' },
  { code: 'B', title: 'Multi-Region Clues', existing: 'Eye-only photo checks.', proposed: 'Combine eyes, urine, stool colour (Japan/Taiwan inspired) & energy.', status: 'Live on Home' },
  { code: 'C', title: 'Skin-Tone Fairness', existing: 'Melanin shifts surface colorimetry.', proposed: 'Exclude skin tone from training; audit across Fitzpatrick groups.', status: 'Audited' },
  { code: 'D', title: 'Cross-Device Shift', existing: 'Camera ISPs vary widely.', proposed: 'Track white-balance gain/offset sensitivity.', status: 'Simulated' },
  { code: 'E', title: 'Explainable AI', existing: 'Opaque risk numbers.', proposed: 'Feature-level contribution chart vs baseline.', status: 'Live' },
  { code: 'F', title: 'Missing-Data Handling', existing: 'Incomplete panels break models.', proposed: 'Imputation + explicit degradation stress tests.', status: 'Live' },
  { code: 'G', title: 'Reliability Scorecard', existing: 'Confident scores on bad inputs.', proposed: 'Decouple data completeness from illness risk.', status: 'Live' },
  { code: 'H', title: 'Age-Specific Safety', existing: 'Mixing adult & baby logic.', proposed: 'Separate adult ML vs AAP 2022–aligned baby curve.', status: 'Live' },
];

export async function handleLocalApi<T>(path: string, options: RequestInit = {}): Promise<T> {
  const s = loadState();
  const method = (options.method || 'GET').toUpperCase();
  const body =
    typeof options.body === 'string' && options.body
      ? (JSON.parse(options.body) as Record<string, unknown>)
      : {};

  // Auth
  if (path === '/api/auth/me' && method === 'GET') return { user: s.user } as T;
  if (path === '/api/auth/me' && method === 'PATCH') {
    s.user = { ...s.user, ...body } as User;
    saveState(s);
    return { user: s.user } as T;
  }
  if (path === '/api/auth/demo-login' || path === '/api/auth/login' || path === '/api/auth/register' || path === '/api/auth/login-code/verify') {
    if (typeof body.email === 'string' && body.email) {
      s.user.email = body.email;
      const nameGuess = body.full_name || body.email.split('@')[0];
      s.user.full_name = String(nameGuess);
    }
    saveState(s);
    return { access_token: 'local_offline_session', expires_at: nowIso(), user: s.user } as T;
  }
  if (path === '/api/auth/logout') return { message: 'Signed out.' } as T;
  if (path === '/api/auth/sessions') return { sessions: [{ id: 1, user_agent: 'Current browser (Offline-ready)', is_revoked: false, created_at: nowIso(), expires_at: nowIso() }] } as T;
  if (path === '/api/auth/password-reset/request') return { message: 'Use any email on the Email tab in offline browser mode.' } as T;

  // Dashboard
  if (path === '/api/dashboard/summary') {
    return {
      counts: {
        patients: s.patients.length,
        reports: s.reports.length,
        camera_checks: s.observations.length,
        assessments: s.assessments.length,
        upcoming_appointments: s.appointments.filter((a) => a.status === 'scheduled').length,
      },
      unread_notifications: s.notifications.filter((n) => !n.is_read).length,
      patient_summaries: s.patients.slice(0, 5),
      recent_assessments: s.assessments.slice(0, 4).map((a) => ({
        ...a,
        patient_name: s.patients.find((p) => p.id === a.patient_id)?.display_name || '',
      })),
      recent_monitoring: s.monitoring.slice(0, 5),
      upcoming_appointments: s.appointments
        .filter((a) => a.status === 'scheduled')
        .slice(0, 3)
        .map((a) => ({ ...a, patient_name: s.patients.find((p) => p.id === a.patient_id)?.display_name || '' })),
    } as T;
  }

  // Patients
  if (path === '/api/patients' && method === 'GET') return { patients: s.patients } as T;
  if (path === '/api/patients' && method === 'POST') {
    const id = s.nextId++;
    const p: PatientProfile = {
      id,
      owner_id: 1,
      display_name: String(body.display_name || 'Profile'),
      patient_group: (body.patient_group as PatientProfile['patient_group']) || 'adult',
      relationship_to_user: 'self',
      sex: String(body.sex || 'prefer_not_to_say'),
      is_demo: false,
      age_years: body.age_years != null ? Number(body.age_years) : null,
      medical_history: String(body.medical_history || ''),
      current_symptoms: (body.current_symptoms as string[]) || [],
      known_conditions: (body.known_conditions as string[]) || [],
      medications: String(body.medications || ''),
      caregiver_name: String(body.caregiver_name || ''),
      caregiver_contact: String(body.caregiver_contact || ''),
      previous_notes: '',
      birth_datetime: null,
      age_hours: body.age_hours != null ? Number(body.age_hours) : null,
      gestational_age_weeks: body.gestational_age_weeks != null ? Number(body.gestational_age_weeks) : null,
      birth_weight_grams: body.birth_weight_grams != null ? Number(body.birth_weight_grams) : null,
      current_weight_grams: body.current_weight_grams != null ? Number(body.current_weight_grams) : null,
      feeding_type: String(body.feeding_type || ''),
      newborn_risk_factors: (body.newborn_risk_factors as string[]) || [],
      previous_bilirubin_mg_dl: body.previous_bilirubin_mg_dl != null ? Number(body.previous_bilirubin_mg_dl) : null,
      phototherapy_history: Boolean(body.phototherapy_history),
      phototherapy_notes: '',
      skin_tone_group: String(body.skin_tone_group || 'not_specified'),
      completeness: 0.85,
      created_at: nowIso(),
      updated_at: nowIso(),
    };
    s.patients.unshift(p);
    saveState(s);
    return { patient: p } as T;
  }
  const pDel = path.match(/^\/api\/patients\/(\d+)$/);
  if (pDel && method === 'DELETE') {
    const id = Number(pDel[1]);
    s.patients = s.patients.filter((p) => p.id !== id);
    saveState(s);
    return { message: 'Deleted.' } as T;
  }

  // Camera (browser-local history + real canvas check fallback notice)
  const camHist = path.match(/^\/api\/camera\/history\/(\d+)$/);
  if (camHist) {
    const pid = Number(camHist[1]);
    return { observations: s.observations.filter((o) => o.patient_id === pid) } as T;
  }
  if (path === '/api/camera/analyze' && options.body instanceof FormData) {
    const pid = Number(options.body.get('patient_id'));
    const region = String(options.body.get('region') || 'sclera');
    const lighting = String(options.body.get('lighting_note') || 'Natural daylight');
    const file = options.body.get('file');
    if (!(file instanceof Blob) || file.size === 0) {
      throw new Error('No image received. Please capture or upload a photo first.');
    }
    const result = await analyzeImageBlob(file, region, lighting);
    const patient = s.patients.find((p) => p.id === pid);
    const newbornWarning =
      patient?.patient_group === 'newborn'
        ? 'CRITICAL NEWBORN REMINDER: Camera observations MUST NEVER be used to rule out neonatal jaundice or delay bilirubin (TcB/TSB) measurement and pediatric evaluation.'
        : null;
    const obsId = s.nextId++;
    const createdAt = nowIso();
    // Save lightweight metadata in localStorage (skip giant base64 strings to avoid quota exhaustion)
    s.observations.unshift({
      id: obsId,
      patient_id: pid,
      region: result.region,
      device_label: 'Browser On-Device Check',
      lighting_note: result.lighting_note,
      quality_status: result.quality_status,
      quality_score: result.quality_score,
      body_part_detected: result.body_part_detected,
      metrics: result.metrics,
      issues: result.issues,
      recommendations: result.recommendations,
      is_demo: false,
      created_at: createdAt,
    });
    saveState(s);
    return {
      observation_id: obsId,
      patient_id: pid,
      patient_group: patient?.patient_group || 'adult',
      newborn_warning: newbornWarning,
      created_at: createdAt,
      ...result,
    } as T;
  }

  // Reports
  if (path === '/api/reports/capabilities') return { engines: { pypdf: false, builtin_pdf_parser: true, tesseract_ocr: false }, allowed_extensions: ['.pdf', '.jpg', '.jpeg', '.png'] } as T;
  const rptList = path.match(/^\/api\/reports\/patient\/(\d+)$/);
  if (rptList) {
    const pid = Number(rptList[1]);
    return { reports: s.reports.filter((r) => r.patient_id === pid) } as T;
  }
  if (path === '/api/reports/manual-entry' && method === 'POST') {
    const pid = Number(body.patient_id);
    const entries = (body.entries as Array<Record<string, unknown>>) || [];
    const rptId = s.nextId++;
    const report = {
      id: rptId,
      patient_id: pid,
      original_filename: `Manual_Entry_${String(body.report_date || nowIso().slice(0, 10))}`,
      file_mime: 'text/plain',
      file_size_bytes: 0,
      report_date: String(body.report_date || nowIso().slice(0, 10)),
      extraction_engine: 'manual_entry',
      extraction_status: 'verified',
      extraction_message: 'Saved directly in browser.',
      raw_text_preview: '',
      is_demo: false,
      created_at: nowIso(),
      lab_values: entries.map((e) => ({
        id: s.nextId++,
        report_id: rptId,
        patient_id: pid,
        test_name: String(e.test_name || ''),
        value: Number(e.value),
        unit: String(e.unit || 'mg/dL'),
        reference_range: String(e.reference_range || ''),
        confidence: 1,
        verified_by_user: true,
        verification_note: '',
        measured_date: String(body.report_date || nowIso().slice(0, 10)),
      })),
    };
    s.reports.unshift(report);
    saveState(s);
    return { report } as T;
  }

  // Assessments
  const aList = path.match(/^\/api\/assessments\/patient\/(\d+)$/);
  if (aList) {
    const pid = Number(aList[1]);
    return { assessments: s.assessments.filter((a) => a.patient_id === pid) } as T;
  }
  if (path === '/api/assessments/run' && method === 'POST') {
    const pid = Number(body.patient_id);
    const p = s.patients.find((x) => x.id === pid);
    const isNb = p?.patient_group === 'newborn';
    const bili = body.total_bilirubin != null ? Number(body.total_bilirubin) : isNb ? p?.previous_bilirubin_mg_dl : 2.8;
    const hrs = body.age_hours != null ? Number(body.age_hours) : p?.age_hours ?? 48;
    const ga = body.gestational_age_weeks != null ? Number(body.gestational_age_weeks) : p?.gestational_age_weeks ?? 38;
    const rec = {
      id: s.nextId++,
      patient_id: pid,
      workflow_type: p?.patient_group || 'adult',
      model_name: isNb ? 'AAP 2022–Aligned Neonatal Reference' : 'Multimodal Check (Offline Reference)',
      model_status: isNb ? 'guideline_reference' : 'experimental',
      support_tier: bili == null ? 'inconclusive' : bili >= (isNb ? 14 : 3.5) ? 'urgent_clinical' : bili >= (isNb ? 11 : 1.5) ? 'moderate_followup' : 'low_concern',
      risk_score: isNb ? null : bili != null ? Math.min(0.95, Math.max(0.1, bili / 6)) : null,
      uncertainty_level: bili == null ? 'high' : 'moderate',
      reliability_score: bili == null ? 38 : 84,
      reliability_status: bili == null ? 'inconclusive' : 'assessable',
      reliability_breakdown: {
        reliability_score: bili == null ? 38 : 84,
        status: bili == null ? 'inconclusive' : 'assessable',
        is_medical_risk_score: false,
        components: {
          image_quality_score: 82,
          lighting_suitability: 'Suitable',
          image_clarity: 'Clear',
          lab_availability_score: bili == null ? 0 : 100,
          lab_availability_status: bili == null ? 'No lab value' : `Bilirubin ${bili} mg/dL`,
          profile_completeness_score: 85,
          missing_count: bili == null ? 1 : 0,
          missing_fields: bili == null ? ['Measured bilirubin'] : [],
          model_validation_status: isNb ? 'AAP 2022–aligned reference' : 'Experimental benchmark',
        },
        insufficiency_reasons: bili == null ? ['Add a bilirubin lab value for a complete check.'] : [],
      },
      feature_contributions: bili != null ? [{ feature: 'total_bilirubin', label: 'Total Bilirubin (mg/dL)', value: bili, contribution: bili >= 2 ? 0.2 : -0.1, direction: bili >= 2 ? 'increases_concern' : 'decreases_concern', note: 'Reference comparison.' }] : [],
      missing_fields: bili == null ? ['Total Bilirubin'] : [],
      inputs_snapshot: { age_hours: hrs, gestational_age_weeks: ga, bilirubin_mg_dl: bili },
      explanation_summary: isNb ? `Newborn reading ${bili ?? 'missing'} mg/dL at ${hrs}h (${ga}w).` : `Adult reading ${bili ?? 'missing'} mg/dL evaluated locally.`,
      next_steps: ['Confirm suspected jaundice with a doctor and simple bilirubin blood test.'],
      disclaimer: 'Support & research guidance only — not a medical diagnosis.',
      clinician_acknowledged: false,
      acknowledged_note: '',
      is_demo: false,
      created_at: nowIso(),
    };
    s.assessments.unshift(rec);
    saveState(s);
    return { assessment: rec } as T;
  }

  // Monitoring & Notifications
  if (path === '/api/monitoring/notifications') {
    return { notifications: s.notifications, unread_count: s.notifications.filter((n) => !n.is_read).length } as T;
  }
  if (path === '/api/monitoring/notifications/mark-read') {
    s.notifications = s.notifications.map((n) => ({ ...n, is_read: true }));
    saveState(s);
    return { message: 'Marked read.' } as T;
  }
  const monGet = path.match(/^\/api\/monitoring\/patient\/(\d+)$/);
  if (monGet) {
    const pid = Number(monGet[1]);
    const records = s.monitoring.filter((m) => m.patient_id === pid);
    const appts = s.appointments.filter((a) => a.patient_id === pid);
    const trend = records
      .filter((r) => r.record_type === 'bilirubin' && r.numeric_value != null)
      .reverse()
      .map((r) => ({ date: String(r.recorded_at || '').slice(0, 10), bilirubin: Number(r.numeric_value), unit: String(r.unit || 'mg/dL'), source: String(r.title || '') }));
    return {
      records,
      appointments: appts,
      bilirubin_trend: trend,
      assessment_history: s.assessments.filter((a) => a.patient_id === pid),
      trend_note: 'Recorded values shown chronologically.',
    } as T;
  }
  if (path === '/api/monitoring/records' && method === 'POST') {
    const pid = Number(body.patient_id);
    const p = s.patients.find((x) => x.id === pid);
    const rank: Record<string, number> = { info: 0, mild: 1, moderate: 2, urgent: 3 };
    let sev = typeof body.severity === 'string' && body.severity in rank ? body.severity : 'info';
    if (body.record_type === 'bilirubin' && body.numeric_value != null) {
      const val = Number(body.numeric_value);
      const auto =
        p?.patient_group === 'newborn'
          ? val > 15 ? 'urgent' : val > 12 ? 'moderate' : val > 8 ? 'mild' : 'info'
          : val > 5 ? 'urgent' : val > 2.5 ? 'moderate' : val > 1.2 ? 'mild' : 'info';
      if (rank[auto] > rank[sev]) sev = auto;
    }
    s.monitoring.unshift({ id: s.nextId++, ...body, severity: sev, acknowledged_by_clinician: false, clinician_note: '', recorded_at: nowIso() });
    saveState(s);
    return { message: 'Saved.' } as T;
  }
  if (path === '/api/monitoring/appointments' && method === 'POST') {
    s.appointments.push({ id: s.nextId++, ...body, status: 'scheduled', reminder_enabled: true });
    saveState(s);
    return { message: 'Saved.' } as T;
  }

  // Assistant
  if (path === '/api/assistant/history' && method === 'GET') {
    return {
      messages: s.messages,
      quick_prompts: {
        en: ['Can a room light fool my eyes?', 'When is a newborn urgent?', 'What do lab reports show?'],
        ta: ['அறை வெளிச்சம் கண்களை ஏமாற்றுமா?', 'பிறந்த குழந்தை எப்போது அவசரம்?'],
        hi: ['क्या कमरे की रोशनी धोखा देती है?', 'नवजात शिशु कब आपातकाल है?'],
      },
    } as T;
  }
  if (path === '/api/assistant/history' && method === 'DELETE') {
    s.messages = [];
    saveState(s);
    return { message: 'Cleared.' } as T;
  }
  if (path === '/api/assistant/ask' && method === 'POST') {
    const lang = (body.language as Language) || 'en';
    const q = String(body.message || '');
    s.messages.push({ id: s.nextId++, role: 'user', language: lang, content: q, urgent_flag: false, sources: [], created_at: nowIso() });
    const ans = assistantAnswer(q, lang);
    const bot = { id: s.nextId++, role: 'assistant', language: lang, ...ans, grounded: true, created_at: nowIso() };
    s.messages.push(bot);
    saveState(s);
    return { reply: bot } as T;
  }

  // Global Info & Research (real computed evaluation_report.json!)
  if (path === '/api/info/overview') return INFO_STATIC as T;
  if (path === '/api/research/overview') {
    return {
      research_theme: 'Accessible, Explainable and Uncertainty-Aware Multimodal Jaundice Health Assessment',
      pillars: RESEARCH_PILLARS,
      evaluation: evaluationReport,
      datasets: [
        { code: 'DS_SYNTH', title: 'JAUVI Synthetic Adult Benchmark v1', source_org: 'JAUVI HEALTH (train_models.py)', year_or_date: '2026', population: '2,400 simulated profiles', region: 'Synthetic', license_or_access: 'Open reproducible code', payload: {}, limitations: 'Synthetic benchmark only — not clinical evidence.' },
        { code: 'DS_ILPD', title: 'UCI Indian Liver Patient Dataset', source_org: 'UCI ML Repository', year_or_date: '2012', population: '583 adult records', region: 'India', license_or_access: 'CC BY 4.0', payload: {}, limitations: 'Binary liver label; no camera modality.' },
      ],
    } as T;
  }

  return {} as T;
}
