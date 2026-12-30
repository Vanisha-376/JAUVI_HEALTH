"""Security utilities: scrypt hashing, PyJWT auth, RBAC guards, and audit logging."""
from __future__ import annotations

import base64
import hashlib
import hmac
import secrets
import uuid
from datetime import datetime, timedelta, timezone
from typing import Iterable, Optional

import jwt
from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from .config import settings
from .database import get_db
from .models import AuditLog, User, UserSession

PUBLIC_REGISTRATION_ROLES = {"general_user", "patient", "caregiver"}
PROFESSIONAL_ROLES = {"doctor", "nurse", "researcher", "admin"}
ADMIN_ROLES = {"admin"}
CLINICIAN_ROLES = {"doctor", "nurse", "admin"}
RESEARCH_ROLES = {"researcher", "doctor", "nurse", "admin"}

bearer_scheme = HTTPBearer(auto_error=False)


def hash_password(password: str) -> str:
    """Memory-hard scrypt password hash using Python standard library (zero native dependency issues)."""
    salt = secrets.token_bytes(16)
    n, r, p = 2**14, 8, 1
    derived = hashlib.scrypt(password.encode("utf-8"), salt=salt, n=n, r=r, p=p, dklen=32)
    return f"scrypt${n}${r}${p}${base64.b64encode(salt).decode()}${base64.b64encode(derived).decode()}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        scheme, n_s, r_s, p_s, salt_b64, dk_b64 = stored_hash.split("$", 5)
        if scheme != "scrypt":
            return False
        salt = base64.b64decode(salt_b64)
        expected = base64.b64decode(dk_b64)
        actual = hashlib.scrypt(
            password.encode("utf-8"),
            salt=salt,
            n=int(n_s),
            r=int(r_s),
            p=int(p_s),
            dklen=len(expected),
        )
        return hmac.compare_digest(actual, expected)
    except Exception:
        return False


def hash_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def create_access_token(user: User, db: Session, user_agent: str = "") -> tuple[str, str, datetime]:
    now = datetime.now(timezone.utc)
    expires = now + timedelta(minutes=settings.ACCESS_TOKEN_MINUTES)
    jti = uuid.uuid4().hex
    payload = {
        "sub": str(user.id),
        "email": user.email,
        "role": user.role.name if user.role else "general_user",
        "jti": jti,
        "iat": int(now.timestamp()),
        "exp": int(expires.timestamp()),
        "type": "access",
    }
    token = jwt.encode(payload, settings.SECRET_KEY, algorithm=settings.JWT_ALGORITHM)
    session = UserSession(
        user_id=user.id,
        token_jti=jti,
        user_agent=(user_agent or "")[:250],
        expires_at=expires,
    )
    db.add(session)
    db.commit()
    return token, jti, expires


def decode_token(token: str) -> dict:
    try:
        return jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Session expired. Please log in again.")
    except jwt.PyJWTError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid authentication credentials.")


def log_audit(
    db: Session,
    action: str,
    *,
    user: Optional[User] = None,
    actor_email: str = "anonymous",
    resource: str = "",
    status_label: str = "success",
    details: Optional[dict] = None,
    request: Optional[Request] = None,
) -> None:
    ip = ""
    if request and request.client:
        ip = request.client.host or ""
    entry = AuditLog(
        user_id=user.id if user else None,
        actor_email=user.email if user else actor_email,
        action=action,
        resource=resource[:120],
        status=status_label,
        details=details or {},
        ip_address=ip[:64],
    )
    db.add(entry)
    db.commit()


def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    if not credentials or not credentials.credentials:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Authentication required.")
    payload = decode_token(credentials.credentials)
    jti = payload.get("jti")
    sub = payload.get("sub")
    if not jti or not sub:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Malformed authentication token.")

    session = db.query(UserSession).filter(UserSession.token_jti == jti).first()
    if not session or session.is_revoked:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Session has been signed out or revoked.")
    if session.expires_at.replace(tzinfo=timezone.utc) < datetime.now(timezone.utc):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Session expired. Please sign in again.")

    user = db.query(User).filter(User.id == int(sub), User.is_active.is_(True)).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Account unavailable or deactivated.")
    return user


def require_roles(allowed_roles: Iterable[str]):
    allowed = set(allowed_roles)

    def _checker(user: User = Depends(get_current_user), db: Session = Depends(get_db), request: Request = None) -> User:
        role_name = user.role.name if user.role else ""
        if role_name not in allowed:
            log_audit(
                db,
                "rbac_access_denied",
                user=user,
                resource=str(request.url.path) if request else "",
                status_label="denied",
                details={"required": sorted(allowed), "actual": role_name},
                request=request,
            )
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Permission denied. Required role: {', '.join(sorted(allowed))}.",
            )
        return user

    return _checker


def can_access_patient(user: User, patient_owner_id: int) -> bool:
    role_name = user.role.name if user.role else ""
    if user.id == patient_owner_id:
        return True
    if role_name in {"doctor", "nurse", "admin"}:
        return True
    return False
