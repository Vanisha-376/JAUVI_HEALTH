"""Age-specific AI assessment pipeline + Shapley-compatible explanations + Neonatal guideline reference.

STRICT MEDICAL BOUNDARY:
- Adult workflow uses an EXPERIMENTAL ML pipeline trained on a documented synthetic benchmark.
  Outputs are NEVER medical diagnoses or prescriptions.
- Newborn workflow uses a separate deterministic guideline-reference helper aligned with
  publicly published AAP 2022 hyperbilirubinemia risk-factor logic (age in hours + gestational
  age + bilirubin measurement). Adult ML logic is NEVER applied to newborns.
"""
from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd

from ..config import settings
from .scorecard import compute_reliability_scorecard

BUNDLE_PATH = settings.ML_ARTIFACTS_DIR / "adult_model_bundle.joblib"
EVAL_REPORT_PATH = settings.ML_ARTIFACTS_DIR / "evaluation_report.json"

FEATURE_LABELS = {
    "total_bilirubin": "Total Bilirubin (mg/dL)",
    "direct_bilirubin": "Direct Bilirubin (mg/dL)",
    "alt": "ALT / SGPT (U/L)",
    "ast": "AST / SGOT (U/L)",
    "alp": "ALP (U/L)",
    "symptom_count": "Reported Symptom Count",
    "dark_urine": "Dark Urine Reported",
    "fatigue": "Fatigue / Weakness Reported",
    "scleral_b_star_index": "Camera Scleral Chromatic Index (Experimental)",
    "age_years": "Patient Age (years)",
    "prior_liver_history": "Prior Liver/Biliary History",
}

_MODEL_BUNDLE_CACHE: dict[str, Any] | None = None


def load_model_bundle() -> dict[str, Any] | None:
    global _MODEL_BUNDLE_CACHE
    if _MODEL_BUNDLE_CACHE is not None:
        return _MODEL_BUNDLE_CACHE
    if BUNDLE_PATH.exists():
        _MODEL_BUNDLE_CACHE = joblib.load(BUNDLE_PATH)
    return _MODEL_BUNDLE_CACHE


def load_evaluation_report() -> dict[str, Any] | None:
    if EVAL_REPORT_PATH.exists():
        return json.loads(EVAL_REPORT_PATH.read_text(encoding="utf-8"))
    return None


def _compute_local_feature_contributions(bundle: dict[str, Any], input_row: dict[str, float | None]) -> list[dict[str, Any]]:
    """Compute baseline-referenced marginal (leave-one-feature-replaced) attribution."""
    pipe = bundle["pipeline"]
    cols = bundle["feature_columns"]
    medians = bundle["background_medians"]

    base_df = pd.DataFrame([{c: input_row.get(c, np.nan) for c in cols}])
    full_score = float(pipe.predict_proba(base_df)[0, 1])

    contributions = []
    for c in cols:
        val = input_row.get(c)
        if val is None or (isinstance(val, float) and np.isnan(val)):
            contributions.append({
                "feature": c,
                "label": FEATURE_LABELS.get(c, c),
                "value": None,
                "contribution": 0.0,
                "direction": "missing",
                "note": "Missing — imputed with training median for experimental score.",
            })
            continue
        perturbed = dict(input_row)
        perturbed[c] = medians[c]
        pert_df = pd.DataFrame([{k: perturbed.get(k, np.nan) for k in cols}])
        pert_score = float(pipe.predict_proba(pert_df)[0, 1])
        delta = round(full_score - pert_score, 4)
        contributions.append({
            "feature": c,
            "label": FEATURE_LABELS.get(c, c),
            "value": round(float(val), 2),
            "contribution": delta,
            "direction": "increases_concern" if delta > 0.015 else "decreases_concern" if delta < -0.015 else "neutral",
            "note": f"Shift vs baseline median ({medians[c]:.2f}).",
        })

    contributions.sort(key=lambda d: abs(d["contribution"]), reverse=True)
    return contributions


