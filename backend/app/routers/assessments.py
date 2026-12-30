"""Module 6: Age-Specific AI Health Assessment + Explainability + JAUVI Reliability Scorecard."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Assessment, CameraObservation, LabValue, Notification, User
from ..schemas import AssessmentAcknowledgeRequest, AssessmentRunRequest
from ..security import CLINICIAN_ROLES, get_current_user, log_audit, require_roles
from ..services.ai_pipeline import assess_adult_or_child, assess_newborn
from .patients import compute_profile_completeness, get_authorized_patient

router = APIRouter(prefix="/api/assessments", tags=["Module 6: AI Health Assessment"])


def serialize_assessment(a: Assessment) -> dict:
    return {
        "id": a.id,
        "patient_id": a.patient_id,
        "workflow_type": a.workflow_type,
        "model_name": a.model_name,
        "model_status": a.model_status,
        "support_tier": a.support_tier,
        "risk_score": a.risk_score,
        "uncertainty_level": a.uncertainty_level,
        "reliability_score": a.reliability_score,
        "reliability_status": a.reliability_status,
        "reliability_breakdown": a.reliability_breakdown or {},
        "feature_contributions": a.feature_contributions or [],
        "missing_fields": a.missing_fields or [],
        "inputs_snapshot": a.inputs_snapshot or {},
        "explanation_summary": a.explanation_summary,
        "next_steps": a.next_steps or [],
        "disclaimer": a.disclaimer,
        "clinician_acknowledged": bool(a.clinician_acknowledged),
        "acknowledged_note": a.acknowledged_note,
        "is_demo": bool(a.is_demo),
        "created_at": a.created_at.isoformat() if a.created_at else None,
    }


def _latest_lab_map(db: Session, patient_id: int) -> tuple[dict[str, float], bool, bool]:
    rows = (
        db.query(LabValue)
        .filter(LabValue.patient_id == patient_id)
        .order_by(LabValue.created_at.desc())
        .all()
    )
    lab_map: dict[str, float] = {}
    has_verified = False
    has_unverified = False
    for lv in rows:
        if lv.value is None:
            continue
        if lv.verified_by_user:
            has_verified = True
        else:
            has_unverified = True
        # Prefer latest verified value; convert µmol/L bilirubin to mg/dL cleanly
        val = float(lv.value)
        if "Bilirubin" in lv.test_name and (lv.unit or "").lower().replace(" ", "") in {"µmol/l", "umol/l"}:
            val = round(val / 17.1, 2)
        if lv.test_name not in lab_map and (lv.verified_by_user or not has_verified):
            lab_map[lv.test_name] = val
    return lab_map, has_verified, has_unverified


@router.post("/run", status_code=status.HTTP_201_CREATED)
def run_assessment(payload: AssessmentRunRequest, request: Request, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    patient = get_authorized_patient(db, user, payload.patient_id)
    labs, has_verified, has_unverified = _latest_lab_map(db, patient.id)

    # Apply direct form inputs for this assessment run (treated as user-supplied for this run)
    overrides = {
        "Total Bilirubin": payload.total_bilirubin,
        "Direct Bilirubin": payload.direct_bilirubin,
        "ALT (SGPT)": payload.alt,
        "AST (SGOT)": payload.ast,
        "ALP": payload.alp,
    }
    direct_supplied = False
    for k, v in overrides.items():
        if v is not None:
            labs[k] = float(v)
            direct_supplied = True

    cam_row = None
    if payload.camera_observation_id:
        cam_row = (
            db.query(CameraObservation)
            .filter(CameraObservation.id == payload.camera_observation_id, CameraObservation.patient_id == patient.id)
            .first()
        )
    else:
        cam_row = (
            db.query(CameraObservation)
            .filter(CameraObservation.patient_id == patient.id)
            .order_by(CameraObservation.created_at.desc())
            .first()
        )
    cam_dict = (
        {"quality_score": cam_row.quality_score, "quality_status": cam_row.quality_status, "metrics": cam_row.metrics or {}}
        if cam_row else None
    )

    symptoms = payload.symptoms if payload.symptoms is not None else (patient.current_symptoms or [])
    completeness = compute_profile_completeness(patient)

    if patient.patient_group == "newborn":
        nb_bili = payload.total_bilirubin if payload.total_bilirubin is not None else labs.get("Total Bilirubin", patient.previous_bilirubin_mg_dl)
        nb_hours = payload.age_hours if payload.age_hours is not None else patient.age_hours
        nb_ga = payload.gestational_age_weeks if payload.gestational_age_weeks is not None else patient.gestational_age_weeks
        nb_risks = payload.newborn_risk_factors if payload.newborn_risk_factors is not None else (patient.newborn_risk_factors or [])
        nb_feeding = payload.feeding_type if payload.feeding_type is not None else (patient.feeding_type or "")

        result = assess_newborn(
            age_hours=nb_hours,
            gestational_age_weeks=nb_ga,
            bilirubin_mg_dl=nb_bili,
            has_verified_labs=has_verified or payload.total_bilirubin is not None,
            has_unverified_labs=has_unverified,
            risk_factors=nb_risks,
            feeding_type=nb_feeding,
            symptoms=symptoms,
            camera_obs=cam_dict,
            profile_completeness=completeness,
        )
    else:
        result = assess_adult_or_child(
            patient_group=patient.patient_group,
            age_years=patient.age_years,
            symptoms=symptoms,
            known_conditions=patient.known_conditions or [],
            labs=labs,
            has_verified_labs=has_verified or direct_supplied,
            has_unverified_labs=has_unverified,
            camera_obs=cam_dict,
            profile_completeness=completeness,
        )

    rec = Assessment(
        patient_id=patient.id,
        created_by_id=user.id,
        workflow_type=result["workflow_type"],
        model_name=result["model_name"],
        model_status=result["model_status"],
        support_tier=result["support_tier"],
        risk_score=result["risk_score"],
        uncertainty_level=result["uncertainty_level"],
        reliability_score=result["reliability"]["reliability_score"],
        reliability_status=result["reliability"]["status"],
        reliability_breakdown=result["reliability"],
        feature_contributions=result["feature_contributions"],
        missing_fields=result["missing_fields"],
        inputs_snapshot=result["inputs_snapshot"],
        explanation_summary=result["explanation_summary"],
        next_steps=result["next_steps"],
        disclaimer=result["disclaimer"],
    )
    db.add(rec)

    if result["support_tier"] in {"urgent_clinical", "high_priority"}:
        db.add(Notification(
            user_id=patient.owner_id,
            title="Assessment Follow-up Notice",
            message=f"Latest {patient.display_name} assessment suggests '{result['support_tier'].replace('_', ' ')}'. Please review next steps promptly.",
            level="urgent" if result["support_tier"] == "urgent_clinical" else "warning",
            category="assessment",
            link_route="assessment",
        ))
    db.commit()
    db.refresh(rec)

    log_audit(
        db,
        "assessment_executed",
        user=user,
        resource=f"assessments:{rec.id}",
        details={"patient_id": patient.id, "workflow": rec.workflow_type, "tier": rec.support_tier, "reliability": rec.reliability_score},
        request=request,
    )
    return {"assessment": serialize_assessment(rec)}


@router.get("/patient/{patient_id}")
def list_patient_assessments(patient_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    get_authorized_patient(db, user, patient_id)
    rows = (
        db.query(Assessment)
        .filter(Assessment.patient_id == patient_id)
        .order_by(Assessment.created_at.desc())
        .limit(20)
        .all()
    )
    return {"assessments": [serialize_assessment(r) for r in rows]}


@router.post("/{assessment_id}/acknowledge")
def acknowledge_assessment(
    assessment_id: int,
    payload: AssessmentAcknowledgeRequest,
    request: Request,
    user: User = Depends(require_roles(CLINICIAN_ROLES)),
    db: Session = Depends(get_db),
):
    rec = db.query(Assessment).filter(Assessment.id == assessment_id).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Assessment not found.")
    rec.clinician_acknowledged = True
    rec.acknowledged_by_id = user.id
    rec.acknowledged_note = payload.note.strip()
    db.commit()
    db.refresh(rec)
    log_audit(db, "assessment_clinician_acknowledged", user=user, resource=f"assessments:{rec.id}", request=request)
    return {"assessment": serialize_assessment(rec)}
