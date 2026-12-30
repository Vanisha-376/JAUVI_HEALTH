"""Module 1: Smart Access, Authentication, Sessions, Preferences, Privacy & DPDP Controls."""
from __future__ import annotations

import hashlib
import hmac
import logging
import secrets
import smtplib
import ssl
from datetime import datetime, timedelta, timezone
from email.message import EmailMessage

from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials
from sqlalchemy.orm import Session

from ..config import settings
from ..database import get_db
from ..models import EmailLoginCode, Notification, Role, User, UserSession
from ..schemas import (
    LoginCodeRequest,
    LoginCodeVerifyRequest,
    LoginRequest,
    PasswordResetConfirmRequest,
    PasswordResetRequest,
    ProfileUpdateRequest,
    RegisterRequest,
)
from ..security import (
    PUBLIC_REGISTRATION_ROLES,
    bearer_scheme,
    create_access_token,
    decode_token,
    get_current_user,
    hash_password,
    hash_token,
    log_audit,
    verify_password,
)

router = APIRouter(prefix="/api/auth", tags=["Module 1: Smart Access & Auth"])
logger = logging.getLogger(__name__)


def _hash_login_code(code: str) -> str:
    return hmac.new(settings.SECRET_KEY.encode("utf-8"), code.encode("ascii"), hashlib.sha256).hexdigest()


def _send_auth_code(email: str, code: str, purpose: str, ttl_minutes: int | None = None) -> None:
    if not settings.SMTP_HOST or not settings.SMTP_FROM_EMAIL or not settings.SMTP_STARTTLS:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Email verification is not configured. Contact the administrator.",
        )

    message = EmailMessage()
    message["Subject"] = f"JAUVI HEALTH {purpose} code"
    message["From"] = settings.SMTP_FROM_EMAIL
    message["To"] = email
    message.set_content(
        f"Your JAUVI HEALTH {purpose.lower()} code is {code}.\n"
        f"It expires in {ttl_minutes or settings.LOGIN_CODE_TTL_MINUTES} minutes. "
        "If you did not request this code, you can ignore this email."
    )

    try:
        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=10) as smtp:
            smtp.ehlo()
            smtp.starttls(context=ssl.create_default_context())
            smtp.ehlo()
            if settings.SMTP_USERNAME:
                smtp.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD)
            smtp.send_message(message)
    except (OSError, smtplib.SMTPException) as exc:
        logger.exception("Could not send JAUVI HEALTH %s code.", purpose.lower())
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Could not send the verification email. Please try again later.",
        ) from exc


