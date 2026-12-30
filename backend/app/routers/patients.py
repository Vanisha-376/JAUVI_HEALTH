"""Module 3: Patient & Family Profiles (separate Adult, Child, and Newborn workflows)."""
from __future__ import annotations

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import PatientProfile, User
from ..schemas import PatientCreateRequest, PatientUpdateRequest
from ..security import can_access_patient, get_current_user, log_audit

router = APIRouter(prefix="/api/patients", tags=["Module 3: Patient & Family Profiles"])


def _compute_age_hours(birth_dt: datetime | None, explicit_hours: float | None) -> float | None:
    if explicit_hours is not None:
        return round(float(explicit_hours), 1)
    if birth_dt is not None:
        dt = birth_dt if birth_dt.tzinfo else birth_dt.replace(tzinfo=timezone.utc)
        delta = (datetime.now(timezone.utc) - dt).total_seconds() / 3600.0
        return round(max(0.0, delta), 1)
    return None


def compute_profile_completeness(p: PatientProfile) -> float:
    if p.patient_group == "newborn":
        checks = [
            p.age_hours is not None or p.birth_datetime is not None,
            p.gestational_age_weeks is not None,
            p.birth_weight_grams is not None,
            bool(p.feeding_type),
            p.previous_bilirubin_mg_dl is not None,
        ]
    elif p.patient_group == "child":
        checks = [
            p.age_years is not None,
            bool(p.caregiver_name),
            bool(p.current_symptoms) or bool(p.medical_history),
        ]
    else:
        checks = [
            p.age_years is not None,
            bool(p.medical_history) or bool(p.known_conditions),
            bool(p.current_symptoms),
            p.sex != "prefer_not_to_say",
        ]
    return round(sum(1 for c in checks if c) / max(len(checks), 1), 2)


def serialize_patient(p: PatientProfile) -> dict:
    age_h = _compute_age_hours(p.birth_datetime, p.age_hours) if p.patient_group == "newborn" else None
    return {
        "id": p.id,
        "owner_id": p.owner_id,
        "display_name": p.display_name,
        "patient_group": p.patient_group,
        "relationship_to_user": p.relationship_to_user,
        "sex": p.sex,
        "is_demo": bool(p.is_demo),
        "age_years": p.age_years,
        "medical_history": p.medical_history,
        "current_symptoms": p.current_symptoms or [],
        "known_conditions": p.known_conditions or [],
        "medications": p.medications,
        "caregiver_name": p.caregiver_name,
        "caregiver_contact": p.caregiver_contact,
        "previous_notes": p.previous_notes,
        "birth_datetime": p.birth_datetime.isoformat() if p.birth_datetime else None,
        "age_hours": age_h,
        "gestational_age_weeks": p.gestational_age_weeks,
        "birth_weight_grams": p.birth_weight_grams,
        "current_weight_grams": p.current_weight_grams,
        "feeding_type": p.feeding_type,
        "newborn_risk_factors": p.newborn_risk_factors or [],
        "previous_bilirubin_mg_dl": p.previous_bilirubin_mg_dl,
        "phototherapy_history": bool(p.phototherapy_history),
        "phototherapy_notes": p.phototherapy_notes,
        "skin_tone_group": p.skin_tone_group,
        "completeness": compute_profile_completeness(p),
        "created_at": p.created_at.isoformat() if p.created_at else None,
        "updated_at": p.updated_at.isoformat() if p.updated_at else None,
    }


