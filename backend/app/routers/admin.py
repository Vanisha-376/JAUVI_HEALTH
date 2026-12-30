"""Module 10: PDF/CSV Reporting, Administration, Role Management, Audit Logs & System Health."""
from __future__ import annotations

import csv
import io
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from sqlalchemy import func
from sqlalchemy.orm import Session

from ..config import settings
from ..database import get_db
from ..models import (
    Assessment,
    AuditLog,
    CameraObservation,
    LabValue,
    MedicalReport,
    MonitoringRecord,
    PatientProfile,
    ResearchMetadata,
    Role,
    User,
)
from ..schemas import AdminRoleUpdateRequest
from ..security import ADMIN_ROLES, RESEARCH_ROLES, get_current_user, log_audit, require_roles
from ..services.ocr_pipeline import engine_capabilities
from ..services.pdf_report import generate_patient_summary_pdf
from .patients import get_authorized_patient, serialize_patient

router = APIRouter(prefix="/api/admin", tags=["Module 10: Reports, Admin & Security"])


@router.get("/reports/patient/{patient_id}/pdf")
def export_patient_pdf(patient_id: int, request: Request, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    patient = get_authorized_patient(db, user, patient_id)
    labs = (
        db.query(LabValue)
        .filter(LabValue.patient_id == patient.id)
        .order_by(LabValue.created_at.desc())
        .all()
    )
    assessments = (
        db.query(Assessment)
        .filter(Assessment.patient_id == patient.id)
        .order_by(Assessment.created_at.desc())
        .all()
    )
    observations = (
        db.query(CameraObservation)
        .filter(CameraObservation.patient_id == patient.id)
        .order_by(CameraObservation.created_at.desc())
        .all()
    )
    monitoring = (
        db.query(MonitoringRecord)
        .filter(MonitoringRecord.patient_id == patient.id)
        .order_by(MonitoringRecord.recorded_at.desc())
        .all()
    )

    pdf_bytes = generate_patient_summary_pdf(
        patient=serialize_patient(patient),
        labs=[
            {"test_name": lv.test_name, "value": lv.value, "unit": lv.unit, "measured_date": lv.measured_date, "verified_by_user": lv.verified_by_user}
            for lv in labs
        ],
        assessments=[
            {
                "model_name": a.model_name,
                "model_status": a.model_status,
                "support_tier": a.support_tier,
                "uncertainty_level": a.uncertainty_level,
                "reliability_score": a.reliability_score,
                "reliability_status": a.reliability_status,
                "explanation_summary": a.explanation_summary,
                "next_steps": a.next_steps or [],
            }
            for a in assessments
        ],
        observations=[
            {"region": o.region, "quality_score": o.quality_score, "quality_status": o.quality_status, "lighting_note": o.lighting_note}
            for o in observations
        ],
        monitoring=[
            {"severity": m.severity, "title": m.title, "numeric_value": m.numeric_value, "unit": m.unit, "details": m.details}
            for m in monitoring
        ],
    )

    safe_label = "".join(c if c.isalnum() else "_" for c in patient.display_name)[:40]
    log_audit(db, "pdf_report_exported", user=user, resource=f"patients:{patient.id}", request=request)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="JAUVI_Summary_{safe_label}.pdf"'},
    )


@router.get("/reports/patient/{patient_id}/csv")
def export_patient_csv(patient_id: int, request: Request, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    patient = get_authorized_patient(db, user, patient_id)
    labs = (
        db.query(LabValue)
        .filter(LabValue.patient_id == patient.id)
        .order_by(LabValue.created_at.desc())
        .all()
    )
    monitoring = (
        db.query(MonitoringRecord)
        .filter(MonitoringRecord.patient_id == patient.id)
        .order_by(MonitoringRecord.recorded_at.desc())
        .all()
    )

    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["Record Type", "Name / Title", "Value", "Unit", "Date / Timestamp", "Status / Severity", "Notes"])
    for lv in labs:
        writer.writerow([
            "lab_value",
            lv.test_name,
            lv.value,
            lv.unit,
            lv.measured_date,
            "verified" if lv.verified_by_user else "pending_verification",
            lv.verification_note,
        ])
    for m in monitoring:
        writer.writerow([
            f"monitoring_{m.record_type}",
            m.title,
            m.numeric_value if m.numeric_value is not None else "",
            m.unit,
            m.recorded_at.isoformat() if m.recorded_at else "",
            m.severity,
            m.details,
        ])

    log_audit(db, "csv_export_generated", user=user, resource=f"patients:{patient.id}", request=request)
    return Response(
        content=buf.getvalue(),
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="JAUVI_Records_{patient.id}.csv"'},
    )


