"""Idempotent database seeding for roles, verified public-health references, and clearly labelled DEMO records."""
from __future__ import annotations

from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session

from .config import settings
from .models import (
    Appointment,
    Assessment,
    CameraObservation,
    LabValue,
    MedicalReport,
    MonitoringRecord,
    Notification,
    PatientProfile,
    ResearchMetadata,
    Role,
    User,
)
from .security import hash_password

ROLE_DEFS = [
    ("general_user", "General User", "Public awareness, education, and personal observation.", False, ["info:read", "assistant:use"]),
    ("patient", "Patient", "Manage own profile, reports, camera checks, and monitoring.", False, ["self:manage", "info:read", "assistant:use"]),
    ("caregiver", "Parent / Caregiver", "Manage family, child, and newborn profiles with safety guidance.", False, ["family:manage", "info:read", "assistant:use"]),
    ("doctor", "Doctor (Clinician)", "Professional mode access to review patient assessments and logs.", True, ["clinical:review", "research:read", "self:manage"]),
    ("nurse", "Nurse (Clinician)", "Professional mode access for monitoring, vitals, and triage support.", True, ["clinical:review", "self:manage"]),
    ("researcher", "Researcher", "Access de-identified fairness, explainability, and model evaluation analytics.", True, ["research:read", "dataset:read"]),
    ("admin", "Administrator", "System management, role assignments, and audit log oversight.", True, ["admin:all", "clinical:review", "research:read"]),
]

