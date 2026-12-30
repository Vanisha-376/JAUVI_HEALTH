"""Pydantic v2 schemas for JAUVI HEALTH APIs."""
from __future__ import annotations

from datetime import datetime
from typing import Any, Literal, Optional
from pydantic import BaseModel, Field, field_validator


def _validate_email(v: str) -> str:
    cleaned = v.strip().lower()
    if "@" not in cleaned or "." not in cleaned.split("@")[-1] or len(cleaned) < 5:
        raise ValueError("Please enter a valid email address.")
    return cleaned


class RegisterRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    email: str
    password: str = Field(min_length=8, max_length=128)
    role: str = "patient"
    preferred_language: str = "en"
    consent_accepted: bool = False

    _check_email = field_validator("email")(_validate_email)


class LoginRequest(BaseModel):
    email: str
    password: str = Field(min_length=1, max_length=128)
    login_type: Literal["admin", "password"] = "password"

    _check_email = field_validator("email")(_validate_email)


class LoginCodeRequest(BaseModel):
    email: str

    _check_email = field_validator("email")(_validate_email)


class LoginCodeVerifyRequest(BaseModel):
    email: str
    code: str = Field(min_length=6, max_length=6, pattern=r"^\d{6}$")

    _check_email = field_validator("email")(_validate_email)


class PasswordResetRequest(BaseModel):
    email: str
    _check_email = field_validator("email")(_validate_email)


class PasswordResetConfirmRequest(BaseModel):
    email: str
    reset_token: str = Field(min_length=6)
    new_password: str = Field(min_length=8, max_length=128)
    _check_email = field_validator("email")(_validate_email)


class ProfileUpdateRequest(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    ui_mode: Optional[str] = None
    preferred_language: Optional[str] = None
    notifications_enabled: Optional[bool] = None
    email_alerts: Optional[bool] = None
    reminder_alerts: Optional[bool] = None
    high_contrast: Optional[bool] = None
    data_processing_opt_in: Optional[bool] = None
    consent_accepted: Optional[bool] = None


class PatientCreateRequest(BaseModel):
    display_name: str = Field(min_length=1, max_length=120)
    patient_group: str  # adult | child | newborn
    relationship_to_user: str = "self"
    sex: str = "prefer_not_to_say"

    age_years: Optional[float] = Field(default=None, ge=0, le=120)
    medical_history: str = ""
    current_symptoms: list[str] = Field(default_factory=list)
    known_conditions: list[str] = Field(default_factory=list)
    medications: str = ""
    caregiver_name: str = ""
    caregiver_contact: str = ""
    previous_notes: str = ""

    birth_datetime: Optional[datetime] = None
    age_hours: Optional[float] = Field(default=None, ge=0, le=2000)
    gestational_age_weeks: Optional[float] = Field(default=None, ge=22, le=44)
    birth_weight_grams: Optional[float] = Field(default=None, ge=300, le=7000)
    current_weight_grams: Optional[float] = Field(default=None, ge=300, le=15000)
    feeding_type: str = ""
    newborn_risk_factors: list[str] = Field(default_factory=list)
    previous_bilirubin_mg_dl: Optional[float] = Field(default=None, ge=0, le=60)
    phototherapy_history: bool = False
    phototherapy_notes: str = ""
    skin_tone_group: str = "not_specified"


class PatientUpdateRequest(PatientCreateRequest):
    display_name: Optional[str] = Field(default=None, min_length=1, max_length=120)
    patient_group: Optional[str] = None


class LabValueUpdateRequest(BaseModel):
    test_name: Optional[str] = None
    value: Optional[float] = None
    unit: Optional[str] = None
    measured_date: Optional[str] = None
    verified_by_user: bool = True
    verification_note: str = ""


class ManualLabEntryRequest(BaseModel):
    patient_id: int
    report_date: str = ""
    entries: list[dict[str, Any]] = Field(min_length=1)


class AssessmentRunRequest(BaseModel):
    patient_id: int
    symptoms: Optional[list[str]] = None
    # Optional overrides when user enters new values directly in assessment wizard
    total_bilirubin: Optional[float] = Field(default=None, ge=0, le=80)
    direct_bilirubin: Optional[float] = Field(default=None, ge=0, le=60)
    alt: Optional[float] = Field(default=None, ge=0, le=10000)
    ast: Optional[float] = Field(default=None, ge=0, le=10000)
    alp: Optional[float] = Field(default=None, ge=0, le=5000)
    age_hours: Optional[float] = Field(default=None, ge=0, le=2000)
    gestational_age_weeks: Optional[float] = Field(default=None, ge=22, le=44)
    newborn_risk_factors: Optional[list[str]] = None
    feeding_type: Optional[str] = None
    camera_observation_id: Optional[int] = None


class AssessmentAcknowledgeRequest(BaseModel):
    note: str = ""


class MonitoringRecordRequest(BaseModel):
    patient_id: int
    record_type: str = "symptom"
    title: str = Field(min_length=1, max_length=120)
    severity: str = "info"
    numeric_value: Optional[float] = None
    unit: str = ""
    details: str = ""


class MonitoringAcknowledgeRequest(BaseModel):
    clinician_note: str = ""


class AppointmentCreateRequest(BaseModel):
    patient_id: int
    title: str = Field(min_length=2, max_length=140)
    provider_name: str = ""
    location: str = ""
    scheduled_for: datetime
    reminder_enabled: bool = True
    notes: str = ""


class AppointmentStatusRequest(BaseModel):
    status: str  # scheduled | completed | cancelled


class AssistantQueryRequest(BaseModel):
    message: str = Field(min_length=1, max_length=1200)
    language: str = "en"


class AdminRoleUpdateRequest(BaseModel):
    role: str
    is_active: Optional[bool] = None