def assess_adult_or_child(
    *,
    patient_group: str,
    age_years: float | None,
    symptoms: list[str],
    known_conditions: list[str],
    labs: dict[str, float],
    has_verified_labs: bool,
    has_unverified_labs: bool,
    camera_obs: dict[str, Any] | None,
    profile_completeness: float,
) -> dict[str, Any]:
    bundle = load_model_bundle()
    sym_lower = {s.lower() for s in symptoms}
    dark_urine = 1.0 if any("dark urine" in s or "brown urine" in s for s in sym_lower) else 0.0
    fatigue = 1.0 if any("fatigue" in s or "tired" in s or "weakness" in s for s in sym_lower) else 0.0
    urgent_red_flags = [
        s for s in symptoms
        if any(k in s.lower() for k in ["confusion", "drows", "severe pain", "high fever", "vomit", "bleed", "black stool"])
    ]
    prior_liver = 1.0 if any(
        k in " ".join(known_conditions).lower()
        for k in ["hepatitis", "cirrhosis", "gallstone", "liver", "biliary", "fatty liver", "gilbert"]
    ) else 0.0

    b_star = None
    cam_score = None
    cam_status = None
    if camera_obs:
        cam_score = camera_obs.get("quality_score")
        cam_status = camera_obs.get("quality_status")
        if cam_status != "retake":
            b_star = camera_obs.get("metrics", {}).get("cielab_b_star_white_balanced")

    input_row = {
        "total_bilirubin": labs.get("Total Bilirubin"),
        "direct_bilirubin": labs.get("Direct Bilirubin"),
        "alt": labs.get("ALT (SGPT)"),
        "ast": labs.get("AST (SGOT)"),
        "alp": labs.get("ALP"),
        "symptom_count": float(len(symptoms)),
        "dark_urine": dark_urine,
        "fatigue": fatigue,
        "scleral_b_star_index": b_star,
        "age_years": age_years,
        "prior_liver_history": prior_liver,
    }

    missing_fields = [FEATURE_LABELS[k] for k, v in input_row.items() if v is None]

    reliability = compute_reliability_scorecard(
        patient_group=patient_group,
        profile_completeness=profile_completeness,
        has_verified_labs=has_verified_labs,
        has_unverified_labs=has_unverified_labs,
        lab_count=len(labs),
        camera_quality_score=cam_score,
        camera_quality_status=cam_status,
        model_validation_status="experimental",
        missing_fields=missing_fields,
    )

    if bundle is not None:
        df_in = pd.DataFrame([{c: input_row.get(c, np.nan) for c in bundle["feature_columns"]}])
        raw_prob = float(bundle["pipeline"].predict_proba(df_in)[0, 1])
        contributions = _compute_local_feature_contributions(bundle, input_row)
        model_name = bundle["model_name"]
    else:
        raw_prob = None
        contributions = []
        model_name = "Rule fallback (ML artifact not yet trained)"

    # Uncertainty awareness based on missingness + camera status
    missing_labs = sum(1 for k in ["total_bilirubin", "direct_bilirubin", "alt", "ast", "alp"] if input_row[k] is None)
    if missing_labs >= 4 or reliability["status"] == "inconclusive":
        uncertainty = "high"
    elif missing_labs >= 2 or not has_verified_labs:
        uncertainty = "moderate"
    else:
        uncertainty = "low"

    # Determine support tier (NOT a diagnosis!)
    t_bili = labs.get("Total Bilirubin")
    if urgent_red_flags or (t_bili is not None and t_bili >= 8.0):
        support_tier = "urgent_clinical"
    elif reliability["status"] == "inconclusive" and not urgent_red_flags and len(symptoms) == 0:
        support_tier = "inconclusive"
    elif raw_prob is not None and (raw_prob >= 0.72 or (t_bili is not None and t_bili >= 3.0)):
        support_tier = "high_priority"
    elif raw_prob is not None and raw_prob >= 0.40:
        support_tier = "moderate_followup"
    elif len(labs) == 0:
        support_tier = "inconclusive"
    else:
        support_tier = "low_concern"

    next_steps = _build_adult_next_steps(support_tier, urgent_red_flags, has_verified_labs, missing_labs, patient_group)
    explanation = (
        f"Evaluated using the experimental {model_name} benchmark model (adult workflow). "
        f"Data completeness produced a Reliability Scorecard status of '{reliability['status']}' "
        f"({reliability['reliability_score']}/100) with {uncertainty} assessment uncertainty."
    )
    if patient_group == "child":
        explanation += " Note: Child profiles use pediatric clinical judgment; adult lab ranges differ by age and should be reviewed by a pediatrician."

    return {
        "workflow_type": patient_group,
        "model_name": model_name,
        "model_status": "experimental",
        "support_tier": support_tier,
        "risk_score": round(raw_prob, 4) if raw_prob is not None else None,
        "uncertainty_level": uncertainty,
        "reliability": reliability,
        "feature_contributions": contributions,
        "missing_fields": missing_fields,
        "inputs_snapshot": {k: v for k, v in input_row.items() if v is not None},
        "urgent_red_flags": urgent_red_flags,
        "explanation_summary": explanation,
        "next_steps": next_steps,
        "disclaimer": (
            "IMPORTANT: JAUVI HEALTH is a healthcare-support and research prototype, NOT a diagnostic medical device. "
            "This experimental score is NOT a diagnosis or a prescription and cannot replace clinical evaluation or blood testing."
        ),
    }


