"""Module 5: Smart Medical Report Intelligence (upload, dedupe, OCR, extraction & verification)."""
from __future__ import annotations

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, File, Form, HTTPException, Request, UploadFile, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import LabValue, MedicalReport, Notification, User
from ..schemas import LabValueUpdateRequest, ManualLabEntryRequest
from ..security import get_current_user, log_audit
from ..services.ocr_pipeline import engine_capabilities, process_medical_report
from ..services.storage import ALLOWED_REPORT_EXTENSIONS, compute_sha256, save_validated_upload
from .patients import get_authorized_patient

router = APIRouter(prefix="/api/reports", tags=["Module 5: Medical Report Intelligence"])


def serialize_report(r: MedicalReport) -> dict:
    labs = [
        {
            "id": lv.id,
            "report_id": lv.report_id,
            "patient_id": lv.patient_id,
            "test_name": lv.test_name,
            "value": lv.value,
            "unit": lv.unit,
            "reference_range": lv.reference_range,
            "confidence": lv.confidence,
            "verified_by_user": bool(lv.verified_by_user),
            "verification_note": lv.verification_note,
            "measured_date": lv.measured_date,
        }
        for lv in r.lab_values
    ]
    return {
        "id": r.id,
        "patient_id": r.patient_id,
        "original_filename": r.original_filename,
        "file_mime": r.file_mime,
        "file_size_bytes": r.file_size_bytes,
        "report_date": r.report_date,
        "extraction_engine": r.extraction_engine,
        "extraction_status": r.extraction_status,
        "extraction_message": r.extraction_message,
        "raw_text_preview": r.raw_text_preview,
        "is_demo": bool(r.is_demo),
        "created_at": r.created_at.isoformat() if r.created_at else None,
        "lab_values": labs,
    }


@router.get("/capabilities")
def get_ocr_capabilities():
    return {"engines": engine_capabilities(), "allowed_extensions": sorted(ALLOWED_REPORT_EXTENSIONS)}


@router.post("/upload", status_code=status.HTTP_201_CREATED)
async def upload_report(
    request: Request,
    patient_id: int = Form(...),
    report_date: str = Form(""),
    file: UploadFile = File(...),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    patient = get_authorized_patient(db, user, patient_id)
    raw = await file.read()

    # Duplicate check BEFORE saving file permanently
    digest = compute_sha256(raw)
    dup = (
        db.query(MedicalReport)
        .filter(MedicalReport.patient_id == patient.id, MedicalReport.sha256_hash == digest)
        .first()
    )
    if dup:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Duplicate file detected: this exact document was already uploaded as '{dup.original_filename}'.",
        )

    safe_name, stored_rel, detected_mime, _ = save_validated_upload(
        raw, file.filename or "report.pdf", ALLOWED_REPORT_EXTENSIONS, subfolder="reports"
    )
    ocr_result = process_medical_report(raw, detected_mime)
    final_date = report_date.strip() or ocr_result["report_date"] or datetime.now(timezone.utc).strftime("%Y-%m-%d")

    rpt = MedicalReport(
        patient_id=patient.id,
        uploaded_by_id=user.id,
        original_filename=safe_name,
        stored_filename=stored_rel,
        file_mime=detected_mime,
        file_size_bytes=len(raw),
        sha256_hash=digest,
        report_date=final_date,
        extraction_engine=ocr_result["extraction_engine"],
        extraction_status=ocr_result["extraction_status"],
        extraction_message=ocr_result["extraction_message"],
        raw_text_preview=ocr_result["raw_text_preview"],
    )
    db.add(rpt)
    db.flush()

    for ev in ocr_result["extracted_values"]:
        db.add(LabValue(
            report_id=rpt.id,
            patient_id=patient.id,
            test_name=ev["test_name"],
            value=ev["value"],
            unit=ev["unit"],
            reference_range=ev["reference_range"],
            confidence=ev["confidence"],
            verified_by_user=False,
            verification_note=ev["verification_note"],
            measured_date=ev["measured_date"] or final_date,
        ))

    db.add(Notification(
        user_id=user.id,
        title="Medical Report Uploaded",
        message=f"'{safe_name}' processed ({len(ocr_result['extracted_values'])} marker(s) extracted). Please verify every value against the original document.",
        level="warning" if ocr_result["extracted_values"] else "info",
        category="report",
        link_route="reports",
    ))
    db.commit()
    db.refresh(rpt)

    log_audit(
        db,
        "medical_report_uploaded",
        user=user,
        resource=f"reports:{rpt.id}",
        details={"patient_id": patient.id, "engine": rpt.extraction_engine, "extracted": len(ocr_result["extracted_values"])},
        request=request,
    )
    return {"report": serialize_report(rpt)}


