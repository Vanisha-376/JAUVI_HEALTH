"""Medical report processing & OCR pipeline.

Extracts text from uploaded PDFs (via pypdf if available, else pure-Python PDF stream parser)
and images (via pytesseract if Tesseract OCR is installed). Parses bilirubin and liver-panel values
with unit detection, sanity range checks, and honest extraction confidence.
Every extracted field is flagged `verified_by_user=False` until confirmed by the user.
"""
from __future__ import annotations

import re
import zlib
from io import BytesIO
from typing import Any

# Optional libraries detected gracefully
try:
    from pypdf import PdfReader  # type: ignore
    HAS_PYPDF = True
except Exception:
    HAS_PYPDF = False

try:
    import pytesseract  # type: ignore
    from PIL import Image
    pytesseract.get_tesseract_version()
    HAS_TESSERACT = True
except Exception:
    HAS_TESSERACT = False


# Clinical reference metadata (general adult lab reference ranges; labs vary)
LAB_PATTERNS: list[dict[str, Any]] = [
    {
        "test_name": "Total Bilirubin",
        "patterns": [
            r"(?:total\s+bilirubin|t\.?\s*bil(?:irubin)?|serum\s+bilirubin\s*\(total\)|bilirubin[,\s-]+total)\s*[:=\-]?\s*(\d{1,2}(?:\.\d{1,2})?)\s*(mg\s*/\s*dl|µmol\s*/\s*l|umol\s*/\s*l)?",
        ],
        "default_unit": "mg/dL",
        "reference_range": "0.1–1.2 mg/dL (adult typical)",
        "plausible_mg_dl": (0.0, 50.0),
    },
    {
        "test_name": "Direct Bilirubin",
        "patterns": [
            r"(?:direct\s+bilirubin|conjugated\s+bilirubin|d\.?\s*bil(?:irubin)?|bilirubin[,\s-]+direct)\s*[:=\-]?\s*(\d{1,2}(?:\.\d{1,2})?)\s*(mg\s*/\s*dl|µmol\s*/\s*l|umol\s*/\s*l)?",
        ],
        "default_unit": "mg/dL",
        "reference_range": "0.0–0.3 mg/dL (adult typical)",
        "plausible_mg_dl": (0.0, 40.0),
    },
    {
        "test_name": "Indirect Bilirubin",
        "patterns": [
            r"(?:indirect\s+bilirubin|unconjugated\s+bilirubin|i\.?\s*bil(?:irubin)?|bilirubin[,\s-]+indirect)\s*[:=\-]?\s*(\d{1,2}(?:\.\d{1,2})?)\s*(mg\s*/\s*dl|µmol\s*/\s*l|umol\s*/\s*l)?",
        ],
        "default_unit": "mg/dL",
        "reference_range": "0.1–0.9 mg/dL (adult typical)",
        "plausible_mg_dl": (0.0, 40.0),
    },
    {
        "test_name": "ALT (SGPT)",
        "patterns": [
            r"(?:alt\s*(?:\(\s*sgpt\s*\))?|sgpt\s*(?:\(\s*alt\s*\))?|alanine\s+aminotransferase)\s*[:=\-]?\s*(\d{1,4}(?:\.\d{1,2})?)\s*(u\s*/\s*l|iu\s*/\s*l)?",
        ],
        "default_unit": "U/L",
        "reference_range": "7–56 U/L (adult typical)",
        "plausible_mg_dl": (0.0, 10000.0),
    },
    {
        "test_name": "AST (SGOT)",
        "patterns": [
            r"(?:ast\s*(?:\(\s*sgot\s*\))?|sgot\s*(?:\(\s*ast\s*\))?|aspartate\s+aminotransferase)\s*[:=\-]?\s*(\d{1,4}(?:\.\d{1,2})?)\s*(u\s*/\s*l|iu\s*/\s*l)?",
        ],
        "default_unit": "U/L",
        "reference_range": "10–40 U/L (adult typical)",
        "plausible_mg_dl": (0.0, 10000.0),
    },
    {
        "test_name": "ALP",
        "patterns": [
            r"(?:alkaline\s+phosphatase|\balp\b)\s*[:=\-]?\s*(\d{1,4}(?:\.\d{1,2})?)\s*(u\s*/\s*l|iu\s*/\s*l)?",
        ],
        "default_unit": "U/L",
        "reference_range": "44–147 U/L (adult typical)",
        "plausible_mg_dl": (0.0, 5000.0),
    },
    {
        "test_name": "Albumin",
        "patterns": [
            r"(?:serum\s+albumin|\balbumin\b)\s*[:=\-]?\s*(\d{1,2}(?:\.\d{1,2})?)\s*(g\s*/\s*dl|g\s*/\s*l)?",
        ],
        "default_unit": "g/dL",
        "reference_range": "3.5–5.0 g/dL",
        "plausible_mg_dl": (0.5, 10.0),
    },
    {
        "test_name": "GGT",
        "patterns": [
            r"(?:gamma[\s\-]*glutamyl\s*transferase|\bggt\b|\bggtp\b)\s*[:=\-]?\s*(\d{1,4}(?:\.\d{1,2})?)\s*(u\s*/\s*l|iu\s*/\s*l)?",
        ],
        "default_unit": "U/L",
        "reference_range": "9–48 U/L (adult typical; varies by sex/lab)",
        "plausible_mg_dl": (0.0, 5000.0),
    },
    {
        "test_name": "INR",
        "patterns": [
            r"(?:international\s+normalized\s+ratio|\binr\b)\s*[:=\-]?\s*(\d{1,2}(?:\.\d{1,2})?)",
        ],
        "default_unit": "ratio",
        "reference_range": "0.8–1.2 (non-anticoagulated adult typical)",
        "plausible_mg_dl": (0.4, 15.0),
    },
    {
        "test_name": "Hemoglobin (CBC)",
        "patterns": [
            r"(?:hemoglobin|haemoglobin|\bhgb\b|\bhb\b)\s*[:=\-]?\s*(\d{1,2}(?:\.\d{1,2})?)\s*(g\s*/\s*dl)?",
        ],
        "default_unit": "g/dL",
        "reference_range": "12.0–17.5 g/dL (adult typical; varies by age/sex)",
        "plausible_mg_dl": (2.0, 26.0),
    },
    {
        "test_name": "Platelets (CBC)",
        "patterns": [
            r"(?:platelet\s*count|platelets|\bplt\b)\s*[:=\-]?\s*(\d{2,4}(?:\.\d{1,2})?)\s*(x\s*10\^?3\s*/\s*µ?u?l|k\s*/\s*µ?u?l|lakh\s*/\s*mm3)?",
        ],
        "default_unit": "x10^3/µL",
        "reference_range": "150–450 x10^3/µL (verify lab unit)",
        "plausible_mg_dl": (5.0, 1500.0),
    },
]

