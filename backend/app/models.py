"""Normalized SQLAlchemy ORM schema for JAUVI HEALTH (15 relational tables)."""
from __future__ import annotations

from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship

from .database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Role(Base):
    __tablename__ = "roles"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(40), unique=True, nullable=False, index=True)
    display_name = Column(String(80), nullable=False)
    description = Column(Text, default="")
    is_professional = Column(Boolean, default=False)
    permissions = Column(JSON, default=list)

    users = relationship("User", back_populates="role")


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, nullable=False, index=True)
    full_name = Column(String(120), nullable=False)
    password_hash = Column(String(255), nullable=False)
    role_id = Column(Integer, ForeignKey("roles.id"), nullable=False)
    is_active = Column(Boolean, default=True)
    is_demo = Column(Boolean, default=False)

    # Personalized experience & accessibility preferences
    ui_mode = Column(String(20), default="simple")  # "simple" | "professional"
    preferred_language = Column(String(10), default="en")  # "en" | "ta" | "hi"
    notifications_enabled = Column(Boolean, default=True)
    email_alerts = Column(Boolean, default=True)
    reminder_alerts = Column(Boolean, default=True)
    high_contrast = Column(Boolean, default=False)
    consent_accepted = Column(Boolean, default=False)
    consent_timestamp = Column(DateTime(timezone=True), nullable=True)
    data_processing_opt_in = Column(Boolean, default=False)

    reset_token_hash = Column(String(255), nullable=True)
    reset_token_expires = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)
    last_login_at = Column(DateTime(timezone=True), nullable=True)

    role = relationship("Role", back_populates="users")
    sessions = relationship("UserSession", back_populates="user", cascade="all, delete-orphan")
    patients = relationship("PatientProfile", back_populates="owner", cascade="all, delete-orphan")
    notifications = relationship("Notification", back_populates="user", cascade="all, delete-orphan")


class UserSession(Base):
    __tablename__ = "user_sessions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    token_jti = Column(String(64), unique=True, nullable=False, index=True)
    user_agent = Column(String(255), default="")
    is_revoked = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), default=utcnow)
    expires_at = Column(DateTime(timezone=True), nullable=False)

    user = relationship("User", back_populates="sessions")


