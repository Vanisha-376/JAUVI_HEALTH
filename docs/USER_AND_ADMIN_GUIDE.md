# JAUVI HEALTH — User & Administrator Guide

## User Guide (Patients, Parents & Caregivers)
1. **Sign In / Register:** Register as a Patient, Parent/Caregiver, or General User (or explore using clearly labelled Demo accounts).
2. **Choose Mode & Language:** Use the top bar to switch between **Simple Mode** (plain language, large touch targets) and **Professional Mode**, and between **English**, **தமிழ் (Tamil)**, and **हिन्दी (Hindi)**.
3. **Create a Profile (`My Health`):** Choose **Adult**, **Child**, or **Newborn** — each collects only age-relevant details.
4. **Camera Check (`Camera Screening`):** Enable your webcam/camera (or upload an image) in even natural daylight. Follow any retake guidance for blur, darkness, glare, or warm bulb casts.
5. **Lab Reports (`Medical Reports`):** Upload PDF/JPG/PNG lab reports or use **Manual Entry**. Always confirm or edit extracted markers against your original report.
6. **Assessment (`AI Assessment`):** Click **Run Assessment**. Check the **JAUVI Reliability Scorecard** (information completeness — NOT disease risk!) and the plain-language next steps.
7. **Track & Remind (`Monitoring`):** Log symptoms or bilirubin readings, schedule clinic visits, and review notifications.
8. **Ask Questions (`Health Assistant`):** Type or speak questions in English, Tamil, or Hindi, and tap **Listen** for read-aloud audio.
9. **Export (`Reports & Admin`):** Download a clean PDF summary or CSV record export to share with your doctor.

## Administrator Guide
- Sign in with an Administrator account (`admin.demo@jauvi.health` in local demo mode).
- Manage user role assignments and active/disabled statuses under **Reports & Administration**.
- Inspect the **Security Audit Trail** for logins, failed attempts, RBAC denials, uploads, assessments, and exports.
- Run `scripts/backup_db.ps1` regularly to back up the local SQLite database; for production, deploy with `docker-compose.yml` and PostgreSQL 16 with `JAUVI_SEED_DEMO_DATA=false` and a strong `JAUVI_SECRET_KEY`.