def _build_adult_next_steps(tier: str, red_flags: list[str], has_verified_labs: bool, missing_labs: int, group: str) -> list[str]:
    steps: list[str] = []
    if tier == "urgent_clinical":
        steps.append("Seek prompt in-person medical evaluation or urgent care immediately.")
        if red_flags:
            steps.append(f"Mention urgent symptoms noted: {', '.join(red_flags)}.")
        steps.append("Bring recent lab reports and a complete list of medications/supplements.")
    elif tier == "high_priority":
        steps.append("Schedule an expedited appointment with a physician or hepatology/pediatric clinic.")
        steps.append("Request a complete Liver Function Test (total/direct bilirubin, ALT, AST, ALP) if not recently completed.")
    elif tier == "moderate_followup":
        steps.append("Arrange a routine medical consultation to review your symptoms and laboratory values.")
        steps.append("Monitor for worsening yellowing, dark urine, fever, abdominal pain, or unusual fatigue.")
    elif tier == "inconclusive":
        steps.append("Information is currently insufficient for a reliable experimental assessment.")
        if not has_verified_labs:
            steps.append("Upload and verify a recent bilirubin / liver-panel report, or request testing from a clinician.")
    else:
        steps.append("Continue general health monitoring and consult a clinician if any symptoms develop or persist.")
    if missing_labs >= 2:
        steps.append("Complete missing liver-panel measurements to reduce assessment uncertainty.")
    if group == "child":
        steps.append("For children, always review results with a qualified pediatrician.")
    return steps


def _aap_reference_phototherapy_threshold(gestational_age_weeks: float, age_hours: float, has_neuro_risk: bool) -> float:
    """Simplified educational approximation of AAP 2022 phototherapy threshold bands (mg/dL).

    NOT for clinical dosing/treatment decisions — clinicians must consult official AAP 2022 nomogram charts.
    """
    h = max(0.0, min(age_hours, 168.0))
    # Approximate base curve for >=38 weeks, no neurotoxicity risk factors
    if h < 12:
        base = 6.5 + (h / 12.0) * 2.5
    elif h < 24:
        base = 9.0 + ((h - 12.0) / 12.0) * 2.5
    elif h < 48:
        base = 11.5 + ((h - 24.0) / 24.0) * 3.0
    elif h < 72:
        base = 14.5 + ((h - 48.0) / 24.0) * 2.5
    elif h < 96:
        base = 17.0 + ((h - 72.0) / 24.0) * 1.8
    else:
        base = 18.8 + min((h - 96.0) / 72.0, 1.0) * 1.7

    # Lower threshold for lower gestational age and neurotoxicity risk factors
    ga_adjustment = 0.0
    if gestational_age_weeks < 35:
        ga_adjustment = -4.0
    elif gestational_age_weeks < 36:
        ga_adjustment = -3.0
    elif gestational_age_weeks < 37:
        ga_adjustment = -2.2
    elif gestational_age_weeks < 38:
        ga_adjustment = -1.2

    risk_adjustment = -2.0 if has_neuro_risk else 0.0
    return round(max(4.0, base + ga_adjustment + risk_adjustment), 1)