GLOBAL_RESEARCH_RECORDS = [
    # Verified Public-Health Guidelines
    {
        "category": "guideline",
        "code": "AAP_2022_HYPERBILI",
        "title": "Clinical Practice Guideline Revision: Management of Hyperbilirubinemia in the Newborn Infant ≥35 Weeks of Gestation",
        "source_org": "American Academy of Pediatrics (AAP)",
        "year_or_date": "August 2022",
        "population": "Newborn infants ≥35 weeks gestation",
        "region": "United States / widely referenced internationally",
        "license_or_access": "Published guideline (Pediatrics, 2022;150(3):e2022058859)",
        "payload": {
            "key_points": [
                "Use hour-specific bilirubin values (TSB or TcB) stratified by gestational age and neurotoxicity risk factors.",
                "Visual inspection alone is unreliable for assessing bilirubin levels in newborns.",
                "Follow-up timing depends on how close the bilirubin value is to the phototherapy threshold.",
            ],
            "url": "https://publications.aap.org/pediatrics/article/150/3/e2022058859/188726/Clinical-Practice-Guideline-Revision-Management-of",
        },
        "limitations": "JAUVI HEALTH implements an educational simplified band approximation ONLY. Clinicians must always consult official AAP 2022 nomogram charts.",
    },
    {
        "category": "guideline",
        "code": "WHO_NEWBORN_HEALTH",
        "title": "WHO Recommendations on Newborn Health & Postnatal Care",
        "source_org": "World Health Organization (WHO)",
        "year_or_date": "2022 (updated compilations)",
        "population": "Newborns and postnatal families globally",
        "region": "Global",
        "license_or_access": "WHO Open Access Publication",
        "payload": {
            "key_points": [
                "Assess newborns for danger signs including jaundice in the first 24 hours, poor feeding, lethargy, fever, and convulsions.",
                "Promote early and frequent breastfeeding and timely postnatal follow-up visits.",
                "Ensure prompt referral to equipped facilities when severe neonatal jaundice is suspected.",
            ],
            "url": "https://www.who.int/health-topics/newborn-health",
        },
        "limitations": "Broad global recommendations; adapt referral pathways to national and local health-ministry protocols.",
    },
    {
        "category": "guideline",
        "code": "CDC_HEPATITIS_ADULT",
        "title": "Viral Hepatitis Surveillance, Testing & Liver Health Guidance",
        "source_org": "Centers for Disease Control and Prevention (CDC)",
        "year_or_date": "2024",
        "population": "Adults and children (general public & clinicians)",
        "region": "United States / Global reference",
        "license_or_access": "Public Domain (U.S. CDC)",
        "payload": {
            "key_points": [
                "Yellowing of skin or eyes (jaundice) with dark urine, fatigue, or abdominal pain warrants clinical evaluation and liver-panel testing.",
                "Hepatitis A and B vaccination and safe food/water hygiene reduce preventable infectious causes.",
            ],
            "url": "https://www.cdc.gov/hepatitis/index.html",
        },
        "limitations": "Does not cover every non-infectious cause of adult jaundice (e.g., biliary obstruction, medications, hemolysis).",
    },
    {
        "category": "guideline",
        "code": "UNICEF_NEWBORN_CARE",
        "title": "Every Newborn: Safe Postnatal Observation & Care Awareness",
        "source_org": "UNICEF",
        "year_or_date": "2023",
        "population": "Newborns and caregivers worldwide, including low-resource settings",
        "region": "Global (emphasis on LMICs)",
        "license_or_access": "Public awareness resource",
        "payload": {
            "key_points": [
                "Early recognition of newborn danger signs by families and community health workers saves lives.",
                "Delayed access to bilirubin testing and phototherapy drives preventable newborn complications.",
            ],
            "url": "https://www.unicef.org/health/newborn-health",
        },
        "limitations": "High-level program guidance rather than individual diagnostic criteria.",
    },
    # Properly scoped global epidemiological facts (zero invented national statistics!)
    {
        "category": "global_stat",
        "code": "STAT_GLOBAL_NNJ_PREVALENCE",
        "title": "Physiological vs Severe Neonatal Hyperbilirubinemia Burden",
        "source_org": "Peer-reviewed literature & WHO / AAP summaries (e.g., Bhutani et al., 2013; Olusanya et al., 2015)",
        "year_or_date": "2013–2015 (landmark burden analyses)",
        "population": "Live-born neonates globally",
        "region": "Global (higher severe burden reported in LMICs)",
        "license_or_access": "Peer-reviewed citations",
        "payload": {
            "metric": "Commonly cited clinical range: a majority of term/late-preterm newborns develop some degree of visible jaundice in the first week; severe hyperbilirubinemia requiring urgent care disproportionately affects regions with limited screening and phototherapy access.",
            "definition": "Elevated serum total bilirubin relative to postnatal age in hours and gestational age.",
            "note": "Exact national percentages vary widely by surveillance definition, birth setting, skin pigmentation, and testing access. No single global figure is claimed here without country-specific registry data.",
        },
        "limitations": "Under-reporting is common in home births and facilities without routine TSB/TcB measurement.",
    },
    {
        "category": "global_stat",
        "code": "STAT_GLOBAL_HEPATITIS",
        "title": "Global Viral Hepatitis Context (Adult & Child Jaundice Cause)",
        "source_org": "World Health Organization — Global Hepatitis Report",
        "year_or_date": "2024",
        "population": "General population globally",
        "region": "Global",
        "license_or_access": "WHO Open Access",
        "payload": {
            "metric": "WHO highlights viral hepatitis B and C as major global contributors to chronic liver disease, where jaundice can appear as a clinical sign during acute or advanced illness.",
            "definition": "Laboratory-confirmed hepatitis B/C infection; jaundice is only one possible symptom among many.",
            "note": "Specific country prevalence should always be checked directly against the latest WHO country profile and national Ministry of Health bulletins (e.g., MoHFW India).",
        },
        "limitations": "Jaundice occurs in only a subset of hepatitis infections and has many non-viral causes.",
    },
    {
        "category": "global_stat",
        "code": "STAT_INDIA_CONTEXT",
        "title": "India National Context — Maternal, Newborn & Hepatitis Programmes",
        "source_org": "Ministry of Health & Family Welfare (MoHFW), India — NVHCP & FBNC",
        "year_or_date": "2023–2024 program frameworks",
        "population": "Adults, children, and newborns across India",
        "region": "India",
        "license_or_access": "Government public health guidance",
        "payload": {
            "metric": "Facility-Based Newborn Care (FBNC) and the National Viral Hepatitis Control Programme (NVHCP) emphasize early screening, vaccination, safe drinking water, and prompt referral to district hospitals/SNCUs.",
            "definition": "Programmatic healthcare-access context rather than a single prevalence percentage.",
            "note": "Regional incidence varies across states and urban/rural facilities; verify state-level figures via official MoHFW/NFHS releases.",
        },
        "limitations": "Included to frame local referral relevance; does not assert fabricated state-level statistics.",
    },
    # Datasets Metadata
    {
        "category": "dataset",
        "code": "DS_SYNTHETIC_BENCHMARK_V1",
        "title": "JAUVI Synthetic Adult Clinical Benchmark v1",
        "source_org": "JAUVI HEALTH Internal Engineering Pipeline (backend/ml/train_models.py)",
        "year_or_date": "2026",
        "population": "2,400 simulated adult profiles (non-identifiable, non-clinical)",
        "region": "Synthetic / Global design",
        "license_or_access": "Open reproducible code (seed=42)",
        "payload": {
            "features": ["total_bilirubin", "direct_bilirubin", "alt", "ast", "alp", "symptom_count", "dark_urine", "fatigue", "scleral_b_star_index", "age_years", "prior_liver_history"],
            "audit_attributes": ["skin_tone_group", "lighting_condition"],
            "split": "70% Train (1,680) / 15% Val (360) / 15% Test (360) — patient-level stratified",
            "status": "Active experimental benchmark",
        },
        "limitations": "SYNTHETIC BENCHMARK ONLY. Never present metrics from this dataset as clinical validation.",
    },
    {
        "category": "dataset",
        "code": "DS_UCI_ILPD_REF",
        "title": "Indian Liver Patient Dataset (ILPD) — Reference Candidate",
        "source_org": "UCI Machine Learning Repository",
        "year_or_date": "2012",
        "population": "583 adult records from Andhra Pradesh, India",
        "region": "India (single region)",
        "license_or_access": "CC BY 4.0 (external; not bundled here)",
        "payload": {
            "features": ["age", "gender", "total_bilirubin", "direct_bilirubin", "alkaline_phosphotase", "alamine_aminotransferase", "aspartate_aminotransferase", "total_proteins", "albumin", "A/G ratio"],
            "status": "Documented for future external benchmarking",
        },
        "limitations": "Small single-region cohort with broad liver-disease binary label rather than severity-graded jaundice; no image modality.",
    },
    {
        "category": "dataset",
        "code": "DS_PROSPECTIVE_PROTOCOL",
        "title": "Proposed Multi-Site Paired Camera + Serum Bilirubin Cohort",
        "source_org": "JAUVI HEALTH Research Roadmap (requires ethics/IRB approval)",
        "year_or_date": "Planned",
        "population": "Adults, children & neonates across diverse Fitzpatrick skin-tone groups",
        "region": "Multi-center proposal",
        "license_or_access": "Requires informed consent + IRB approval",
        "payload": {
            "status": "Planned future validation study",
            "modalities": ["Color-calibrated sclera/skin capture", "Device EXIF metadata", "Simultaneous serum TSB/TcB"],
        },
        "limitations": "Not yet collected. Required before any claim of clinical validation or regulatory readiness.",
    },
]