def serialize_user(user: User) -> dict:
    return {
        "id": user.id,
        "email": user.email,
        "full_name": user.full_name,
        "role": user.role.name if user.role else "general_user",
        "role_display_name": user.role.display_name if user.role else "General User",
        "is_professional": bool(user.role.is_professional) if user.role else False,
        "is_demo": bool(user.is_demo),
        "ui_mode": user.ui_mode,
        "preferred_language": user.preferred_language,
        "notifications_enabled": user.notifications_enabled,
        "email_alerts": user.email_alerts,
        "reminder_alerts": user.reminder_alerts,
        "high_contrast": user.high_contrast,
        "consent_accepted": user.consent_accepted,
        "consent_timestamp": user.consent_timestamp.isoformat() if user.consent_timestamp else None,
        "data_processing_opt_in": user.data_processing_opt_in,
        "last_login_at": user.last_login_at.isoformat() if user.last_login_at else None,
        "created_at": user.created_at.isoformat() if user.created_at else None,
    }


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, request: Request, db: Session = Depends(get_db)):
    requested_role = payload.role.strip().lower()
    # STRICT RBAC: Never grant professional/admin privileges via public registration!
    if requested_role not in PUBLIC_REGISTRATION_ROLES:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Self-registration only allows General User, Patient, or Parent/Caregiver roles. Professional accounts require administrator approval.",
        )
    if not payload.consent_accepted:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please review and accept the medical disclaimer and privacy notice to create an account.",
        )
    if db.query(User).filter(User.email == payload.email).first():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="An account with this email already exists.")

    role = db.query(Role).filter(Role.name == requested_role).first()
    if not role:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Role configuration missing.")

    lang = payload.preferred_language if payload.preferred_language in {"en", "ta", "hi"} else "en"
    user = User(
        email=payload.email,
        full_name=payload.full_name.strip(),
        password_hash=hash_password(payload.password),
        role_id=role.id,
        ui_mode="simple",
        preferred_language=lang,
        consent_accepted=True,
        consent_timestamp=datetime.now(timezone.utc),
        data_processing_opt_in=True,
        last_login_at=datetime.now(timezone.utc),
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    db.add(Notification(
        user_id=user.id,
        title="Welcome to JAUVI HEALTH",
        message="Start by creating an age-appropriate profile in My Health (Adult, Child, or Newborn). Remember: JAUVI HEALTH does not diagnose medical conditions.",
        level="info",
        category="general",
        link_route="patients",
    ))
    db.commit()

    token, _, expires = create_access_token(user, db, request.headers.get("user-agent", ""))
    log_audit(db, "user_register", user=user, resource="users", details={"role": requested_role}, request=request)
    return {"access_token": token, "expires_at": expires.isoformat(), "user": serialize_user(user)}


@router.post("/login-code/request")
def request_login_code(payload: LoginCodeRequest, request: Request, db: Session = Depends(get_db)):
    if settings.ENV.lower() == "production" and (
        not settings.SMTP_HOST or not settings.SMTP_FROM_EMAIL or not settings.SMTP_STARTTLS
    ):
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Email verification is not configured. Contact the administrator.",
        )

    message = "If an eligible account matches this email, a sign-in code has been sent."
    user = (
        db.query(User)
        .join(Role)
        .filter(
            User.email == payload.email,
            User.is_active.is_(True),
            Role.name.in_(PUBLIC_REGISTRATION_ROLES),
        )
        .first()
    )
    if not user:
        log_audit(
            db,
            "email_login_code_requested",
            actor_email=payload.email,
            resource="auth",
            request=request,
        )
        return {"message": message}

    now = datetime.now(timezone.utc)
    window_start = now - timedelta(minutes=15)
    recent_requests = (
        db.query(EmailLoginCode)
        .filter(EmailLoginCode.user_id == user.id, EmailLoginCode.created_at >= window_start)
        .count()
    )
    if recent_requests >= 3:
        return {"message": message}

    raw_code = f"{secrets.randbelow(1_000_000):06d}"
    code = EmailLoginCode(
        user_id=user.id,
        code_hash=_hash_login_code(raw_code),
        expires_at=now + timedelta(minutes=settings.LOGIN_CODE_TTL_MINUTES),
    )
    db.add(code)
    db.commit()
    db.refresh(code)

    if settings.ENV.lower() == "production":
        try:
            _send_auth_code(user.email, raw_code, "Sign-in")
        except HTTPException:
            code.consumed_at = datetime.now(timezone.utc)
            db.commit()
            raise

    log_audit(db, "email_login_code_requested", user=user, resource="auth", request=request)
    response = {"message": message}
    if settings.ENV.lower() != "production":
        response["demo_code"] = raw_code
    return response


@router.post("/login-code/verify")
def verify_login_code(
    payload: LoginCodeVerifyRequest,
    request: Request,
    db: Session = Depends(get_db),
):
    user = (
        db.query(User)
        .join(Role)
        .filter(
            User.email == payload.email,
            User.is_active.is_(True),
            Role.name.in_(PUBLIC_REGISTRATION_ROLES),
        )
        .first()
    )
    now = datetime.now(timezone.utc)
    code = None
    if user:
        code = (
            db.query(EmailLoginCode)
            .filter(
                EmailLoginCode.user_id == user.id,
                EmailLoginCode.consumed_at.is_(None),
                EmailLoginCode.expires_at > now,
                EmailLoginCode.attempts < 5,
            )
            .order_by(EmailLoginCode.created_at.desc())
            .first()
        )

    if not user or not code or not hmac.compare_digest(code.code_hash, _hash_login_code(payload.code)):
        if code:
            code.attempts += 1
            db.commit()
        log_audit(
            db,
            "email_login_code_failed",
            actor_email=payload.email,
            resource="auth",
            status_label="failure",
            request=request,
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired sign-in code. Request a new code and try again.",
        )

    code.consumed_at = now
    user.last_login_at = now
    db.commit()
    token, _, expires = create_access_token(user, db, request.headers.get("user-agent", ""))
    log_audit(db, "user_login", user=user, resource="auth", request=request)
    return {"access_token": token, "expires_at": expires.isoformat(), "user": serialize_user(user)}


