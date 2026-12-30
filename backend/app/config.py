"""Centralized environment-driven configuration for JAUVI HEALTH."""
from __future__ import annotations

import os
import secrets
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
PROJECT_ROOT = BASE_DIR.parent

try:
    from dotenv import load_dotenv
    load_dotenv(PROJECT_ROOT / ".env")
    load_dotenv(BASE_DIR / ".env")
except Exception:
    pass


class Settings:
    APP_NAME: str = "JAUVI HEALTH"
    APP_TAGLINE: str = "See the Signs. Understand the Risk. Take Action."
    APP_VERSION: str = "1.0.0"
    ENV: str = os.getenv("JAUVI_ENV", "development")

    # Persistent local secret fallback for development restarts if env var absent
    SECRET_KEY: str = os.getenv("JAUVI_SECRET_KEY", "")
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_MINUTES: int = int(os.getenv("JAUVI_ACCESS_TOKEN_MINUTES", "60"))
    REFRESH_TOKEN_DAYS: int = int(os.getenv("JAUVI_REFRESH_TOKEN_DAYS", "7"))

    DATABASE_URL: str = os.getenv(
        "DATABASE_URL",
        f"sqlite:///{(BASE_DIR / 'jauvi_health.db').as_posix()}",
    )

    CORS_ORIGINS: list[str] = [
        o.strip()
        for o in os.getenv(
            "JAUVI_CORS_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173,http://localhost:8000,http://127.0.0.1:8000",
        ).split(",")
        if o.strip()
    ]

    MAX_UPLOAD_BYTES: int = int(os.getenv("JAUVI_MAX_UPLOAD_MB", "10")) * 1024 * 1024
    UPLOAD_DIR: Path = Path(os.getenv("JAUVI_UPLOAD_DIR", str(BASE_DIR / "storage" / "uploads")))
    BACKUP_DIR: Path = BASE_DIR / "storage" / "backups"
    ML_ARTIFACTS_DIR: Path = BASE_DIR / "ml" / "artifacts"
    SMTP_HOST: str = os.getenv("JAUVI_SMTP_HOST", "")
    SMTP_PORT: int = int(os.getenv("JAUVI_SMTP_PORT", "587"))
    SMTP_USERNAME: str = os.getenv("JAUVI_SMTP_USERNAME", "")
    SMTP_PASSWORD: str = os.getenv("JAUVI_SMTP_PASSWORD", "")
    SMTP_FROM_EMAIL: str = os.getenv("JAUVI_SMTP_FROM_EMAIL", "")
    SMTP_STARTTLS: bool = os.getenv("JAUVI_SMTP_STARTTLS", "true").lower() in {"1", "true", "yes"}
    LOGIN_CODE_TTL_MINUTES: int = int(os.getenv("JAUVI_LOGIN_CODE_TTL_MINUTES", "10"))

    SEED_DEMO_DATA: bool = os.getenv("JAUVI_SEED_DEMO_DATA", "true").lower() in {"1", "true", "yes"}
    DEMO_EMAIL_LOGIN_ENABLED: bool = os.getenv(
        "JAUVI_DEMO_EMAIL_LOGIN_ENABLED",
        "true" if os.getenv("JAUVI_ENV", "development").lower() == "development" else "false",
    ).lower() in {"1", "true", "yes"}

    def __init__(self) -> None:
        self.UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
        self.BACKUP_DIR.mkdir(parents=True, exist_ok=True)
        self.ML_ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)
        if not self.SECRET_KEY:
            secret_file = BASE_DIR / "storage" / ".dev_jwt_secret"
            if self.ENV.lower() == "production":
                raise RuntimeError("JAUVI_SECRET_KEY must be set in production.")
            if secret_file.exists():
                self.SECRET_KEY = secret_file.read_text(encoding="utf-8").strip()
            else:
                self.SECRET_KEY = secrets.token_urlsafe(48)
                secret_file.write_text(self.SECRET_KEY, encoding="utf-8")


settings = Settings()