class EmailLoginCode(Base):
    __tablename__ = "email_login_codes"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    code_hash = Column(String(64), nullable=False)
    attempts = Column(Integer, default=0, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    expires_at = Column(DateTime(timezone=True), nullable=False)
    consumed_at = Column(DateTime(timezone=True), nullable=True)


class PatientProfile(Base):
    __tablename__ = "patient_profiles"

    id = Column(Integer, primary_key=True, index=True)
    owner_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    display_name = Column(String(120), nullable=False)
    patient_group = Column(String(20), nullable=False, index=True)  # "adult" | "child" | "newborn"
    relationship_to_user = Column(String(40), default="self")
    sex = Column(String(20), default="prefer_not_to_say")
    is_demo = Column(Boolean, default=False)

    # Adult / Child fields
    age_years = Column(Float, nullable=True)
    medical_history = Column(Text, default="")
    current_symptoms = Column(JSON, default=list)
    known_conditions = Column(JSON, default=list)
    medications = Column(Text, default="")
    caregiver_name = Column(String(120), default="")
    caregiver_contact = Column(String(80), default="")
    previous_notes = Column(Text, default="")

    # Newborn-specific fields (never merged blindly with adult forms)
    birth_datetime = Column(DateTime(timezone=True), nullable=True)
    age_hours = Column(Float, nullable=True)
    gestational_age_weeks = Column(Float, nullable=True)
    birth_weight_grams = Column(Float, nullable=True)
    current_weight_grams = Column(Float, nullable=True)
    feeding_type = Column(String(40), default="")  # breastfeeding | formula | mixed | poor_feeding
    newborn_risk_factors = Column(JSON, default=list)
    previous_bilirubin_mg_dl = Column(Float, nullable=True)
    phototherapy_history = Column(Boolean, default=False)
    phototherapy_notes = Column(Text, default="")

    # Optional voluntary research fairness attribute (never inferred automatically)
    skin_tone_group = Column(String(30), default="not_specified")  # fitzpatrick_I_II | III_IV | V_VI | not_specified

    created_at = Column(DateTime(timezone=True), default=utcnow)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    owner = relationship("User", back_populates="patients")
    reports = relationship("MedicalReport", back_populates="patient", cascade="all, delete-orphan")
    camera_observations = relationship("CameraObservation", back_populates="patient", cascade="all, delete-orphan")
    assessments = relationship("Assessment", back_populates="patient", cascade="all, delete-orphan")
    monitoring_records = relationship("MonitoringRecord", back_populates="patient", cascade="all, delete-orphan")
    appointments = relationship("Appointment", back_populates="patient", cascade="all, delete-orphan")


class CaregiverLink(Base):
    __tablename__ = "caregiver_links"
    __table_args__ = (UniqueConstraint("patient_id", "user_id", name="uq_patient_caregiver"),)

    id = Column(Integer, primary_key=True)
    patient_id = Column(Integer, ForeignKey("patient_profiles.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    access_level = Column(String(20), default="view")  # view | caregiver | clinician
    created_at = Column(DateTime(timezone=True), default=utcnow)


class MedicalReport(Base):
    __tablename__ = "medical_reports"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patient_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    uploaded_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    original_filename = Column(String(255), nullable=False)
    stored_filename = Column(String(255), nullable=False)
    file_mime = Column(String(100), nullable=False)
    file_size_bytes = Column(Integer, nullable=False)
    sha256_hash = Column(String(64), nullable=False, index=True)
    report_date = Column(String(30), default="")
    extraction_engine = Column(String(60), default="")
    extraction_status = Column(String(30), default="needs_verification")  # needs_verification | verified | failed | manual_entry
    extraction_message = Column(Text, default="")
    raw_text_preview = Column(Text, default="")
    is_demo = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), default=utcnow)

    patient = relationship("PatientProfile", back_populates="reports")
    lab_values = relationship("LabValue", back_populates="report", cascade="all, delete-orphan")


class LabValue(Base):
    __tablename__ = "lab_values"

    id = Column(Integer, primary_key=True, index=True)
    report_id = Column(Integer, ForeignKey("medical_reports.id", ondelete="CASCADE"), nullable=False, index=True)
    patient_id = Column(Integer, ForeignKey("patient_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    test_name = Column(String(80), nullable=False, index=True)
    value = Column(Float, nullable=True)
    unit = Column(String(30), default="mg/dL")
    reference_range = Column(String(60), default="")
    confidence = Column(Float, default=0.0)  # 0.0 - 1.0 extraction confidence
    verified_by_user = Column(Boolean, default=False)
    verification_note = Column(Text, default="")
    measured_date = Column(String(30), default="")
    created_at = Column(DateTime(timezone=True), default=utcnow)

    report = relationship("MedicalReport", back_populates="lab_values")


class CameraObservation(Base):
    __tablename__ = "camera_observations"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patient_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    captured_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    region = Column(String(30), nullable=False)  # sclera | face | skin | palm
    device_label = Column(String(120), default="browser_camera")
    lighting_note = Column(String(60), default="unknown")
    quality_status = Column(String(20), nullable=False)  # pass | warn | retake
    quality_score = Column(Float, nullable=False)  # 0 - 100 image quality ONLY
    metrics = Column(JSON, default=dict)  # blur, brightness, exposure, glare, resolution, white_balance, color_indices
    issues = Column(JSON, default=list)
    recommendations = Column(JSON, default=list)
    stored_filename = Column(String(255), nullable=True)
    is_demo = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), default=utcnow)

    patient = relationship("PatientProfile", back_populates="camera_observations")


class Assessment(Base):
    __tablename__ = "assessments"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patient_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    created_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    workflow_type = Column(String(20), nullable=False)  # adult | child | newborn
    model_name = Column(String(100), nullable=False)
    model_status = Column(String(40), default="experimental")  # experimental | guideline_reference
    support_tier = Column(String(30), nullable=False)  # low_concern | moderate_followup | high_priority | urgent_clinical | inconclusive
    risk_score = Column(Float, nullable=True)  # experimental score ONLY, never probability of confirmed disease
    uncertainty_level = Column(String(20), default="moderate")  # low | moderate | high
    reliability_score = Column(Float, nullable=False)  # JAUVI Reliability Scorecard 0-100 (NOT disease risk)
    reliability_status = Column(String(30), nullable=False)  # assessable | limited | inconclusive
    reliability_breakdown = Column(JSON, default=dict)
    feature_contributions = Column(JSON, default=list)  # SHAP/exact Shapley values or guideline factor breakdown
    missing_fields = Column(JSON, default=list)
    inputs_snapshot = Column(JSON, default=dict)
    explanation_summary = Column(Text, default="")
    next_steps = Column(JSON, default=list)
    disclaimer = Column(Text, default="")
    clinician_acknowledged = Column(Boolean, default=False)
    acknowledged_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    acknowledged_note = Column(Text, default="")
    is_demo = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), default=utcnow)

    patient = relationship("PatientProfile", back_populates="assessments")