@router.post("/demo-login")
def demo_email_login(payload: LoginCodeRequest, request: Request, db: Session = Depends(get_db)):
    if settings.ENV.lower() != "development" or not settings.DEMO_EMAIL_LOGIN_ENABLED:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Email-only demo login is available only when explicitly enabled in local development.",
        )

    user = (
        db.query(User)
        .join(Role)
        .filter(
            User.is_demo.is_(True),
            User.is_active.is_(True),
            Role.name == "patient",
        )
        .order_by(User.id)
        .first()
    )
    if not user:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="No seeded synthetic patient demo account is available.",
        )

    user.last_login_at = datetime.now(timezone.utc)
    db.commit()
    token, _, expires = create_access_token(user, db, request.headers.get("user-agent", ""))
    log_audit(
        db,
        "demo_email_login",
        user=user,
        resource="auth",
        details={"mode": "shared_synthetic_demo"},
        request=request,
    )
    return {
        "access_token": token,
        "expires_at": expires.isoformat(),
        "user": serialize_user(user),
        "message": "Using a shared synthetic demo account. The email entered was not verified or stored.",
    }


@router.post("/login")
def login(payload: LoginRequest, request: Request, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email).first()
    role_name = user.role.name if user and user.role else "general_user"
    credentials_valid = bool(
        user
        and verify_password(payload.password, user.password_hash)
        and (payload.login_type != "admin" or role_name == "admin")
    )

    if not credentials_valid:
        log_audit(
            db,
            "user_login_failed",
            actor_email=payload.email,
            resource="auth",
            status_label="failure",
            request=request,
        )
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password.")
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="This account has been deactivated by an administrator.")

    user.last_login_at = datetime.now(timezone.utc)
    db.commit()

    token, _, expires = create_access_token(user, db, request.headers.get("user-agent", ""))
    log_audit(db, "user_login", user=user, resource="auth", request=request)
    return {"access_token": token, "expires_at": expires.isoformat(), "user": serialize_user(user)}


@router.post("/logout")
def logout(
    request: Request,
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if credentials and credentials.credentials:
        decoded = decode_token(credentials.credentials)
        jti = decoded.get("jti")
        if jti:
            sess = db.query(UserSession).filter(UserSession.token_jti == jti, UserSession.user_id == user.id).first()
            if sess:
                sess.is_revoked = True
                db.commit()
    log_audit(db, "user_logout", user=user, resource="auth", request=request)
    return {"message": "Signed out securely."}


@router.post("/password-reset/request")
def request_password_reset(payload: PasswordResetRequest, request: Request, db: Session = Depends(get_db)):
    if settings.ENV.lower() == "production" and (
        not settings.SMTP_HOST or not settings.SMTP_FROM_EMAIL or not settings.SMTP_STARTTLS
    ):
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Email recovery is not configured. Contact the administrator.",
        )

    user = db.query(User).filter(User.email == payload.email).first()
    if not user:
        return {"message": "If an account matches this email, recovery instructions have been generated."}

    raw_token = secrets.token_hex(4).upper()  # 8-char recovery code
    user.reset_token_hash = hash_token(raw_token)
    user.reset_token_expires = datetime.now(timezone.utc) + timedelta(minutes=20)
    db.commit()
    if settings.ENV.lower() == "production":
        try:
            _send_auth_code(user.email, raw_token, "Password recovery", ttl_minutes=20)
        except HTTPException:
            user.reset_token_hash = None
            user.reset_token_expires = None
            db.commit()
            raise

    log_audit(db, "password_reset_requested", user=user, resource="auth", request=request)
    response = {"message": "If an account matches this email, recovery instructions have been generated."}
    if settings.ENV.lower() != "production":
        response["demo_recovery_code"] = raw_token
    return response