def get_authorized_patient(db: Session, user: User, patient_id: int) -> PatientProfile:
    p = db.query(PatientProfile).filter(PatientProfile.id == patient_id).first()
    if not p:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patient profile not found.")
    if not can_access_patient(user, p.owner_id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You do not have access to this patient profile.")
    return p


@router.get("")
def list_patients(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    role_name = user.role.name if user.role else ""
    q = db.query(PatientProfile)
    if role_name not in {"doctor", "nurse", "admin"}:
        q = q.filter(PatientProfile.owner_id == user.id)
    patients = q.order_by(PatientProfile.updated_at.desc()).all()
    return {"patients": [serialize_patient(p) for p in patients]}


@router.post("", status_code=status.HTTP_201_CREATED)
def create_patient(payload: PatientCreateRequest, request: Request, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    group = payload.patient_group.lower().strip()
    if group not in {"adult", "child", "newborn"}:
        raise HTTPException(status_code=400, detail="patient_group must be 'adult', 'child', or 'newborn'.")

    # Validate group-appropriate data minimization
    p = PatientProfile(
        owner_id=user.id,
        display_name=payload.display_name.strip(),
        patient_group=group,
        relationship_to_user=payload.relationship_to_user,
        sex=payload.sex,
        skin_tone_group=payload.skin_tone_group,
    )
    if group == "newborn":
        p.birth_datetime = payload.birth_datetime
        p.age_hours = _compute_age_hours(payload.birth_datetime, payload.age_hours)
        p.gestational_age_weeks = payload.gestational_age_weeks
        p.birth_weight_grams = payload.birth_weight_grams
        p.current_weight_grams = payload.current_weight_grams
        p.feeding_type = payload.feeding_type
        p.newborn_risk_factors = payload.newborn_risk_factors
        p.previous_bilirubin_mg_dl = payload.previous_bilirubin_mg_dl
        p.phototherapy_history = payload.phototherapy_history
        p.phototherapy_notes = payload.phototherapy_notes
        p.caregiver_name = payload.caregiver_name
        p.caregiver_contact = payload.caregiver_contact
        p.current_symptoms = payload.current_symptoms
    elif group == "child":
        p.age_years = payload.age_years
        p.medical_history = payload.medical_history
        p.current_symptoms = payload.current_symptoms
        p.caregiver_name = payload.caregiver_name
        p.caregiver_contact = payload.caregiver_contact
        p.previous_notes = payload.previous_notes
    else:
        p.age_years = payload.age_years
        p.medical_history = payload.medical_history
        p.current_symptoms = payload.current_symptoms
        p.known_conditions = payload.known_conditions
        p.medications = payload.medications
        p.previous_notes = payload.previous_notes

    db.add(p)
    db.commit()
    db.refresh(p)
    log_audit(db, "patient_created", user=user, resource=f"patients:{p.id}", details={"group": group}, request=request)
    return {"patient": serialize_patient(p)}


@router.get("/{patient_id}")
def get_patient(patient_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    p = get_authorized_patient(db, user, patient_id)
    return {"patient": serialize_patient(p)}


@router.put("/{patient_id}")
def update_patient(patient_id: int, payload: PatientUpdateRequest, request: Request, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    p = get_authorized_patient(db, user, patient_id)
    data = payload.model_dump(exclude_unset=True)
    for field in [
        "display_name", "relationship_to_user", "sex", "age_years", "medical_history",
        "current_symptoms", "known_conditions", "medications", "caregiver_name",
        "caregiver_contact", "previous_notes", "birth_datetime", "age_hours",
        "gestational_age_weeks", "birth_weight_grams", "current_weight_grams",
        "feeding_type", "newborn_risk_factors", "previous_bilirubin_mg_dl",
        "phototherapy_history", "phototherapy_notes", "skin_tone_group",
    ]:
        if field in data:
            setattr(p, field, data[field])
    if p.patient_group == "newborn":
        p.age_hours = _compute_age_hours(p.birth_datetime, p.age_hours)
    db.commit()
    db.refresh(p)
    log_audit(db, "patient_updated", user=user, resource=f"patients:{p.id}", request=request)
    return {"patient": serialize_patient(p)}


@router.delete("/{patient_id}")
def delete_patient(patient_id: int, request: Request, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    p = get_authorized_patient(db, user, patient_id)
    db.delete(p)
    db.commit()
    log_audit(db, "patient_deleted", user=user, resource=f"patients:{patient_id}", request=request)
    return {"message": "Patient profile and linked records deleted."}
