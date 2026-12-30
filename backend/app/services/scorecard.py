"""JAUVI Reliability Scorecard — information completeness & quality indicator.

CRITICAL DISTINCTION:
This is NOT a medical risk score and does NOT represent the probability of jaundice.
It communicates how complete, verified, and reliable the available inputs are so users
and clinicians know whether an assessment is `assessable`, `limited`, or `inconclusive`.
"""
from __future__ import annotations

from typing import Any


def compute_reliability_scorecard(
    *,
    patient_group: str,
    profile_completeness: float,  # 0..1
    has_verified_labs: bool,
    has_unverified_labs: bool,
    lab_count: int,
    camera_quality_score: float | None,
    camera_quality_status: str | None,
    model_validation_status: str,  # experimental | guideline_reference
    missing_fields: list[str],
) -> dict[str, Any]:
    # Component scores (each 0..100)
    profile_pts = round(max(0.0, min(1.0, profile_completeness)) * 100, 1)

    if camera_quality_score is None:
        image_pts = 0.0
        lighting_label = "No image captured"
        clarity_label = "No image captured"
    else:
        image_pts = round(max(0.0, min(100.0, camera_quality_score)), 1)
        lighting_label = "Suitable" if camera_quality_status == "pass" else "Suboptimal" if camera_quality_status == "warn" else "Unsuitable (retake)"
        clarity_label = "Clear" if image_pts >= 75 else "Moderate" if image_pts >= 50 else "Low clarity"

    if has_verified_labs and lab_count >= 3:
        lab_pts = 100.0
        lab_status_label = f"{lab_count} verified lab marker(s)"
    elif has_verified_labs:
        lab_pts = 75.0
        lab_status_label = f"{lab_count} verified lab marker(s) (partial panel)"
    elif has_unverified_labs:
        lab_pts = 45.0
        lab_status_label = "Unverified OCR/entered labs pending confirmation"
    else:
        lab_pts = 0.0
        lab_status_label = "No laboratory values available"

    # Weighted reliability (lab & profile dominate; camera is supplementary & penalized softly)
    if patient_group == "newborn":
        # For newborns, laboratory/TcB bilirubin + age in hours + gestational age dominate completely
        overall = 0.40 * profile_pts + 0.50 * lab_pts + 0.10 * image_pts
        validation_label = "Guideline Reference (AAP 2022–aligned); NOT a diagnostic device"
    else:
        overall = 0.30 * profile_pts + 0.50 * lab_pts + 0.20 * image_pts
        validation_label = (
            "Experimental ML Benchmark (Synthetic data — NOT clinically validated)"
            if model_validation_status == "experimental"
            else "Reference Guideline"
        )

    overall = round(max(0.0, min(100.0, overall)), 1)

    reasons_insufficient: list[str] = []
    if not has_verified_labs:
        if has_unverified_labs:
            reasons_insufficient.append("Laboratory values are present but have not been verified by the user/clinician.")
        else:
            reasons_insufficient.append("No laboratory bilirubin/liver-panel measurements are available.")
    if camera_quality_score is None:
        reasons_insufficient.append("No multi-region camera image has been captured (supplementary signal unavailable).")
    elif camera_quality_status == "retake":
        reasons_insufficient.append("Camera image quality failed checks (lighting, blur, or framing) and should be retaken.")
    if missing_fields:
        reasons_insufficient.append(f"Missing important fields: {', '.join(missing_fields[:6])}.")
    if patient_group == "newborn" and not has_verified_labs:
        reasons_insufficient.append("Newborn jaundice assessment is INCONCLUSIVE without a measured bilirubin level and exact age in hours.")
    if model_validation_status == "experimental":
        reasons_insufficient.append("The adult ML model is trained on a documented experimental benchmark, not an IRB-approved clinical cohort.")

    if patient_group == "newborn" and (not has_verified_labs or len(missing_fields) >= 2):
        status = "inconclusive"
    elif overall >= 70 and has_verified_labs:
        status = "assessable"
    elif overall >= 40:
        status = "limited"
    else:
        status = "inconclusive"

    return {
        "reliability_score": overall,
        "status": status,
        "is_medical_risk_score": False,
        "label": "JAUVI Reliability Scorecard (Information Quality — NOT Disease Risk)",
        "components": {
            "image_quality_score": image_pts if camera_quality_score is not None else None,
            "lighting_suitability": lighting_label,
            "image_clarity": clarity_label,
            "lab_availability_score": lab_pts,
            "lab_availability_status": lab_status_label,
            "profile_completeness_score": profile_pts,
            "missing_count": len(missing_fields),
            "missing_fields": missing_fields,
            "model_validation_status": validation_label,
        },
        "insufficiency_reasons": reasons_insufficient,
    }
