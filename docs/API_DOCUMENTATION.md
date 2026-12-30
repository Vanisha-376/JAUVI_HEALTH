# JAUVI HEALTH — REST API Documentation

Base URL (local): `http://127.0.0.1:8000`  
Interactive OpenAPI / Swagger UI: `http://127.0.0.1:8000/docs`

All protected endpoints require `Authorization: Bearer <access_token>`.

## Production email configuration

Set `JAUVI_SMTP_HOST`, `JAUVI_SMTP_PORT`, `JAUVI_SMTP_USERNAME`, `JAUVI_SMTP_PASSWORD`, and
`JAUVI_SMTP_FROM_EMAIL` in the backend deployment environment. `JAUVI_SMTP_STARTTLS` must be
enabled. Never commit SMTP credentials. In development only, sign-in and recovery codes are
returned as demo previews; production responses never contain those codes.

For production frontend builds, configure `VITE_API_BASE` with the deployed backend origin.
The Vite development server proxies `/api` to `http://127.0.0.1:8000`.

| Module | Method | Endpoint | Access | Purpose |
|---|---|---|---|---|
| System | `GET` | `/api/health` | Public | Health check & safety disclaimer |
| Dashboard | `GET` | `/api/dashboard/summary` | Auth | Role-scoped overview counts, profiles, assessments, reminders |
| **1. Auth** | `POST` | `/api/auth/register` | Public | Register safe public roles only (`general_user`, `patient`, `caregiver`) |
| 1. Auth | `POST` | `/api/auth/demo-login` | Local development only | With `JAUVI_DEMO_EMAIL_LOGIN_ENABLED=true`, accept a syntactically valid email and issue a session for the shared synthetic patient demo account; the entered email is not verified or stored |
| 1. Auth | `POST` | `/api/auth/login-code/request` | Public | Send a time-limited email code to an eligible public account; non-production returns a demo-only code |
| 1. Auth | `POST` | `/api/auth/login-code/verify` | Public | Verify one-time email code, issue JWT & create revocable session |
| 1. Auth | `POST` | `/api/auth/login` | Public | Verify password, issue JWT & create revocable session (Admin and existing password-based accounts) |
| 1. Auth | `POST` | `/api/auth/logout` | Auth | Revoke current JWT session `jti` |
| 1. Auth | `POST` | `/api/auth/password-reset/request` | Public | Issue time-limited hashed reset token |
| 1. Auth | `POST` | `/api/auth/password-reset/confirm` | Public | Confirm token, update password, revoke all active sessions |
| 1. Auth | `GET/PATCH/DELETE` | `/api/auth/me` | Auth | Read profile, update mode/language/privacy, or permanently erase account |
| 1. Auth | `GET` | `/api/auth/sessions` | Auth | View recent sessions |
| **2. Info** | `GET` | `/api/info/overview` | Public | Educational modules, WHO/UNICEF/CDC/AAP guidelines, scoped stats |
| **3. Patients** | `GET/POST` | `/api/patients` | Auth | List authorized profiles; create Adult, Child, or Newborn profile |
| 3. Patients | `GET/PUT/DELETE` | `/api/patients/{id}` | Auth | Read, update, or delete authorized profile |
| **4. Camera** | `POST` | `/api/camera/analyze` | Auth | Multipart image upload; OpenCV IQA + ROI detection + annotated preview |
| 4. Camera | `GET` | `/api/camera/history/{patient_id}` | Auth | Retrieve saved observation history |
| **5. Reports** | `GET` | `/api/reports/capabilities` | Public | Report active PDF/OCR extraction engines |
| 5. Reports | `POST` | `/api/reports/upload` | Auth | Upload PDF/JPG/PNG (magic-byte + SHA-256 dedupe) & extract markers |
| 5. Reports | `POST` | `/api/reports/manual-entry` | Auth | Direct manual lab entry marked verified |
| 5. Reports | `GET` | `/api/reports/patient/{patient_id}` | Auth | List patient reports & extracted lab values |
| 5. Reports | `PATCH` | `/api/reports/lab-values/{id}` | Auth | Edit/verify extracted lab values |
| 5. Reports | `DELETE` | `/api/reports/{id}` | Auth | Delete report |
| **6. Assessment** | `POST` | `/api/assessments/run` | Auth | Execute age-specific workflow + explainability + Reliability Scorecard |
| 6. Assessment | `GET` | `/api/assessments/patient/{patient_id}` | Auth | Retrieve assessment history |
| 6. Assessment | `POST` | `/api/assessments/{id}/acknowledge` | Clinician/Admin | Record clinician review acknowledgement |
| **7. Monitoring** | `GET` | `/api/monitoring/patient/{patient_id}` | Auth | Timeline, bilirubin trend, appointments & assessments |
| 7. Monitoring | `POST` | `/api/monitoring/records` | Auth | Log symptom, bilirubin, observation, or feeding record |
| 7. Monitoring | `POST` | `/api/monitoring/records/{id}/acknowledge` | Clinician/Admin | Clinician acknowledges entry |
| 7. Monitoring | `POST/PATCH` | `/api/monitoring/appointments` | Auth | Create or update appointment status |
| 7. Monitoring | `GET/POST` | `/api/monitoring/notifications` | Auth | List or mark notifications read |
| **8. Assistant** | `GET/DELETE` | `/api/assistant/history` | Auth | Load or clear conversation history + quick prompts |
| 8. Assistant | `POST` | `/api/assistant/ask` | Auth | Grounded multilingual Q&A (EN/TA/HI) + red-flag check |
| **9. Research** | `GET` | `/api/research/overview` | Public | 8 pillars, computed evaluation JSON, fairness & dataset registry |
| **10. Admin** | `GET` | `/api/admin/reports/patient/{id}/pdf` | Auth | Download branded A4 PDF summary |
| 10. Admin | `GET` | `/api/admin/reports/patient/{id}/csv` | Auth | Download CSV export |
| 10. Admin | `GET` | `/api/admin/system-summary` | Prof/Research/Admin | Record counts, DB backend, OCR status |
| 10. Admin | `GET/PATCH` | `/api/admin/users` | Admin | Manage user roles & activation |
| 10. Admin | `GET` | `/api/admin/audit-logs` | Admin | Security & RBAC audit trail |
| 10. Admin | `GET` | `/api/admin/datasets` | Prof/Research/Admin | Dataset metadata registry |
