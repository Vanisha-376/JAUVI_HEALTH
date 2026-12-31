export type Language = 'en' | 'ta' | 'hi';
export type UiMode = 'simple' | 'professional';
export type PatientGroup = 'adult' | 'child' | 'newborn';

export type NavKey =
  | 'home'
  | 'patients'
  | 'camera'
  | 'reports'
  | 'assessment'
  | 'monitoring'
  | 'assistant'
  | 'info'
  | 'research'
  | 'admin'
  | 'settings';

export interface User {
  id: number;
  email: string;
  full_name: string;
  role: string;
  role_display_name: string;
  is_professional: boolean;
  is_demo: boolean;
  ui_mode: UiMode;
  preferred_language: Language;
  notifications_enabled: boolean;
  email_alerts: boolean;
  reminder_alerts: boolean;
  high_contrast: boolean;
  consent_accepted: boolean;
  consent_timestamp: string | null;
  data_processing_opt_in: boolean;
  last_login_at: string | null;
  created_at: string | null;
}

export interface PatientProfile {
  id: number;
  owner_id: number;
  display_name: string;
  patient_group: PatientGroup;
  relationship_to_user: string;
  sex: string;
  is_demo: boolean;
  age_years: number | null;
  medical_history: string;
  current_symptoms: string[];
  known_conditions: string[];
  medications: string;
  caregiver_name: string;
  caregiver_contact: string;
  previous_notes: string;
  birth_datetime: string | null;
  age_hours: number | null;
  gestational_age_weeks: number | null;
  birth_weight_grams: number | null;
  current_weight_grams: number | null;
  feeding_type: string;
  newborn_risk_factors: string[];
  previous_bilirubin_mg_dl: number | null;
  phototherapy_history: boolean;
  phototherapy_notes: string;
  skin_tone_group: string;
  completeness: number;
  created_at: string | null;
  updated_at: string | null;
}

export interface LabValue {
  id: number;
  report_id: number;
  patient_id: number;
  test_name: string;
  value: number | null;
  unit: string;
  reference_range: string;
  confidence: number;
  verified_by_user: boolean;
  verification_note: string;
  measured_date: string;
}

export interface MedicalReport {
  id: number;
  patient_id: number;
  original_filename: string;
  file_mime: string;
  file_size_bytes: number;
  report_date: string;
  extraction_engine: string;
  extraction_status: string;
  extraction_message: string;
  raw_text_preview: string;
  is_demo: boolean;
  created_at: string | null;
  lab_values: LabValue[];
}

export interface CameraAnalysisResult {
  observation_id: number;
  patient_id: number;
  patient_group: PatientGroup;
  newborn_warning: string | null;
  region: string;
  lighting_note: string;
  quality_status: 'pass' | 'warn' | 'retake';
  quality_score: number;
  roi_detection_method: string;
  roi_confidence: number;
  body_part_detected?: boolean;
  body_part_reason?: string;
  visual_observation_summary: string;
  issues: string[];
  recommendations: string[];
  metrics: Record<string, number>;
  annotated_preview_data_url: string;
  roi_preview_data_url: string;
  disclaimer: string;
}

export interface ReliabilityBreakdown {
  reliability_score: number;
  status: 'assessable' | 'limited' | 'inconclusive';
  is_medical_risk_score: boolean;
  label?: string;
  components: {
    image_quality_score: number | null;
    lighting_suitability: string;
    image_clarity: string;
    lab_availability_score: number;
    lab_availability_status: string;
    profile_completeness_score: number;
    missing_count: number;
    missing_fields: string[];
    model_validation_status: string;
  };
  insufficiency_reasons: string[];
}

export interface FeatureContribution {
  feature: string;
  label: string;
  value: number | null;
  contribution: number;
  direction: string;
  note: string;
}

export interface Assessment {
  id: number;
  patient_id: number;
  workflow_type: string;
  model_name: string;
  model_status: string;
  support_tier: string;
  risk_score: number | null;
  uncertainty_level: string;
  reliability_score: number;
  reliability_status: 'assessable' | 'limited' | 'inconclusive';
  reliability_breakdown: ReliabilityBreakdown;
  feature_contributions: FeatureContribution[];
  missing_fields: string[];
  inputs_snapshot: Record<string, unknown>;
  explanation_summary: string;
  next_steps: string[];
  disclaimer: string;
  clinician_acknowledged: boolean;
  acknowledged_note: string;
  is_demo: boolean;
  created_at: string | null;
}

export interface NotificationItem {
  id: number;
  title: string;
  message: string;
  level: string;
  category: string;
  is_read: boolean;
  link_route: string;
  created_at: string | null;
}