@router.get("/system-summary")
def get_system_summary(user: User = Depends(require_roles(RESEARCH_ROLES)), db: Session = Depends(get_db)):
    return {
        "counts": {
            "users": db.query(func.count(User.id)).scalar() or 0,
            "patients": db.query(func.count(PatientProfile.id)).scalar() or 0,
            "medical_reports": db.query(func.count(MedicalReport.id)).scalar() or 0,
            "camera_observations": db.query(func.count(CameraObservation.id)).scalar() or 0,
            "assessments": db.query(func.count(Assessment.id)).scalar() or 0,
            "monitoring_records": db.query(func.count(MonitoringRecord.id)).scalar() or 0,
            "audit_logs": db.query(func.count(AuditLog.id)).scalar() or 0,
        },
        "environment": settings.ENV,
        "database_backend": "SQLite (local dev)" if settings.DATABASE_URL.startswith("sqlite") else "PostgreSQL",
        "ocr_capabilities": engine_capabilities(),
        "privacy_notice": "Aligned in design with data minimization, explicit consent, RBAC, and audit trails inspired by India's DPDP Act principles. Formal legal compliance audit is NOT yet claimed.",
        "checked_at": datetime.now(timezone.utc).isoformat(),
    }


@router.get("/users")
def list_users(user: User = Depends(require_roles(ADMIN_ROLES)), db: Session = Depends(get_db)):
    users = db.query(User).order_by(User.created_at.desc()).all()
    roles = db.query(Role).order_by(Role.id.asc()).all()
    return {
        "users": [
            {
                "id": u.id,
                "email": u.email,
                "full_name": u.full_name,
                "role": u.role.name if u.role else "",
                "role_display_name": u.role.display_name if u.role else "",
                "is_active": bool(u.is_active),
                "is_demo": bool(u.is_demo),
                "preferred_language": u.preferred_language,
                "last_login_at": u.last_login_at.isoformat() if u.last_login_at else None,
            }
            for u in users
        ],
        "roles": [{"name": r.name, "display_name": r.display_name, "is_professional": bool(r.is_professional)} for r in roles],
    }


@router.patch("/users/{target_user_id}")
def update_user_role(
    target_user_id: int,
    payload: AdminRoleUpdateRequest,
    request: Request,
    admin: User = Depends(require_roles(ADMIN_ROLES)),
    db: Session = Depends(get_db),
):
    target = db.query(User).filter(User.id == target_user_id).first()
    if not target:
        raise HTTPException(status_code=404, detail="User not found.")
    role = db.query(Role).filter(Role.name == payload.role.strip().lower()).first()
    if not role:
        raise HTTPException(status_code=400, detail="Invalid role name.")
    target.role_id = role.id
    if payload.is_active is not None:
        if target.id == admin.id and not payload.is_active:
            raise HTTPException(status_code=400, detail="Administrators cannot deactivate themselves.")
        target.is_active = payload.is_active
    db.commit()
    log_audit(
        db,
        "admin_user_role_updated",
        user=admin,
        resource=f"users:{target.id}",
        details={"new_role": role.name, "is_active": target.is_active},
        request=request,
    )
    return {"message": f"Updated {target.email} to role '{role.display_name}'."}


@router.get("/audit-logs")
def get_audit_logs(limit: int = 50, user: User = Depends(require_roles(ADMIN_ROLES)), db: Session = Depends(get_db)):
    rows = db.query(AuditLog).order_by(AuditLog.created_at.desc()).limit(min(limit, 200)).all()
    return {
        "logs": [
            {
                "id": l.id,
                "actor_email": l.actor_email,
                "action": l.action,
                "resource": l.resource,
                "status": l.status,
                "details": l.details or {},
                "ip_address": l.ip_address,
                "created_at": l.created_at.isoformat() if l.created_at else None,
            }
            for l in rows
        ]
    }


@router.get("/datasets")
def get_datasets_metadata(user: User = Depends(require_roles(RESEARCH_ROLES)), db: Session = Depends(get_db)):
    rows = db.query(ResearchMetadata).filter(ResearchMetadata.category == "dataset").all()
    return {
        "datasets": [
            {
                "code": d.code,
                "title": d.title,
                "source_org": d.source_org,
                "year_or_date": d.year_or_date,
                "population": d.population,
                "license_or_access": d.license_or_access,
                "limitations": d.limitations,
            }
            for d in rows
        ]
    }
