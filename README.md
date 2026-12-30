# JAUVI HEALTH
### See the Signs. Understand the Risk. Take Action.
**Brand Concept:** *VISION OF CARE* (provisional name & logo pending trademark review)

> **Medical Safety Notice:** JAUVI HEALTH is a healthcare-support and academic research platform, **not** an independently validated diagnostic medical device. A camera cannot confirm or rule out jaundice and must never replace serum bilirubin measurement, laboratory testing, or qualified clinical evaluation — especially in newborns.

---

## Overview

**JAUVI HEALTH** is a completely fresh, full-stack, accessible, explainable, and uncertainty-aware multimodal jaundice health-support platform built across **ten integrated modules**:

1. **Smart Access & Personalized Experience** — Registration, login, logout, password recovery, revocable JWT sessions, scrypt password hashing, 7-role RBAC, **Simple Mode** / **Professional Mode**, language preferences (English, Tamil, Hindi), privacy & DPDP-aligned erasure controls.
2. **Global Jaundice Intelligence** — Reliable public-health education referencing WHO, UNICEF, CDC, AAP 2022, and MoHFW India with explicit definitions, populations, dates, and limitations (zero invented statistics).
3. **Patient & Family Profiles** — Separate, age-appropriate forms for **Adults**, **Children**, and **Newborns** (hours of life, gestational age, birth weight, feeding, phototherapy history, risk factors).
4. **Real-Time Multi-Region Camera Intelligence** — Live WebRTC webcam/mobile camera capture + image upload fallback powered by **OpenCV** Image-Quality Assessment (blur, brightness, exposure, glare, resolution, white-balance cast, ROI framing) and visual observation overlays.
5. **Smart Medical Report Intelligence** — PDF/JPG/JPEG/PNG upload with magic-byte validation, SHA-256 duplicate rejection, text extraction (pypdf / built-in PDF stream parser / optional Tesseract OCR), confidence scoring, manual entry, and mandatory user verification/correction.
6. **Age-Specific AI Health Assessment** — Strictly separated **Adult/Child experimental ML benchmark** (Gradient Boosting selected via validation ROC-AUC, baseline-referenced marginal Shapley-style explanations) and **Newborn AAP 2022–aligned guideline reference** + the **JAUVI Reliability Scorecard**.
7. **Patient Monitoring & Early Warning** — Chronological timeline, Recharts bilirubin chart, symptom/bilirubin/feeding logger, appointments, reminders, notifications, and clinician acknowledgement.
8. **Universal Healthcare Assistant** — Multilingual (**English**, **Tamil**, **Hindi**) retrieval-grounded Q&A with urgent red-flag detection, Web Speech voice input (STT), and read-aloud text-to-speech (TTS).
9. **Research, Fairness & Explainable AI** — Eight research pillars, reproducible algorithm comparison, ROC, calibration, confusion matrix, Fitzpatrick skin-tone fairness audit, lighting robustness, cross-device shift, multimodal ablation, and missing-data stress tests.
10. **Reports, Administration & Security** — Pure-Python branded PDF patient summary export, CSV export, system status, admin-only user/role management, and security audit trails.

---

## Quick Start (Local Development)

### Prerequisites
- Python 3.11+ (tested on Python 3.13)
- Node.js 18+ (tested on Node 22)

### 1. Train & Evaluate ML Artifacts (Optional — pre-generated in repo)
```powershell
python backend/ml/train_models.py
```

### 2. Start Backend API (FastAPI + SQLite default)
```powershell
cd backend
python -m uvicorn app.main:app --reload --port 8000
```
- API Docs: http://127.0.0.1:8000/docs
- Health Check: http://127.0.0.1:8000/api/health

### 3. Start Frontend (React + TypeScript + Vite + Tailwind)
```powershell
cd frontend
npm install
npm run dev
```
- Web App: http://localhost:5173

For production, set `VITE_API_BASE` to the deployed backend origin at frontend build time.
General-user sign-in uses an email verification code; configure the backend SMTP settings
listed in [API_DOCUMENTATION.md](./docs/API_DOCUMENTATION.md). The Vite local development
login can instead accept any syntactically valid email and use the shared synthetic demo
account when `JAUVI_DEMO_EMAIL_LOGIN_ENABLED=true` is set for a development backend. This
does not verify or store the entered email and is disabled in production.

Or run `scripts/start_local.ps1` to launch both servers together.

---

## Evaluation Demo Accounts (Synthetic Data ONLY)

| Role | Email | Password |
|---|---|---|
| Patient (Simple Mode) | `patient.demo@jauvi.health` | `Demo@Jauvi2026!` |
| Parent / Caregiver (Newborn + Child, Tamil default) | `caregiver.demo@jauvi.health` | `Demo@Jauvi2026!` |
| Doctor (Professional Mode) | `doctor.demo@jauvi.health` | `Demo@Jauvi2026!` |
| Researcher (XAI & Fairness) | `researcher.demo@jauvi.health` | `Demo@Jauvi2026!` |
| Administrator | `admin.demo@jauvi.health` | `Admin@Jauvi2026!` |

> All demo accounts and seeded patient profiles are explicitly tagged **`DEMO`** and contain synthetic placeholder records only. Disable seeding in production via `JAUVI_SEED_DEMO_DATA=false`.

---

## Running Automated Tests
```powershell
python backend/tests/test_api.py
```

## Documentation Index
- [Architecture & Diagrams (Mermaid)](docs/ARCHITECTURE_AND_DIAGRAMS.md)
- [API Documentation](docs/API_DOCUMENTATION.md)
- [Database Schema](docs/DATABASE_SCHEMA.md)
- [Academic Project Report (31 Sections)](docs/ACADEMIC_PROJECT_REPORT.md)
- [Research Paper Draft](docs/RESEARCH_PAPER_DRAFT.md)
- [User & Administrator Guide](docs/USER_AND_ADMIN_GUIDE.md)
- [Testing Report](docs/TESTING_REPORT.md)
- [Competition Poster (HTML)](docs/JAUVI_POSTER.html)
- [Presentation Slides Outline](docs/PRESENTATION_SLIDES.md)
- [Live Demo Script & Judge Q&A](docs/DEMO_SCRIPT_AND_QA.md)
- [Dataset Card](backend/ml/datasets/DATASET_CARD.md)
