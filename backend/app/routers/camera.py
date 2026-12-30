"""Module 4: Real-Time Multi-Region Camera Intelligence (OpenCV IQA & ROI analysis)."""
from __future__ import annotations

from fastapi import APIRouter, Depends, File, Form, HTTPException, Request, UploadFile
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import CameraObservation, PatientProfile, User
from ..security import get_current_user, log_audit
from ..services.cv_pipeline import SUPPORTED_REGIONS, analyze_image_bytes
from ..services.storage import ALLOWED_IMAGE_EXTENSIONS, save_validated_upload
from .patients import get_authorized_patient

router = APIRouter(prefix="/api/camera", tags=["Module 4: Camera Intelligence"])


@router.post("/analyze")
async def analyze_camera_frame(
    request: Request,
    patient_id: int = Form(...),
    region: str = Form("sclera"),
    lighting_note: str = Form("unknown"),
    device_label: str = Form("browser_camera"),
    file: UploadFile = File(...),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    patient = get_authorized_patient(db, user, patient_id)
    reg = region.lower().strip()
    if reg not in SUPPORTED_REGIONS:
        raise HTTPException(status_code=400, detail=f"Invalid region. Allowed: {', '.join(sorted(SUPPORTED_REGIONS))}.")

    raw = await file.read()
    _, stored_rel, _, _ = save_validated_upload(raw, file.filename or "capture.png", ALLOWED_IMAGE_EXTENSIONS, subfolder="camera")

    try:
        result = analyze_image_bytes(raw, region=reg, lighting_note=lighting_note)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    obs = CameraObservation(
        patient_id=patient.id,
        captured_by_id=user.id,
        region=reg,
        device_label=device_label[:120],
        lighting_note=lighting_note[:60],
        quality_status=result["quality_status"],
        quality_score=result["quality_score"],
        metrics=result["metrics"],
        issues=result["issues"],
        recommendations=result["recommendations"],
        stored_filename=stored_rel,
    )
    db.add(obs)
    db.commit()
    db.refresh(obs)

    newborn_warning = None
    if patient.patient_group == "newborn":
        newborn_warning = (
            "CRITICAL NEWBORN REMINDER: Camera observations MUST NEVER be used to rule out neonatal jaundice "
            "or delay bilirubin (TcB/TSB) measurement and pediatric evaluation."
        )

    log_audit(
        db,
        "camera_observation_analyzed",
        user=user,
        resource=f"camera:{obs.id}",
        details={"patient_id": patient.id, "region": reg, "quality_status": obs.quality_status},
        request=request,
    )

    return {
        "observation_id": obs.id,
        "patient_id": patient.id,
        "patient_group": patient.patient_group,
        "newborn_warning": newborn_warning,
        **result,
    }


@router.get("/history/{patient_id}")
def camera_history(patient_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    get_authorized_patient(db, user, patient_id)
    rows = (
        db.query(CameraObservation)
        .filter(CameraObservation.patient_id == patient_id)
        .order_by(CameraObservation.created_at.desc())
        .limit(20)
        .all()
    )
    return {
        "observations": [
            {
                "id": r.id,
                "patient_id": r.patient_id,
                "region": r.region,
                "device_label": r.device_label,
                "lighting_note": r.lighting_note,
                "quality_status": r.quality_status,
                "quality_score": r.quality_score,
                "metrics": r.metrics or {},
                "issues": r.issues or [],
                "recommendations": r.recommendations or [],
                "is_demo": bool(r.is_demo),
                "created_at": r.created_at.isoformat() if r.created_at else None,
            }
            for r in rows
        ]
    }