DATE_PATTERN = re.compile(
    r"\b(\d{4}[-/]\d{2}[-/]\d{2}|\d{2}[-/]\d{2}[-/]\d{4})\b"
)


def _extract_pdf_text_fallback(data: bytes) -> str:
    """Lightweight pure-Python PDF text extractor for uncompressed and FlateDecode text streams."""
    chunks: list[str] = []

    def _pull_pdf_strings(raw_stream: bytes) -> None:
        text = raw_stream.decode("latin-1", errors="ignore")
        # Match literal strings inside TJ / Tj operators
        for m in re.finditer(r"\(([^()\\]*(?:\\.[^()\\]*)*)\)\s*Tj", text):
            s = m.group(1).replace("\\(", "(").replace("\\)", ")").replace("\\\\", "\\")
            chunks.append(s)
        for m in re.finditer(r"\[(.*?)\]\s*TJ", text, re.S):
            parts = re.findall(r"\(([^()\\]*(?:\\.[^()\\]*)*)\)", m.group(1))
            if parts:
                chunks.append("".join(parts).replace("\\(", "(").replace("\\)", ")"))

    # First try entire bytes (handles plain PDF content streams)
    _pull_pdf_strings(data)

    # Also decompress FlateDecode streams
    for m in re.finditer(rb"stream\r?\n(.*?)\r?\nendstream", data, re.S):
        raw = m.group(1)
        try:
            dec = zlib.decompress(raw)
            _pull_pdf_strings(dec)
        except Exception:
            continue

    return "\n".join(c.strip() for c in chunks if c.strip())