class MonitoringRecord(Base):
    __tablename__ = "monitoring_records"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patient_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    recorded_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    record_type = Column(String(30), default="symptom")  # symptom | observation | bilirubin | feeding | note
    title = Column(String(120), nullable=False)
    severity = Column(String(20), default="info")  # info | mild | moderate | urgent
    numeric_value = Column(Float, nullable=True)
    unit = Column(String(30), default="")
    details = Column(Text, default="")
    acknowledged_by_clinician = Column(Boolean, default=False)
    clinician_note = Column(Text, default="")
    recorded_at = Column(DateTime(timezone=True), default=utcnow)

    patient = relationship("PatientProfile", back_populates="monitoring_records")


class Appointment(Base):
    __tablename__ = "appointments"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patient_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    created_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    title = Column(String(140), nullable=False)
    provider_name = Column(String(120), default="")
    location = Column(String(140), default="")
    scheduled_for = Column(DateTime(timezone=True), nullable=False)
    status = Column(String(20), default="scheduled")  # scheduled | completed | cancelled
    reminder_enabled = Column(Boolean, default=True)
    notes = Column(Text, default="")
    created_at = Column(DateTime(timezone=True), default=utcnow)

    patient = relationship("PatientProfile", back_populates="appointments")


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(140), nullable=False)
    message = Column(Text, nullable=False)
    level = Column(String(20), default="info")  # info | warning | urgent | success
    category = Column(String(40), default="general")  # general | report | assessment | reminder | security
    is_read = Column(Boolean, default=False)
    link_route = Column(String(80), default="")
    created_at = Column(DateTime(timezone=True), default=utcnow)

    user = relationship("User", back_populates="notifications")


class ResearchMetadata(Base):
    __tablename__ = "research_metadata"

    id = Column(Integer, primary_key=True, index=True)
    category = Column(String(40), nullable=False, index=True)  # dataset | guideline | global_stat | experiment
    code = Column(String(80), unique=True, nullable=False)
    title = Column(String(200), nullable=False)
    source_org = Column(String(160), default="")
    year_or_date = Column(String(40), default="")
    population = Column(String(160), default="")
    region = Column(String(100), default="Global")
    license_or_access = Column(String(120), default="")
    payload = Column(JSON, default=dict)
    limitations = Column(Text, default="")
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    actor_email = Column(String(255), default="anonymous")
    action = Column(String(80), nullable=False, index=True)
    resource = Column(String(120), default="")
    status = Column(String(20), default="success")  # success | denied | failure
    details = Column(JSON, default=dict)
    ip_address = Column(String(64), default="")
    created_at = Column(DateTime(timezone=True), default=utcnow, index=True)


class AssistantMessage(Base):
    __tablename__ = "assistant_messages"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    language = Column(String(10), default="en")
    role = Column(String(20), nullable=False)  # user | assistant
    content = Column(Text, nullable=False)
    urgent_flag = Column(Boolean, default=False)
    sources = Column(JSON, default=list)
    created_at = Column(DateTime(timezone=True), default=utcnow)