def seed_database(db: Session) -> None:
    # 1. Roles (always ensured)
    roles_by_name: dict[str, Role] = {}
    for name, display_name, desc, is_prof, perms in ROLE_DEFS:
        role = db.query(Role).filter(Role.name == name).first()
        if not role:
            role = Role(
                name=name,
                display_name=display_name,
                description=desc,
                is_professional=is_prof,
                permissions=perms,
            )
            db.add(role)
            db.flush()
        roles_by_name[name] = role
    db.commit()

    # 2. Global research / guideline / dataset metadata (always idempotent)
    for item in GLOBAL_RESEARCH_RECORDS:
        existing = db.query(ResearchMetadata).filter(ResearchMetadata.code == item["code"]).first()
        if not existing:
            db.add(ResearchMetadata(**item))
    db.commit()

    if not settings.SEED_DEMO_DATA:
        return

    # 3. Clearly labelled DEMO accounts for evaluation & demonstration
    demo_users = [
        ("patient.demo@jauvi.health", "Demo Patient (Ananya R.)", "Demo@Jauvi2026!", "patient", "simple", "en"),
        ("caregiver.demo@jauvi.health", "Demo Parent (Karthik S.)", "Demo@Jauvi2026!", "caregiver", "simple", "ta"),
        ("doctor.demo@jauvi.health", "Demo Doctor (Dr. Meera N.)", "Demo@Jauvi2026!", "doctor", "professional", "en"),
        ("researcher.demo@jauvi.health", "Demo Researcher (Arjun V.)", "Demo@Jauvi2026!", "researcher", "professional", "en"),
        ("admin.demo@jauvi.health", "Demo Administrator", "Admin@Jauvi2026!", "admin", "professional", "en"),
    ]
    created_users: dict[str, User] = {}
    for email, name, pw, role_name, mode, lang in demo_users:
        u = db.query(User).filter(User.email == email).first()
        if not u:
            u = User(
                email=email,
                full_name=name,
                password_hash=hash_password(pw),
                role_id=roles_by_name[role_name].id,
                is_demo=True,
                ui_mode=mode,
                preferred_language=lang,
                consent_accepted=True,
                consent_timestamp=datetime.now(timezone.utc),
                data_processing_opt_in=True,
            )
            db.add(u)
            db.flush()
        created_users[role_name] = u
    db.commit()

    # 4. Clearly labelled DEMO patient profiles & workflow records (only once)
    patient_user = created_users["patient"]
    caregiver_user = created_users["caregiver"]

    if db.query(PatientProfile).filter(PatientProfile.is_demo.is_(True)).count() == 0:
        now = datetime.now(timezone.utc)

        adult = PatientProfile(
            owner_id=patient_user.id,
            display_name="Ananya R. (DEMO Adult)",
            patient_group="adult",
            relationship_to_user="self",
            sex="female",
            age_years=34,
            medical_history="Demo record for presentation. History of mild fatigue and recent dietary discomfort.",
            current_symptoms=["Fatigue", "Dark urine", "Mild yellowing of eyes"],
            known_conditions=["None confirmed"],
            medications="Multivitamin (voluntarily noted)",
            skin_tone_group="fitzpatrick_III_IV",
            is_demo=True,
        )
        newborn = PatientProfile(
            owner_id=caregiver_user.id,
            display_name="Baby Aarav (DEMO Newborn)",
            patient_group="newborn",
            relationship_to_user="child",
            sex="male",
            birth_datetime=now - timedelta(hours=56),
            age_hours=56.0,
            gestational_age_weeks=37.5,
            birth_weight_grams=2920,
            current_weight_grams=2810,
            feeding_type="breastfeeding",
            newborn_risk_factors=["Late preterm (37–38 weeks)"],
            previous_bilirubin_mg_dl=10.4,
            phototherapy_history=False,
            caregiver_name="Karthik S. (Demo)",
            skin_tone_group="fitzpatrick_III_IV",
            is_demo=True,
        )
        child = PatientProfile(
            owner_id=caregiver_user.id,
            display_name="Diya K. (DEMO Child)",
            patient_group="child",
            relationship_to_user="child",
            sex="female",
            age_years=7,
            medical_history="Demo pediatric profile for school-age monitoring.",
            current_symptoms=["Mild fatigue"],
            caregiver_name="Karthik S. (Demo)",
            skin_tone_group="fitzpatrick_III_IV",
            is_demo=True,
        )
        db.add_all([adult, newborn, child])
        db.flush()

        # Demo medical report + lab values for Adult
        rpt_adult = MedicalReport(
            patient_id=adult.id,
            uploaded_by_id=patient_user.id,
            original_filename="DEMO_Adult_LFT_Sample.pdf",
            stored_filename="demo_placeholder_adult",
            file_mime="application/pdf",
            file_size_bytes=0,
            sha256_hash="demo_hash_adult_lft_001",
            report_date=(now - timedelta(days=2)).strftime("%Y-%m-%d"),
            extraction_engine="demo_seed",
            extraction_status="verified",
            extraction_message="Clearly labelled DEMO laboratory sample (synthetic values for UI demonstration only).",
            raw_text_preview="DEMO SAMPLE — Total Bilirubin: 2.8 mg/dL, Direct Bilirubin: 1.1 mg/dL, ALT: 78 U/L, AST: 64 U/L, ALP: 138 U/L",
            is_demo=True,
        )
        db.add(rpt_adult)
        db.flush()
        for tname, val, unit, ref, conf in [
            ("Total Bilirubin", 2.8, "mg/dL", "0.1–1.2 mg/dL", 0.94),
            ("Direct Bilirubin", 1.1, "mg/dL", "0.0–0.3 mg/dL", 0.92),
            ("ALT (SGPT)", 78.0, "U/L", "7–56 U/L", 0.91),
            ("AST (SGOT)", 64.0, "U/L", "10–40 U/L", 0.91),
            ("ALP", 138.0, "U/L", "44–147 U/L", 0.89),
        ]:
            db.add(LabValue(
                report_id=rpt_adult.id,
                patient_id=adult.id,
                test_name=tname,
                value=val,
                unit=unit,
                reference_range=ref,
                confidence=conf,
                verified_by_user=True,
                measured_date=(now - timedelta(days=2)).strftime("%Y-%m-%d"),
            ))

        # Demo newborn bilirubin sample
        rpt_nb = MedicalReport(
            patient_id=newborn.id,
            uploaded_by_id=caregiver_user.id,
            original_filename="DEMO_Newborn_TSB_56h.pdf",
            stored_filename="demo_placeholder_newborn",
            file_mime="application/pdf",
            file_size_bytes=0,
            sha256_hash="demo_hash_newborn_tsb_001",
            report_date=now.strftime("%Y-%m-%d"),
            extraction_engine="demo_seed",
            extraction_status="verified",
            extraction_message="Clearly labelled DEMO neonatal bilirubin record (synthetic values only).",
            raw_text_preview="DEMO SAMPLE — Age: 56 hours, GA: 37.5 weeks, Total Serum Bilirubin: 11.8 mg/dL",
            is_demo=True,
        )
        db.add(rpt_nb)
        db.flush()
        db.add(LabValue(
            report_id=rpt_nb.id,
            patient_id=newborn.id,
            test_name="Total Bilirubin",
            value=11.8,
            unit="mg/dL",
            reference_range="Use hour-specific AAP 2022 nomogram",
            confidence=0.95,
            verified_by_user=True,
            measured_date=now.strftime("%Y-%m-%d"),
        ))

        # Demo camera observation metadata
        db.add(CameraObservation(
            patient_id=adult.id,
            captured_by_id=patient_user.id,
            region="sclera",
            device_label="DEMO Neutral Lighting Sample",
            lighting_note="Natural daylight",
            quality_status="pass",
            quality_score=84.0,
            metrics={
                "resolution_width": 1280,
                "resolution_height": 720,
                "blur_laplacian_var": 148.5,
                "brightness_mean": 142.0,
                "warm_ambient_cast_index": 0.04,
                "cielab_b_star_white_balanced": 13.4,
            },
            issues=[],
            recommendations=["Demo observation for interface preview only."],
            is_demo=True,
        ))

        # Demo monitoring timeline & appointments
        for days_ago, title, sev, rtype, val, unit, details in [
            (7, "Baseline bilirubin check (DEMO)", "info", "bilirubin", 1.1, "mg/dL", "Routine baseline synthetic entry."),
            (4, "Noticed mild fatigue (DEMO)", "mild", "symptom", None, "", "Reported mild afternoon tiredness."),
            (2, "Uploaded Liver Function Test (DEMO)", "moderate", "bilirubin", 2.8, "mg/dL", "Total bilirubin logged for physician review."),
            (1, "Darker urine observed (DEMO)", "moderate", "symptom", None, "", "Logged hydration and observation note."),
        ]:
            db.add(MonitoringRecord(
                patient_id=adult.id,
                recorded_by_id=patient_user.id,
                record_type=rtype,
                title=title,
                severity=sev,
                numeric_value=val,
                unit=unit,
                details=details,
                recorded_at=now - timedelta(days=days_ago),
            ))

        db.add(MonitoringRecord(
            patient_id=newborn.id,
            recorded_by_id=caregiver_user.id,
            record_type="bilirubin",
            title="Newborn TSB check at 36h (DEMO)",
            severity="info",
            numeric_value=10.4,
            unit="mg/dL",
            details="Synthetic demonstration reading.",
            recorded_at=now - timedelta(hours=20),
        ))
        db.add(MonitoringRecord(
            patient_id=newborn.id,
            recorded_by_id=caregiver_user.id,
            record_type="bilirubin",
            title="Newborn TSB check at 56h (DEMO)",
            severity="moderate",
            numeric_value=11.8,
            unit="mg/dL",
            details="Synthetic demonstration reading — follow-up scheduled.",
            recorded_at=now - timedelta(hours=2),
        ))

        db.add(Appointment(
            patient_id=adult.id,
            created_by_id=patient_user.id,
            title="Liver Function Follow-up Consultation (DEMO)",
            provider_name="Dr. Meera N. (Demo Clinic)",
            location="Community Health Center",
            scheduled_for=now + timedelta(days=3),
            status="scheduled",
            notes="Bring original printed laboratory report and medication list.",
        ))
        db.add(Appointment(
            patient_id=newborn.id,
            created_by_id=caregiver_user.id,
            title="Pediatric Newborn Bilirubin Check (DEMO)",
            provider_name="Pediatric OPD (Demo)",
            location="District Hospital Neonatal Unit",
            scheduled_for=now + timedelta(hours=18),
            status="scheduled",
            notes="Confirm repeat TSB/TcB measurement per pediatrician schedule.",
        ))

        # Initial helpful notifications
        db.add(Notification(
            user_id=patient_user.id,
            title="Welcome to JAUVI HEALTH (Demo Account)",
            message="This account uses clearly labelled synthetic demonstration records. Always rely on licensed clinicians for real health decisions.",
            level="info",
            category="general",
            link_route="home",
        ))
        db.add(Notification(
            user_id=patient_user.id,
            title="Upcoming Appointment Reminder",
            message="Liver Function Follow-up Consultation (DEMO) is scheduled in 3 days.",
            level="warning",
            category="reminder",
            link_route="monitoring",
        ))
        db.add(Notification(
            user_id=caregiver_user.id,
            title="Newborn Safety Reminder",
            message="Never rely on a camera image alone to evaluate newborn jaundice. Confirm follow-up bilirubin measurement with your pediatrician.",
            level="urgent",
            category="reminder",
            link_route="assessment",
        ))

        # Initial demo assessment snapshot
        db.add(Assessment(
            patient_id=adult.id,
            created_by_id=patient_user.id,
            workflow_type="adult",
            model_name="Gradient Boosting (Demo Seed)",
            model_status="experimental",
            support_tier="moderate_followup",
            risk_score=0.58,
            uncertainty_level="low",
            reliability_score=86.0,
            reliability_status="assessable",
            reliability_breakdown={
                "reliability_score": 86.0,
                "status": "assessable",
                "is_medical_risk_score": False,
                "components": {
                    "image_quality_score": 84.0,
                    "lighting_suitability": "Suitable",
                    "image_clarity": "Clear",
                    "lab_availability_score": 100.0,
                    "lab_availability_status": "5 verified lab marker(s)",
                    "profile_completeness_score": 85.0,
                    "missing_count": 0,
                    "missing_fields": [],
                    "model_validation_status": "Experimental ML Benchmark (Synthetic data — NOT clinically validated)",
                },
                "insufficiency_reasons": ["Run a fresh assessment anytime to regenerate live SHAP-compatible feature attributions."],
            },
            feature_contributions=[
                {"feature": "total_bilirubin", "label": "Total Bilirubin (mg/dL)", "value": 2.8, "contribution": 0.21, "direction": "increases_concern", "note": "Above adult typical 0.1–1.2 mg/dL reference."},
                {"feature": "alt", "label": "ALT / SGPT (U/L)", "value": 78.0, "contribution": 0.11, "direction": "increases_concern", "note": "Mildly elevated vs typical adult range."},
                {"feature": "dark_urine", "label": "Dark Urine Reported", "value": 1.0, "contribution": 0.08, "direction": "increases_concern", "note": "Reported symptom contributes to follow-up priority."},
            ],
            missing_fields=[],
            explanation_summary="DEMO assessment record. Click 'Run Assessment' in AI Assessment to compute live outputs from the trained model pipeline.",
            next_steps=[
                "Arrange a routine medical consultation to review your verified lab values.",
                "Monitor for worsening yellowing, fever, abdominal pain, or unusual fatigue.",
            ],
            disclaimer="DEMO record — NOT a medical diagnosis or prescription.",
            is_demo=True,
        ))
        db.commit()