def extract_text_from_report(data: bytes, mime_type: str) -> tuple[str, str, str]:
    """Return (text, engine_name, status_message)."""
    if mime_type == "application/pdf":
        if HAS_PYPDF:
            try:
                reader = PdfReader(BytesIO(data))
                text = "\n".join((page.extract_text() or "") for page in reader.pages).strip()
                if text:
                    return text, "pypdf", "Text extracted from PDF. Please verify every value before assessment."
            except Exception:
                pass
        text = _extract_pdf_text_fallback(data).strip()
        if text:
            return text, "builtin_pdf_stream_parser", (
                "Text extracted via built-in PDF stream parser. Please verify all numbers and units manually."
            )
        return "", "pdf_no_text_layer", (
            "This PDF appears to be scanned/image-only or uses an unsupported encoding. "
            "Enter the lab values manually or upload a text-selectable PDF."
        )

    # Image report (JPG/PNG)
    if HAS_TESSERACT:
        try:
            img = Image.open(BytesIO(data))
            text = pytesseract.image_to_string(img).strip()
            if text:
                return text, "tesseract_ocr", "OCR text extracted from image. Carefully verify every extracted value."
            return "", "tesseract_ocr_empty", "OCR ran but detected no readable text. Ensure clear focus and lighting, or enter values manually."
        except Exception as exc:
            return "", "tesseract_ocr_error", f"Image OCR failed ({exc}). Please enter values manually."

    return "", "ocr_engine_unavailable", (
        "Image OCR engine (Tesseract) is not installed on this server environment. "
        "Your image report has been stored securely — please enter and verify the lab values below."
    )


def normalize_unit(raw_unit: str | None, default_unit: str) -> tuple[str, bool]:
    if not raw_unit:
        return default_unit, False
    cleaned = raw_unit.lower().replace(" ", "")
    if cleaned in {"mg/dl"}:
        return "mg/dL", True
    if cleaned in {"µmol/l", "umol/l"}:
        return "µmol/L", True
    if cleaned in {"u/l", "iu/l"}:
        return "U/L", True
    if cleaned in {"g/dl"}:
        return "g/dL", True
    if cleaned in {"g/l"}:
        return "g/L", True
    return raw_unit.strip(), False


def parse_lab_values(text: str) -> tuple[list[dict[str, Any]], str]:
    """Extract structured lab measurements and probable report date with confidence scoring."""
    extracted: list[dict[str, Any]] = []
    if not text:
        return extracted, ""

    normalized_text = re.sub(r"[ \t]+", " ", text)
    date_match = DATE_PATTERN.search(normalized_text)
    report_date = date_match.group(1) if date_match else ""

    for spec in LAB_PATTERNS:
        for pat in spec["patterns"]:
            m = re.search(pat, normalized_text, re.IGNORECASE)
            if m:
                try:
                    val = float(m.group(1))
                except ValueError:
                    continue
                unit, unit_explicit = normalize_unit(m.group(2) if m.lastindex and m.lastindex >= 2 else None, spec["default_unit"])
                low, high = spec["plausible_mg_dl"]
                # Adjust plausible check for µmol/L bilirubin (1 mg/dL ≈ 17.1 µmol/L)
                if "Bilirubin" in spec["test_name"] and unit == "µmol/L":
                    low, high = low * 17.1, high * 17.1

                in_range = low <= val <= high
                confidence = 0.72
                if unit_explicit:
                    confidence += 0.16
                if in_range:
                    confidence += 0.08
                else:
                    confidence -= 0.35
                confidence = round(max(0.15, min(0.96, confidence)), 2)

                extracted.append({
                    "test_name": spec["test_name"],
                    "value": val,
                    "unit": unit,
                    "reference_range": spec["reference_range"],
                    "confidence": confidence,
                    "verified_by_user": False,
                    "verification_note": "" if unit_explicit else "Unit inferred; please confirm against the original report.",
                    "measured_date": report_date,
                })
                break

    return extracted, report_date


def process_medical_report(data: bytes, mime_type: str) -> dict[str, Any]:
    raw_text, engine, message = extract_text_from_report(data, mime_type)
    values, report_date = parse_lab_values(raw_text)

    if values:
        status = "needs_verification"
    elif engine in {"ocr_engine_unavailable", "pdf_no_text_layer", "tesseract_ocr_empty"}:
        status = "manual_entry"
    else:
        status = "failed"
        if not message:
            message = "Could not detect bilirubin or liver-panel markers automatically. Please enter them manually."

    return {
        "extraction_engine": engine,
        "extraction_status": status,
        "extraction_message": message,
        "raw_text_preview": raw_text[:1500],
        "report_date": report_date,
        "extracted_values": values,
    }


def engine_capabilities() -> dict[str, bool]:
    return {
        "pypdf": HAS_PYPDF,
        "builtin_pdf_parser": True,
        "tesseract_ocr": HAS_TESSERACT,
    }
