"""Module 7: Patient Monitoring, Timeline, Appointments, Notifications & Clinician Acknowledgement."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Appointment, Assessment, LabValue, MonitoringRecord, Notification, User
from ..schemas import (
    AppointmentCreateRequest,
    AppointmentStatusRequest,
    MonitoringAcknowledgeRequest,
    MonitoringRecordRequest,
)
from ..security import CLINICIAN_ROLES, get_current_user, log_audit, require_roles
from .patients import get_authorized_patient

router = APIRouter(prefix="/api/monitoring", tags=["Module 7: Monitoring & Early Warning"])


@router.get("/patient/{patient_id}")
def get_patient_monitoring(patient_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    get_authorized_patient(db, user, patient_id)
    records = (
        db.query(MonitoringRecord)
        .filter(MonitoringRecord.patient_id == patient_id)
        .order_by(MonitoringRecord.recorded_at.desc())
        .all()
    )
    appointments = (
        db.query(Appointment)
        .filter(Appointment.patient_id == patient_id)
        .order_by(Appointment.scheduled_for.asc())
        .all()
    )
    labs = (
        db.query(LabValue)
        .filter(LabValue.patient_id == patient_id, LabValue.test_name == "Total Bilirubin")
        .order_by(LabValue.created_at.asc())
        .all()
    )
    assessments = (
        db.query(Assessment)
        .filter(Assessment.patient_id == patient_id)
        .order_by(Assessment.created_at.desc())
        .limit(10)
        .all()
    )

    # Trend series combining recorded bilirubin measurements and lab values (strictly factual, no auto-improvement claim)
    trend_points = []
    for r in reversed(records):
        if r.record_type == "bilirubin" and r.numeric_value is not None:
            trend_points.append({
                "date": r.recorded_at.strftime("%Y-%m-%d %H:%M") if r.recorded_at else "",
                "bilirubin": float(r.numeric_value),
                "unit": r.unit or "mg/dL",
                "source": r.title,
            })
    if not trend_points:
        for lv in labs:
            if lv.value is not None:
                trend_points.append({
                    "date": lv.measured_date or (lv.created_at.strftime("%Y-%m-%d") if lv.created_at else ""),
                    "bilirubin": float(lv.value),
                    "unit": lv.unit or "mg/dL",
                    "source": "Lab Report",
                })

    return {
        "records": [
            {
                "id": r.id,
                "record_type": r.record_type,
                "title": r.title,
                "severity": r.severity,
                "numeric_value": r.numeric_value,
                "unit": r.unit,
                "details": r.details,
                "acknowledged_by_clinician": bool(r.acknowledged_by_clinician),
                "clinician_note": r.clinician_note,
                "recorded_at": r.recorded_at.isoformat() if r.recorded_at else None,
            }
            for r in records
        ],
        "appointments": [
            {
                "id": a.id,
                "title": a.title,
                "provider_name": a.provider_name,
                "location": a.location,
                "scheduled_for": a.scheduled_for.isoformat() if a.scheduled_for else None,
                "status": a.status,
                "reminder_enabled": bool(a.reminder_enabled),
                "notes": a.notes,
            }
            for a in appointments
        ],
        "bilirubin_trend": trend_points,
        "assessment_history": [
            {
                "id": a.id,
                "support_tier": a.support_tier,
                "reliability_score": a.reliability_score,
                "reliability_status": a.reliability_status,
                "uncertainty_level": a.uncertainty_level,
                "created_at": a.created_at.isoformat() if a.created_at else None,
            }
            for a in assessments
        ],
        "trend_note": (
            "Charts display recorded values chronologically. JAUVI HEALTH does NOT automatically claim "
            "clinical improvement or worsening without physician review and sufficient serial data."
        ),
    }


_SEV_RANK = {"info": 0, "mild": 1, "moderate": 2, "urgent": 3}


def _auto_bilirubin_severity(value: float, patient_group: str) -> str:
    if patient_group == "newborn":
        if value > 15.0:
            return "urgent"
        if value > 12.0:
            return "moderate"
        if value > 8.0:
            return "mild"
        return "info"
    if value > 5.0:
        return "urgent"
    if value > 2.5:
        return "moderate"
    if value > 1.2:
        return "mild"
    return "info"


@router.post("/records", status_code=status.HTTP_201_CREATED)
def add_monitoring_record(payload: MonitoringRecordRequest, request: Request, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    patient = get_authorized_patient(db, user, payload.patient_id)
    chosen_severity = payload.severity if payload.severity in _SEV_RANK else "info"
    if payload.record_type == "bilirubin" and payload.numeric_value is not None:
        suggested = _auto_bilirubin_severity(float(payload.numeric_value), patient.patient_group)
        if _SEV_RANK[suggested] > _SEV_RANK[chosen_severity]:
            chosen_severity = suggested
    rec = MonitoringRecord(
        patient_id=patient.id,
        recorded_by_id=user.id,
        record_type=payload.record_type,
        title=payload.title.strip(),
        severity=chosen_severity,
        numeric_value=payload.numeric_value,
        unit=payload.unit.strip()[:30],
        details=payload.details.strip(),
    )
    db.add(rec)
    if rec.severity == "urgent":
        db.add(Notification(
            user_id=patient.owner_id,
            title=f"Urgent Symptom Logged: {rec.title}",
            message="An urgent monitoring entry was logged. Please contact a healthcare professional promptly rather than waiting for app alerts.",
            level="urgent",
            category="reminder",
            link_route="monitoring",
        ))
    db.commit()
    db.refresh(rec)
    log_audit(db, "monitoring_record_added", user=user, resource=f"monitoring:{rec.id}", request=request)
    return {"id": rec.id, "message": "Monitoring entry recorded."}


@router.post("/records/{record_id}/acknowledge")
def acknowledge_monitoring_record(
    record_id: int,
    payload: MonitoringAcknowledgeRequest,
    request: Request,
    user: User = Depends(require_roles(CLINICIAN_ROLES)),
    db: Session = Depends(get_db),
):
    rec = db.query(MonitoringRecord).filter(MonitoringRecord.id == record_id).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Monitoring record not found.")
    rec.acknowledged_by_clinician = True
    rec.clinician_note = payload.clinician_note.strip()
    db.commit()
    log_audit(db, "monitoring_clinician_ack", user=user, resource=f"monitoring:{rec.id}", request=request)
    return {"message": "Monitoring entry acknowledged by clinician."}


@router.post("/appointments", status_code=status.HTTP_201_CREATED)
def create_appointment(payload: AppointmentCreateRequest, request: Request, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    patient = get_authorized_patient(db, user, payload.patient_id)
    appt = Appointment(
        patient_id=patient.id,
        created_by_id=user.id,
        title=payload.title.strip(),
        provider_name=payload.provider_name.strip(),
        location=payload.location.strip(),
        scheduled_for=payload.scheduled_for,
        reminder_enabled=payload.reminder_enabled,
        notes=payload.notes.strip(),
    )
    db.add(appt)
    db.add(Notification(
        user_id=patient.owner_id,
        title="Appointment Scheduled",
        message=f"Reminder saved for '{appt.title}' on {appt.scheduled_for.strftime('%Y-%m-%d %H:%M')}.",
        level="info",
        category="reminder",
        link_route="monitoring",
    ))
    db.commit()
    db.refresh(appt)
    log_audit(db, "appointment_created", user=user, resource=f"appointments:{appt.id}", request=request)
    return {"id": appt.id, "message": "Appointment saved."}


@router.patch("/appointments/{appointment_id}")
def update_appointment_status(
    appointment_id: int,
    payload: AppointmentStatusRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    appt = db.query(Appointment).filter(Appointment.id == appointment_id).first()
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found.")
    get_authorized_patient(db, user, appt.patient_id)
    if payload.status not in {"scheduled", "completed", "cancelled"}:
        raise HTTPException(status_code=400, detail="Status must be scheduled, completed, or cancelled.")
    appt.status = payload.status
    db.commit()
    return {"message": f"Appointment marked as {payload.status}."}


@router.get("/notifications")
def list_notifications(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = (
        db.query(Notification)
        .filter(Notification.user_id == user.id)
        .order_by(Notification.created_at.desc())
        .limit(25)
        .all()
    )
    return {
        "notifications": [
            {
                "id": n.id,
                "title": n.title,
                "message": n.message,
                "level": n.level,
                "category": n.category,
                "is_read": bool(n.is_read),
                "link_route": n.link_route,
                "created_at": n.created_at.isoformat() if n.created_at else None,
            }
            for n in rows
        ],
        "unread_count": sum(1 for n in rows if not n.is_read),
    }


@router.post("/notifications/mark-read")
def mark_all_notifications_read(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    db.query(Notification).filter(Notification.user_id == user.id, Notification.is_read.is_(False)).update({"is_read": True})
    db.commit()
    return {"message": "All notifications marked as read."}
