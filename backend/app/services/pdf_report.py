"""Pure-Python standards-compliant PDF 1.4 report generator for JAUVI HEALTH.

Generates professional, cleanly formatted A4 PDF summaries with the JAUVI HEALTH
official color palette (#087F8C Deep Teal, #E9B949 Soft Gold, #142B45 Dark Navy),
structured patient details, laboratory verification status, AI assessment summary,
Reliability Scorecard breakdown, and prominent medical safety disclaimers.
Zero external binary dependencies required.
"""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Any


def _esc(text: str) -> str:
    safe = str(text or "").encode("latin-1", "replace").decode("latin-1")
    return safe.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")


def _wrap_lines(text: str, max_chars: int = 88) -> list[str]:
    words = str(text or "").split()
    if not words:
        return [""]
    lines: list[str] = []
    cur = words[0]
    for w in words[1:]:
        if len(cur) + 1 + len(w) <= max_chars:
            cur += " " + w
        else:
            lines.append(cur)
            cur = w
    lines.append(cur)
    return lines


def _rgb(hex_color: str) -> str:
    h = hex_color.lstrip("#")
    r, g, b = int(h[0:2], 16) / 255.0, int(h[2:4], 16) / 255.0, int(h[4:6], 16) / 255.0
    return f"{r:.3f} {g:.3f} {b:.3f}"


class _PDFCanvas:
    """Minimal multi-page A4 PDF builder."""

    def __init__(self) -> None:
        self.width = 595.28
        self.height = 841.89
        self.pages: list[list[str]] = []
        self.cur: list[str] = []
        self.y = self.height - 40
        self.new_page(draw_header=True)

    def new_page(self, draw_header: bool = False) -> None:
        if self.cur:
            self.pages.append(self.cur)
        self.cur = []
        self.y = self.height - 40
        if draw_header:
            self.rect(0, self.height - 74, self.width, 74, fill="#142B45")
            self.rect(0, self.height - 78, self.width, 4, fill="#E9B949")
            # Simple stylized eye mark representing VISION OF CARE
            self.rect(36, self.height - 54, 24, 24, fill="#087F8C")
            self.rect(44, self.height - 46, 8, 8, fill="#E9B949")
            self.text(70, self.height - 38, "JAUVI HEALTH", size=18, bold=True, color="#FFFFFF")
            self.text(70, self.height - 54, "See the Signs. Understand the Risk. Take Action.  |  VISION OF CARE", size=8.5, color="#CFE6EA")
            self.y = self.height - 102

    def ensure_space(self, needed: float) -> None:
        if self.y - needed < 56:
            self._draw_footer()
            self.new_page(draw_header=False)
            self.y = self.height - 48

    def rect(self, x: float, y: float, w: float, h: float, fill: str | None = None, stroke: str | None = None) -> None:
        if fill:
            self.cur.append(f"{_rgb(fill)} rg {x:.2f} {y:.2f} {w:.2f} {h:.2f} re f")
        if stroke:
            self.cur.append(f"{_rgb(stroke)} RG 0.8 w {x:.2f} {y:.2f} {w:.2f} {h:.2f} re S")

    def line(self, x1: float, y1: float, x2: float, y2: float, color: str = "#D5E1E8", width: float = 0.7) -> None:
        self.cur.append(f"{_rgb(color)} RG {width:.2f} w {x1:.2f} {y1:.2f} m {x2:.2f} {y2:.2f} l S")

    def text(self, x: float, y: float, content: str, size: float = 10, bold: bool = False, color: str = "#142B45") -> None:
        font = "/F2" if bold else "/F1"
        self.cur.append(f"BT {font} {size:.1f} Tf {_rgb(color)} rg 1 0 0 1 {x:.2f} {y:.2f} Tm ({_esc(content)}) Tj ET")

    def section_heading(self, title: str) -> None:
        self.ensure_space(34)
        self.y -= 8
        self.rect(36, self.y - 4, 4, 15, fill="#087F8C")
        self.text(46, self.y, title.upper(), size=10.5, bold=True, color="#087F8C")
        self.line(36, self.y - 7, self.width - 36, self.y - 7, color="#D5E1E8")
        self.y -= 20

    def paragraph(self, content: str, size: float = 9.2, color: str = "#243B53", max_chars: int = 96, bold: bool = False) -> None:
        for line in _wrap_lines(content, max_chars=max_chars):
            self.ensure_space(size + 5)
            self.text(36, self.y, line, size=size, bold=bold, color=color)
            self.y -= size + 4.2

    def kv_row(self, label: str, value: str) -> None:
        self.ensure_space(16)
        self.text(40, self.y, label, size=9, bold=True, color="#142B45")
        self.text(195, self.y, str(value)[:72], size=9, color="#334E68")
        self.y -= 14

    def _draw_footer(self) -> None:
        self.line(36, 40, self.width - 36, 40, color="#D5E1E8")
        ts = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
        self.text(36, 28, f"JAUVI HEALTH Healthcare-Support Summary (NOT a medical diagnosis)  |  Generated {ts}", size=7.5, color="#627D98")

    def build(self) -> bytes:
        self._draw_footer()
        self.pages.append(self.cur)

        objects: list[bytes] = []

        def add_obj(body: str) -> int:
            objects.append(body.encode("latin-1", "replace"))
            return len(objects)

        catalog_id = add_obj("")  # placeholder
        pages_id = add_obj("")    # placeholder
        font_reg_id = add_obj("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>")
        font_bold_id = add_obj("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>")

        page_ids: list[int] = []
        for page_ops in self.pages:
            stream = "\n".join(page_ops).encode("latin-1", "replace")
            content_id = add_obj(
                f"<< /Length {len(stream)} >>\nstream\n{stream.decode('latin-1')}\nendstream"
            )
            pid = add_obj(
                f"<< /Type /Page /Parent {pages_id} 0 R /MediaBox [0 0 {self.width:.2f} {self.height:.2f}] "
                f"/Resources << /Font << /F1 {font_reg_id} 0 R /F2 {font_bold_id} 0 R >> >> "
                f"/Contents {content_id} 0 R >>"
            )
            page_ids.append(pid)

        kids = " ".join(f"{pid} 0 R" for pid in page_ids)
        objects[pages_id - 1] = f"<< /Type /Pages /Kids [{kids}] /Count {len(page_ids)} >>".encode("latin-1")
        objects[catalog_id - 1] = f"<< /Type /Catalog /Pages {pages_id} 0 R >>".encode("latin-1")

        out = bytearray(b"%PDF-1.4\n%\xe2\xe3\xcf\xd3\n")
        offsets = [0]
        for idx, obj in enumerate(objects, start=1):
            offsets.append(len(out))
            out.extend(f"{idx} 0 obj\n".encode("latin-1"))
            out.extend(obj)
            out.extend(b"\nendobj\n")

        xref_pos = len(out)
        out.extend(f"xref\n0 {len(objects) + 1}\n".encode("latin-1"))
        out.extend(b"0000000000 65535 f \n")
        for off in offsets[1:]:
            out.extend(f"{off:010d} 00000 n \n".encode("latin-1"))
        out.extend(
            f"trailer\n<< /Size {len(objects) + 1} /Root {catalog_id} 0 R >>\nstartxref\n{xref_pos}\n%%EOF\n".encode("latin-1")
        )
        return bytes(out)