@router.post("/password-reset/confirm")
def confirm_password_reset(payload: PasswordResetConfirmRequest, request: Request, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email).first()
    if not user or not user.reset_token_hash or not user.reset_token_expires:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid or expired recovery code.")
    if user.reset_token_expires.replace(tzinfo=timezone.utc) < datetime.now(timezone.utc):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Recovery code has expired. Please request a new one.")
    if not hmac.compare_digest(user.reset_token_hash, hash_token(payload.reset_token.strip().upper())):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Recovery code does not match.")

    user.password_hash = hash_password(payload.new_password)
    user.reset_token_hash = None
    user.reset_token_expires = None
    # Revoke all active sessions after password reset
    db.query(UserSession).filter(UserSession.user_id == user.id).update({"is_revoked": True})
    db.commit()
    log_audit(db, "password_reset_completed", user=user, resource="auth", request=request)
    return {"message": "Password updated securely. Please sign in with your new password."}


@router.get("/me")
def get_me(user: User = Depends(get_current_user)):
    return {"user": serialize_user(user)}


@router.patch("/me")
def update_me(payload: ProfileUpdateRequest, request: Request, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if payload.full_name is not None:
        user.full_name = payload.full_name.strip()
    if payload.ui_mode is not None:
        mode = payload.ui_mode.lower()
        if mode not in {"simple", "professional"}:
            raise HTTPException(status_code=400, detail="Mode must be 'simple' or 'professional'.")
        # Ordinary users cannot escalate privileges; Professional Mode shows extra lab detail for permitted views
        user.ui_mode = mode
    if payload.preferred_language is not None:
        if payload.preferred_language not in {"en", "ta", "hi"}:
            raise HTTPException(status_code=400, detail="Language must be en, ta, or hi.")
        user.preferred_language = payload.preferred_language
    if payload.notifications_enabled is not None:
        user.notifications_enabled = payload.notifications_enabled
    if payload.email_alerts is not None:
        user.email_alerts = payload.email_alerts
    if payload.reminder_alerts is not None:
        user.reminder_alerts = payload.reminder_alerts
    if payload.high_contrast is not None:
        user.high_contrast = payload.high_contrast
    if payload.data_processing_opt_in is not None:
        user.data_processing_opt_in = payload.data_processing_opt_in
    if payload.consent_accepted is not None:
        user.consent_accepted = payload.consent_accepted
        if payload.consent_accepted:
            user.consent_timestamp = datetime.now(timezone.utc)

    db.commit()
    db.refresh(user)
    log_audit(db, "profile_preferences_updated", user=user, resource="users", request=request)
    return {"user": serialize_user(user)}


@router.delete("/me")
def delete_my_account(request: Request, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Data-deletion control aligned with DPDP right to erasure."""
    if user.role and user.role.name == "admin" and user.is_demo:
        raise HTTPException(status_code=400, detail="The seeded demo administrator account cannot be deleted.")
    email = user.email
    uid = user.id
    db.delete(user)
    db.commit()
    log_audit(db, "account_erased", actor_email=email, resource=f"users:{uid}", request=request)
    return {"message": "Your account and associated records have been permanently deleted."}


@router.get("/sessions")
def list_sessions(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    sessions = (
        db.query(UserSession)
        .filter(UserSession.user_id == user.id)
        .order_by(UserSession.created_at.desc())
        .limit(10)
        .all()
    )
    return {
        "sessions": [
            {
                "id": s.id,
                "user_agent": s.user_agent,
                "is_revoked": s.is_revoked,
                "created_at": s.created_at.isoformat() if s.created_at else None,
                "expires_at": s.expires_at.isoformat() if s.expires_at else None,
            }
            for s in sessions
        ]
    }
