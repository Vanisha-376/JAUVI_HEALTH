# JAUVI HEALTH — Automated Testing & QA Report

**Executed:** 2026-12-30  
**Environment:** Windows 11, Python 3.13.3, Node.js v22.20.0

## 1. Backend End-to-End Test Suite (`python backend/tests/test_api.py`)
**Result: 4 / 4 Test Suites PASSED (6.395 s)**

| Suite | Verified Capabilities | Status |
|---|---|---|
| `test_01_health_and_info_and_research` | `/api/health`, WHO/UNICEF/CDC/AAP guidelines, 8 research pillars, live ML evaluation JSON | PASS |
| `test_02_rbac_blocks_privilege_escalation_on_register` | Blocks self-registration as `admin` (`403 Forbidden`) | PASS |
| `test_03_full_patient_camera_report_assessment_monitoring_pdf_flow` | Patient registration, admin endpoint denial (`403`), Adult & Newborn profiles, OpenCV IQA (good vs dark/blurred/warm-cast `retake`), newborn camera warning, PDF lab extraction (`>=4` markers, unverified default), SHA-256 duplicate rejection (`409`), spoofed magic-byte rejection (`400`), user verification, Adult ML assessment, Newborn missing-bilirubin `INCONCLUSIVE`, Newborn elevated-TSB `URGENT CLINICAL`, EN/TA/HI assistant + urgent red-flag trigger, monitoring log, `%PDF-1.4` summary export, CSV export, logout JWT revocation (`401`) | PASS |
| `test_04_admin_and_clinician_workflows_and_password_recovery` | Admin login, user listing, audit trail population, password reset request + confirm token rotation | PASS |

## 2. Frontend TypeScript & Production Build (`tsc && vite build`)
**Result: PASSED (0 TypeScript errors, 0 npm vulnerabilities)**
- `dist/index.html` — 0.82 kB (gzip 0.49 kB)
- `dist/assets/index-*.css` — 34.87 kB (gzip 7.27 kB)
- `dist/assets/index-*.js` — 717.21 kB (gzip 197.30 kB)
- Built in 6.65s

## 3. ML Reproducibility (`python backend/ml/train_models.py`)
**Result: PASSED (Synthetic adult benchmark `n=2,400`, held-out test `n=360`)**
- Gradient Boosting (selected via validation ROC-AUC): Acc `0.950`, Sens `0.909`, Spec `0.971`, F1 `0.924`, ROC-AUC `0.943`, Brier `0.043`.
- Artifacts saved: `backend/ml/artifacts/adult_model_bundle.joblib`, `evaluation_report.json`.

## 4. Known Scope Limitations
- Live browser WebRTC webcam capture & Web Speech STT/TTS require an interactive browser session on `https://` or `http://localhost` (graceful upload/text fallbacks included).
- Image OCR requires Tesseract binary on the host OS; text-selectable PDFs work out of the box via the built-in PDF stream parser.

## 5. Authentication Phase Update (2026-12-31)

- Added one-time email-code verification for general accounts, with hashed codes, expiry, attempt limits, one-time use, and generic responses that avoid account enumeration.
- Added explicitly enabled local-only email demo login. Any syntactically valid email opens the shared synthetic patient demo account; the entered email is not stored, the account cannot gain Admin privileges, and the endpoint rejects production or disabled configurations.
- Admin sign-in remains password-protected. Production email delivery requires SMTP environment configuration; code previews are development-only.
- Registration no longer treats consent as accepted when the API caller omits the consent field.
- Backend end-to-end suite: **4 / 4 passed**, including OTP success, replay rejection, passwordless endpoint rejection, Admin password login, and password recovery.
- Frontend TypeScript check and production build: **passed**. The built JavaScript chunk remains above Vite's 500 kB advisory threshold.
- Deployment is **not verified**: the Render API and web URLs currently configured in the project returned HTTP 404 during this audit. A working deployed API URL and production SMTP configuration are still required.