@router.post("/manual-entry", status_code=status.HTTP_201_CREATED)
def create_manual_lab_report(payload: ManualLabEntryRequest, request: Request, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    patient = get_authorized_patient(db, user, payload.patient_id)
    date_str = payload.report_date.strip() or datetime.now(timezone.utc).strftime("%Y-%m-%d")

    rpt = MedicalReport(
        patient_id=patient.id,
        uploaded_by_id=user.id,
        original_filename=f"Manual_Lab_Entry_{date_str}.txt",
        stored_filename="manual_entry",
        file_mime="text/plain",
        file_size_bytes=0,
        sha256_hash=f"manual_{patient.id}_{datetime.now(timezone.utc).timestamp()}",
        report_date=date_str,
        extraction_engine="manual_user_entry",
        extraction_status="verified",
        extraction_message="Values entered directly by user. Confirm against official lab report.",
    )
    db.add(rpt)
    db.flush()

    for entry in payload.entries:
        tname = str(entry.get("test_name", "")).strip()
        if not tname:
            continue
        try:
            val = float(entry.get("value"))
        except (TypeError, ValueError):
            raise HTTPException(status_code=400, detail=f"Invalid numeric value for '{tname}'.")
        if val < 0:
            raise HTTPException(status_code=400, detail=f"Lab value for '{tname}' cannot be negative.")
        db.add(LabValue(
            report_id=rpt.id,
            patient_id=patient.id,
            test_name=tname,
            value=val,
            unit=str(entry.get("unit", "mg/dL"))[:30],
            reference_range=str(entry.get("reference_range", ""))[:60],
            confidence=1.0,
            verified_by_user=True,
            verification_note="Entered and confirmed directly by user.",
            measured_date=date_str,
        ))
    db.commit()
    db.refresh(rpt)
    log_audit(db, "manual_lab_entry_created", user=user, resource=f"reports:{rpt.id}", request=request)
    return {"report": serialize_report(rpt)}


@router.get("/patient/{patient_id}")
def list_patient_reports(patient_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    get_authorized_patient(db, user, patient_id)
    reports = (
        db.query(MedicalReport)
        .filter(MedicalReport.patient_id == patient_id)
        .order_by(MedicalReport.created_at.desc())
        .all()
    )
    return {"reports": [serialize_report(r) for r in reports]}


@router.patch("/lab-values/{lab_value_id}")
def verify_or_correct_lab_value(
    lab_value_id: int,
    payload: LabValueUpdateRequest,
    request: Request,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    lv = db.query(LabValue).filter(LabValue.id == lab_value_id).first()
    if not lv:
        raise HTTPException(status_code=404, detail="Lab value not found.")
    get_authorized_patient(db, user, lv.patient_id)

    if payload.test_name is not None:
        lv.test_name = payload.test_name.strip()[:80]
    if payload.value is not None:
        if payload.value < 0:
            raise HTTPException(status_code=400, detail="Value cannot be negative.")
        lv.value = payload.value
    if payload.unit is not None:
        lv.unit = payload.unit.strip()[:30]
    if payload.measured_date is not None:
        lv.measured_date = payload.measured_date.strip()[:30]
    lv.verified_by_user = payload.verified_by_user
    lv.verification_note = payload.verification_note

    # Check if all values in parent report are now verified
    parent = db.query(MedicalReport).filter(MedicalReport.id == lv.report_id).first()
    if parent and all(item.verified_by_user for item in parent.lab_values):
        parent.extraction_status = "verified"

    db.commit()
    db.refresh(lv)
    log_audit(db, "lab_value_verified", user=user, resource=f"lab_values:{lv.id}", request=request)
    return {
        "lab_value": {
            "id": lv.id,
            "test_name": lv.test_name,
            "value": lv.value,
            "unit": lv.unit,
            "confidence": lv.confidence,
            "verified_by_user": bool(lv.verified_by_user),
            "verification_note": lv.verification_note,
            "measured_date": lv.measured_date,
        }
    }


@router.delete("/{report_id}")
def delete_report(report_id: int, request: Request, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rpt = db.query(MedicalReport).filter(MedicalReport.id == report_id).first()
    if not rpt:
        raise HTTPException(status_code=404, detail="Medical report not found.")
    get_authorized_patient(db, user, rpt.patient_id)
    db.delete(rpt)
    db.commit()
    log_audit(db, "medical_report_deleted", user=user, resource=f"reports:{report_id}", request=request)
    return {"message": "Medical report deleted."}
