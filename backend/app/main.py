"""JAUVI HEALTH — FastAPI Application Entrypoint (Ten Integrated Modules)."""
from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import func
from sqlalchemy.orm import Session

from .config import settings
from .database import Base, SessionLocal, engine, get_db
from .models import Appointment, Assessment, CameraObservation, MedicalReport, MonitoringRecord, Notification, PatientProfile, User
from .routers import admin, assessments, assistant, auth, camera, info, monitoring, patients, reports, research
from .security import get_current_user
from .seed import seed_database


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="JAUVI HEALTH API",
    description=(
        "Accessible, Explainable and Uncertainty-Aware Multimodal Jaundice Health-Support Platform. "
        "NOTE: Research & healthcare-support prototype — NOT a validated diagnostic medical device."
    ),
    version=settings.APP_VERSION,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "camera=(self), microphone=(self)"
    return response


@app.exception_handler(Exception)
async def safe_global_exception_handler(_request: Request, exc: Exception):
    if settings.ENV.lower() == "production":
        return JSONResponse(status_code=500, content={"detail": "An unexpected server error occurred."})
    return JSONResponse(status_code=500, content={"detail": f"Server error: {type(exc).__name__}"})


@app.get("/api/health", tags=["System"])
def health_check():
    return {
        "status": "ok",
        "application": settings.APP_NAME,
        "tagline": settings.APP_TAGLINE,
        "version": settings.APP_VERSION,
        "disclaimer": "Healthcare-support and research platform — NOT a diagnostic medical device.",
    }


@app.get("/api/dashboard/summary", tags=["Dashboard"])
def dashboard_summary(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    role_name = user.role.name if user.role else ""
    p_query = db.query(PatientProfile)
    if role_name not in {"doctor", "nurse", "admin"}:
        p_query = p_query.filter(PatientProfile.owner_id == user.id)
    patient_list = p_query.order_by(PatientProfile.updated_at.desc()).all()
    p_ids = [p.id for p in patient_list]

    counts = {"patients": len(p_ids), "reports": 0, "camera_checks": 0, "assessments": 0, "upcoming_appointments": 0}
    recent_assessments = []
    recent_monitoring = []
    upcoming_appts = []

    if p_ids:
        counts["reports"] = db.query(func.count(MedicalReport.id)).filter(MedicalReport.patient_id.in_(p_ids)).scalar() or 0
        counts["camera_checks"] = db.query(func.count(CameraObservation.id)).filter(CameraObservation.patient_id.in_(p_ids)).scalar() or 0
        counts["assessments"] = db.query(func.count(Assessment.id)).filter(Assessment.patient_id.in_(p_ids)).scalar() or 0
        counts["upcoming_appointments"] = (
            db.query(func.count(Appointment.id))
            .filter(Appointment.patient_id.in_(p_ids), Appointment.status == "scheduled")
            .scalar() or 0
        )

        a_rows = (
            db.query(Assessment)
            .filter(Assessment.patient_id.in_(p_ids))
            .order_by(Assessment.created_at.desc())
            .limit(4)
            .all()
        )
        p_names = {p.id: p.display_name for p in patient_list}
        recent_assessments = [
            {
                "id": a.id,
                "patient_id": a.patient_id,
                "patient_name": p_names.get(a.patient_id, ""),
                "workflow_type": a.workflow_type,
                "support_tier": a.support_tier,
                "reliability_score": a.reliability_score,
                "reliability_status": a.reliability_status,
                "uncertainty_level": a.uncertainty_level,
                "created_at": a.created_at.isoformat() if a.created_at else None,
            }
            for a in a_rows
        ]
        m_rows = (
            db.query(MonitoringRecord)
            .filter(MonitoringRecord.patient_id.in_(p_ids))
            .order_by(MonitoringRecord.recorded_at.desc())
            .limit(5)
            .all()
        )
        recent_monitoring = [
            {
                "id": m.id,
                "patient_name": p_names.get(m.patient_id, ""),
                "title": m.title,
                "severity": m.severity,
                "record_type": m.record_type,
                "numeric_value": m.numeric_value,
                "unit": m.unit,
                "recorded_at": m.recorded_at.isoformat() if m.recorded_at else None,
            }
            for m in m_rows
        ]
        ap_rows = (
            db.query(Appointment)
            .filter(Appointment.patient_id.in_(p_ids), Appointment.status == "scheduled")
            .order_by(Appointment.scheduled_for.asc())
            .limit(3)
            .all()
        )
        upcoming_appts = [
            {
                "id": ap.id,
                "patient_name": p_names.get(ap.patient_id, ""),
                "title": ap.title,
                "provider_name": ap.provider_name,
                "scheduled_for": ap.scheduled_for.isoformat() if ap.scheduled_for else None,
            }
            for ap in ap_rows
        ]

    unread_notifications = (
        db.query(func.count(Notification.id))
        .filter(Notification.user_id == user.id, Notification.is_read.is_(False))
        .scalar() or 0
    )

    return {
        "counts": counts,
        "unread_notifications": unread_notifications,
        "patient_summaries": [
            {
                "id": p.id,
                "display_name": p.display_name,
                "patient_group": p.patient_group,
                "is_demo": bool(p.is_demo),
                "age_years": p.age_years,
                "age_hours": p.age_hours,
            }
            for p in patient_list[:5]
        ],
        "recent_assessments": recent_assessments,
        "recent_monitoring": recent_monitoring,
        "upcoming_appointments": upcoming_appts,
    }


# Register all 10 integrated modules
app.include_router(auth.router)
app.include_router(info.router)
app.include_router(patients.router)
app.include_router(camera.router)
app.include_router(reports.router)
app.include_router(assessments.router)
app.include_router(monitoring.router)
app.include_router(assistant.router)
app.include_router(research.router)
app.include_router(admin.router)
