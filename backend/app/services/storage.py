"""Validated, traversal-safe file storage with SHA-256 deduplication helpers."""
from __future__ import annotations

import hashlib
import re
import uuid
from pathlib import Path

from fastapi import HTTPException, status

from ..config import settings

ALLOWED_REPORT_EXTENSIONS = {".pdf", ".jpg", ".jpeg", ".png"}
ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}


def sanitize_filename(name: str) -> str:
    base = Path(name or "upload").name
    cleaned = re.sub(r"[^A-Za-z0-9._-]", "_", base)
    return cleaned[:120] or "upload"


def detect_file_type(data: bytes) -> str:
    """Inspect magic bytes instead of trusting client-supplied MIME header."""
    if data.startswith(b"%PDF-"):
        return "application/pdf"
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if data.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if data.startswith(b"RIFF") and len(data) > 12 and data[8:12] == b"WEBP":
        return "image/webp"
    return "application/octet-stream"


def compute_sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def save_validated_upload(
    data: bytes,
    original_filename: str,
    allowed_extensions: set[str],
    subfolder: str = "reports",
) -> tuple[str, str, str, str]:
    """Validate size, extension, and magic bytes, then save safely.

    Returns (sanitized_original, stored_rel_path, detected_mime, sha256_hash).
    """
    if not data:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Uploaded file is empty.")
    if len(data) > settings.MAX_UPLOAD_BYTES:
        mb = settings.MAX_UPLOAD_BYTES // (1024 * 1024)
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File exceeds the maximum allowed size of {mb} MB.",
        )

    safe_name = sanitize_filename(original_filename)
    ext = Path(safe_name).suffix.lower()
    if ext not in allowed_extensions:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file format '{ext}'. Allowed: {', '.join(sorted(allowed_extensions))}.",
        )

    detected_mime = detect_file_type(data)
    valid_mimes = {
        ".pdf": {"application/pdf"},
        ".png": {"image/png"},
        ".jpg": {"image/jpeg"},
        ".jpeg": {"image/jpeg"},
        ".webp": {"image/webp"},
    }
    if detected_mime not in valid_mimes.get(ext, set()):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File contents do not match the declared file extension.",
        )

    digest = compute_sha256(data)
    target_dir = (settings.UPLOAD_DIR / subfolder).resolve()
    upload_root = settings.UPLOAD_DIR.resolve()
    if not str(target_dir).startswith(str(upload_root)):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid storage destination.")
    target_dir.mkdir(parents=True, exist_ok=True)

    stored_name = f"{uuid.uuid4().hex}{ext}"
    full_path = (target_dir / stored_name).resolve()
    if not str(full_path).startswith(str(target_dir)):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Unsafe file path rejected.")
    full_path.write_bytes(data)

    return safe_name, f"{subfolder}/{stored_name}", detected_mime, digest


def resolve_stored_file(rel_path: str) -> Path:
    root = settings.UPLOAD_DIR.resolve()
    candidate = (root / rel_path).resolve()
    if not str(candidate).startswith(str(root)) or not candidate.exists():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Stored file not found.")
    return candidate