def generate_patient_summary_pdf(
    *,
    patient: dict[str, Any],
    labs: list[dict[str, Any]],
    assessments: list[dict[str, Any]],
    observations: list[dict[str, Any]],
    monitoring: list[dict[str, Any]],
) -> bytes:
    pdf = _PDFCanvas()

    # Safety Banner
    pdf.rect(36, pdf.y - 34, pdf.width - 72, 36, fill="#FFF8E1", stroke="#E9B949")
    pdf.text(46, pdf.y - 14, "MEDICAL SAFETY NOTICE", size=8.5, bold=True, color="#8D6E00")
    pdf.text(46, pdf.y - 26, "Support & research summary ONLY. Not a diagnosis, prescription, or substitute for clinical evaluation/bilirubin testing.", size=7.8, color="#5C4A00")
    pdf.y -= 50

    pdf.section_heading("Patient Profile Summary")
    pdf.kv_row("Display Name:", patient.get("display_name", "—"))
    pdf.kv_row("Workflow Group:", str(patient.get("patient_group", "—")).upper() + ("  [DEMO RECORD]" if patient.get("is_demo") else ""))
    if patient.get("patient_group") == "newborn":
        pdf.kv_row("Age in Hours:", f"{patient.get('age_hours')} hours" if patient.get("age_hours") is not None else "Not recorded")
        pdf.kv_row("Gestational Age:", f"{patient.get('gestational_age_weeks')} weeks" if patient.get("gestational_age_weeks") is not None else "Not recorded")
        pdf.kv_row("Birth Weight:", f"{patient.get('birth_weight_grams')} g" if patient.get("birth_weight_grams") is not None else "Not recorded")
        pdf.kv_row("Feeding Type:", patient.get("feeding_type") or "Not recorded")
        pdf.kv_row("Phototherapy History:", "Yes" if patient.get("phototherapy_history") else "No")
    else:
        pdf.kv_row("Age:", f"{patient.get('age_years')} years" if patient.get("age_years") is not None else "Not recorded")
        pdf.kv_row("Known Conditions:", ", ".join(patient.get("known_conditions") or []) or "None recorded")
        pdf.kv_row("Current Symptoms:", ", ".join(patient.get("current_symptoms") or []) or "None recorded")
    if patient.get("medical_history"):
        pdf.paragraph(f"History Notes: {patient['medical_history']}", size=8.6, color="#486581")

    pdf.section_heading("Laboratory Results (Verified & Pending)")
    if not labs:
        pdf.paragraph("No laboratory values recorded yet.", size=9, color="#627D98")
    else:
        pdf.ensure_space(20)
        pdf.rect(36, pdf.y - 4, pdf.width - 72, 16, fill="#F5F8FA")
        pdf.text(42, pdf.y, "Test Name", size=8.5, bold=True)
        pdf.text(200, pdf.y, "Value", size=8.5, bold=True)
        pdf.text(285, pdf.y, "Reference / Date", size=8.5, bold=True)
        pdf.text(450, pdf.y, "Status", size=8.5, bold=True)
        pdf.y -= 17
        for lv in labs[:20]:
            pdf.ensure_space(15)
            status = "Verified" if lv.get("verified_by_user") else "Pending Review"
            val_str = f"{lv.get('value')} {lv.get('unit', '')}" if lv.get("value") is not None else "—"
            pdf.text(42, pdf.y, str(lv.get("test_name", ""))[:28], size=8.4)
            pdf.text(200, pdf.y, val_str[:16], size=8.4)
            pdf.text(285, pdf.y, f"{lv.get('measured_date') or 'No date'}"[:26], size=8.2, color="#486581")
            pdf.text(450, pdf.y, status, size=8.2, color="#087F8C" if status == "Verified" else "#B7791F")
            pdf.y -= 14

    pdf.section_heading("AI Assessment & JAUVI Reliability Scorecard")
    if not assessments:
        pdf.paragraph("No assessments recorded yet.", size=9, color="#627D98")
    else:
        latest = assessments[0]
        pdf.kv_row("Workflow / Model:", f"{latest.get('model_name', '')} ({latest.get('model_status', '')})")
        pdf.kv_row("Support Tier:", str(latest.get("support_tier", "")).replace("_", " ").upper())
        pdf.kv_row("Uncertainty Level:", str(latest.get("uncertainty_level", "")).upper())
        pdf.kv_row(
            "Reliability Scorecard:",
            f"{latest.get('reliability_score')}/100 ({str(latest.get('reliability_status', '')).upper()})  [NOT Disease Risk]",
        )
        pdf.paragraph(latest.get("explanation_summary", ""), size=8.8)
        if latest.get("next_steps"):
            pdf.paragraph("Recommended Next Steps:", size=8.8, bold=True, color="#142B45")
            for s in latest["next_steps"][:6]:
                pdf.paragraph(f"- {s}", size=8.4, color="#334E68")

    pdf.section_heading("Camera Observations (Image Quality Only)")
    if not observations:
        pdf.paragraph("No camera observations logged.", size=9, color="#627D98")
    else:
        for obs in observations[:5]:
            pdf.kv_row(
                f"{str(obs.get('region', '')).title()} Capture:",
                f"IQA {obs.get('quality_score')}/100 ({str(obs.get('quality_status', '')).upper()}) — {obs.get('lighting_note', '')}",
            )

    pdf.section_heading("Recent Monitoring Entries")
    if not monitoring:
        pdf.paragraph("No monitoring logs recorded.", size=9, color="#627D98")
    else:
        for m in monitoring[:8]:
            val = f" [{m['numeric_value']} {m.get('unit', '')}]" if m.get("numeric_value") is not None else ""
            pdf.paragraph(f"[{str(m.get('severity', '')).upper()}] {m.get('title', '')}{val} — {m.get('details', '')}", size=8.3)

    return pdf.build()
