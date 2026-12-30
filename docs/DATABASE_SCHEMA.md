# JAUVI HEALTH — Database Schema Documentation

Engine: SQLAlchemy 2.x ORM — defaults to **SQLite (WAL mode + foreign keys ON)** for zero-config local development and supports **PostgreSQL 16+** seamlessly via `DATABASE_URL`.

## Tables (15 Relational Entities)

1. **`roles`** — Normalized role definitions (`general_user`, `patient`, `caregiver`, `doctor`, `nurse`, `researcher`, `admin`) with `is_professional` flag and JSON permission lists.
2. **`users`** — User accounts, `scrypt` password hashes, UI mode (`simple`/`professional`), preferred language (`en`/`ta`/`hi`), notification/accessibility flags, DPDP consent timestamp, password-reset token hash/expiry.
3. **`user_sessions`** — Tracks active JWT `jti` identifiers for immediate logout/password-reset revocation.
4. **`patient_profiles`** — Separate Adult, Child, and Newborn fields (`patient_group`, `age_years`, `age_hours`, `gestational_age_weeks`, `birth_weight_grams`, `feeding_type`, `newborn_risk_factors`, `phototherapy_history`, voluntary fairness audit `skin_tone_group`).
5. **`caregiver_links`** — Unique `(patient_id, user_id)` sharing links for family/clinician access control.
6. **`medical_reports`** — Uploaded PDF/image metadata, SHA-256 hash for duplicate prevention, extraction engine, extraction status (`needs_verification`/`verified`/`failed`/`manual_entry`), text preview.
7. **`lab_values`** — Normalized markers (`test_name`, `value`, `unit`, `reference_range`, `confidence`, `verified_by_user`, `verification_note`, `measured_date`) linked to parent report and patient.
8. **`camera_observations`** — Multi-region (`sclera`/`face`/`skin`/`palm`) OpenCV IQA scores, status (`pass`/`warn`/`retake`), JSON metrics, issues, and recommendations.
9. **`assessments`** — Age-specific assessment outputs, model name/status (`experimental` vs `guideline_reference`), `support_tier`, `uncertainty_level`, JAUVI Reliability Scorecard (`reliability_score`, `reliability_status`, `reliability_breakdown`), `feature_contributions`, missing fields, and clinician acknowledgement.
10. **`monitoring_records`** — Chronological symptom, bilirubin, observation, and feeding records with severity and clinician review note.
11. **`appointments`** — Scheduled follow-up visits, provider/location, status (`scheduled`/`completed`/`cancelled`), reminder flag.
12. **`notifications`** — User-targeted reminders and urgent safety notices.
13. **`research_metadata`** — Versioned authoritative guidelines, scoped global statistics, and dataset registry entries.
14. **`audit_logs`** — Immutable event log capturing logins, failed logins, RBAC denials, uploads, assessments, exports, and admin role changes.
15. **`assistant_messages`** — Persisted multilingual chat history with `urgent_flag` and grounded `sources`.