def assess_newborn(
    *,
    age_hours: float | None,
    gestational_age_weeks: float | None,
    bilirubin_mg_dl: float | None,
    has_verified_labs: bool,
    has_unverified_labs: bool,
    risk_factors: list[str],
    feeding_type: str,
    symptoms: list[str],
    camera_obs: dict[str, Any] | None,
    profile_completeness: float,
) -> dict[str, Any]:
    missing_fields: list[str] = []
    if age_hours is None:
        missing_fields.append("Exact age in hours")
    if gestational_age_weeks is None:
        missing_fields.append("Gestational age (weeks)")
    if bilirubin_mg_dl is None:
        missing_fields.append("Measured bilirubin (TSB/TcB mg/dL)")
    if not feeding_type:
        missing_fields.append("Feeding status")

    cam_score = camera_obs.get("quality_score") if camera_obs else None
    cam_status = camera_obs.get("quality_status") if camera_obs else None

    reliability = compute_reliability_scorecard(
        patient_group="newborn",
        profile_completeness=profile_completeness,
        has_verified_labs=has_verified_labs or bilirubin_mg_dl is not None,
        has_unverified_labs=has_unverified_labs,
        lab_count=1 if bilirubin_mg_dl is not None else 0,
        camera_quality_score=cam_score,
        camera_quality_status=cam_status,
        model_validation_status="guideline_reference",
        missing_fields=missing_fields,
    )

    urgent_signs = [
        s for s in symptoms
        if any(k in s.lower() for k in ["poor feed", "letharg", "high-pitch", "arch", "fever", "apnea", "seizure", "floppy", "hard to wake"])
    ]
    poor_feeding = feeding_type.lower() == "poor_feeding"
    has_neuro_risk = len(risk_factors) > 0

    contributions: list[dict[str, Any]] = []
    threshold = None
    margin = None

    if age_hours is not None and gestational_age_weeks is not None and bilirubin_mg_dl is not None:
        threshold = _aap_reference_phototherapy_threshold(gestational_age_weeks, age_hours, has_neuro_risk)
        margin = round(bilirubin_mg_dl - threshold, 2)
        contributions.extend([
            {
                "feature": "measured_bilirubin",
                "label": "Measured Bilirubin (TSB/TcB)",
                "value": round(bilirubin_mg_dl, 2),
                "contribution": round(min(1.0, max(-1.0, margin / 6.0)), 3),
                "direction": "increases_concern" if margin >= -2.0 else "decreases_concern",
                "note": f"Compared against educational AAP 2022–aligned reference band ({threshold} mg/dL).",
            },
            {
                "feature": "age_hours",
                "label": "Age in Hours",
                "value": round(age_hours, 1),
                "contribution": 0.25 if age_hours < 24 else 0.05,
                "direction": "increases_concern" if age_hours < 24 else "neutral",
                "note": "Jaundice appearing in the first 24 hours always requires urgent medical evaluation.",
            },
            {
                "feature": "gestational_age_weeks",
                "label": "Gestational Age (weeks)",
                "value": round(gestational_age_weeks, 1),
                "contribution": 0.22 if gestational_age_weeks < 38 else 0.0,
                "direction": "increases_concern" if gestational_age_weeks < 38 else "neutral",
                "note": "Preterm / late-preterm infants have lower bilirubin safety thresholds.",
            },
            {
                "feature": "neurotoxicity_risk_factors",
                "label": "Neurotoxicity Risk Factors",
                "value": float(len(risk_factors)),
                "contribution": 0.20 if has_neuro_risk else 0.0,
                "direction": "increases_concern" if has_neuro_risk else "neutral",
                "note": ", ".join(risk_factors) if risk_factors else "None recorded (verify clinically).",
            },
        ])

    # Determine neonatal escalation tier — ultra-conservative safety boundary!
    if urgent_signs or poor_feeding or (age_hours is not None and age_hours < 24 and bilirubin_mg_dl is not None and bilirubin_mg_dl >= 5.0):
        tier = "urgent_clinical"
        uncertainty = "low" if bilirubin_mg_dl is not None else "moderate"
    elif margin is not None and margin >= 0.0:
        tier = "urgent_clinical"
        uncertainty = "low"
    elif margin is not None and margin >= -2.0:
        tier = "high_priority"
        uncertainty = "moderate"
    elif missing_fields:
        tier = "inconclusive"
        uncertainty = "high"
    else:
        tier = "moderate_followup"
        uncertainty = "moderate"

    next_steps = [
        "NEVER rely on a smartphone camera to rule out newborn jaundice or delay care.",
    ]
    if tier == "urgent_clinical":
        next_steps.append("Contact a pediatrician, neonatologist, or emergency newborn service IMMEDIATELY for evaluation and serum bilirubin (TSB) confirmation.")
    elif tier == "high_priority":
        next_steps.append("Arrange urgent pediatric review and repeat TSB/TcB measurement as recommended by your newborn clinician.")
    elif tier == "inconclusive":
        next_steps.append("Obtain a measured bilirubin level (TcB or serum TSB), confirm exact age in hours and gestational age, and consult your pediatrician.")
    else:
        next_steps.append("Continue scheduled newborn bilirubin follow-up per AAP/pediatrician guidance and monitor feeding, wet diapers, and alertness.")
    next_steps.append("Confirm exact treatment thresholds on official AAP 2022 Hyperbilirubinemia Clinical Practice Guideline nomograms.")

    summary = (
        "Evaluated using the SEPARATE neonatal guideline-reference workflow (adult ML models are NEVER applied to newborns). "
        + (
            f"At {age_hours:.0f} hours & {gestational_age_weeks:.1f} weeks gestation, measured bilirubin {bilirubin_mg_dl:.1f} mg/dL "
            f"was compared against an educational AAP 2022–aligned reference band of ~{threshold:.1f} mg/dL "
            f"({'at/above' if (margin or 0) >= 0 else 'below'} band by {abs(margin or 0):.1f} mg/dL)."
            if threshold is not None and age_hours is not None and gestational_age_weeks is not None and bilirubin_mg_dl is not None
            else "Required neonatal measurements (age in hours, gestational age, and measured bilirubin) are incomplete — assessment is INCONCLUSIVE."
        )
    )

    return {
        "workflow_type": "newborn",
        "model_name": "AAP 2022–Aligned Neonatal Guideline Reference (Deterministic)",
        "model_status": "guideline_reference",
        "support_tier": tier,
        "risk_score": None,  # Deliberately no synthetic probability for newborns
        "uncertainty_level": uncertainty,
        "reliability": reliability,
        "feature_contributions": contributions,
        "missing_fields": missing_fields,
        "inputs_snapshot": {
            "age_hours": age_hours,
            "gestational_age_weeks": gestational_age_weeks,
            "bilirubin_mg_dl": bilirubin_mg_dl,
            "reference_threshold_mg_dl": threshold,
            "risk_factors": risk_factors,
            "feeding_type": feeding_type,
        },
        "urgent_red_flags": urgent_signs + (["poor feeding"] if poor_feeding else []),
        "explanation_summary": summary,
        "next_steps": next_steps,
        "disclaimer": (
            "CRITICAL NEWBORN SAFETY NOTICE: This is an educational guideline-reference aid, NOT a diagnostic device or treatment prescription. "
            "Newborn jaundice can become serious rapidly. Always rely on pediatrician evaluation, serum TSB / TcB measurement, and official AAP 2022 nomograms."
        ),
    }
