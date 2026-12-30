# JAUVI HEALTH — 8–10 Minute Live Demo Script & Judge Q&A

## Live Demo Sequence (9 Minutes)
1. **0:00–1:00 — Introduction:** Present JAUVI HEALTH (*VISION OF CARE*), the problem of delayed jaundice recognition, and our strict medical safety boundary.
2. **1:00–1:45 — Smart Access & Professional UI:** Show the branded Sign-In screen, role-based quick demo accounts, switch between **Simple Mode** / **Professional Mode**, and toggle **English / தமிழ் / हिन्दी**.
3. **1:45–2:30 — Patient & Family Profiles:** Open **My Health** and compare the separate **Adult** and **Newborn** (hours of life, gestational age, feeding, phototherapy) profiles.
4. **2:30–3:45 — Live Camera Intelligence:** Open **Camera Screening**, select **Sclera**, show live camera/upload capture, and demonstrate real **OpenCV IQA** (pass vs dark/blurred retake) plus annotated ROI overlay.
5. **3:45–4:45 — Smart Medical Report Intelligence:** Upload a sample text-selectable PDF lab report, show extracted bilirubin/ALT/AST/ALP markers with confidence, demonstrate duplicate rejection, and confirm/verify values.
6. **4:45–6:00 — Age-Specific AI & Reliability Scorecard:** Run **AI Assessment** on the Adult profile (show Shapley-style bar chart & Scorecard), then switch to the **Newborn** profile and show how missing bilirubin yields `INCONCLUSIVE` while high TSB triggers `URGENT CLINICAL EVALUATION`.
7. **6:00–6:45 — Monitoring & Early Warning:** Show the chronological timeline, Recharts bilirubin chart, and appointment reminders.
8. **6:45–7:30 — Multilingual Healthcare Assistant:** Ask a question in Tamil or Hindi, trigger an urgent red-flag notice, and demonstrate **Listen** (TTS).
9. **7:30–8:30 — Research & Fairness Dashboard:** Walk through the 8 research pillars, model comparison, ROC/calibration curves, Fitzpatrick fairness audit, and missing-data degradation.
10. **8:30–9:15 — PDF Report, Admin & Conclusion:** Export the branded A4 PDF summary, briefly show Admin RBAC & audit trail, and conclude with future prospective validation goals.

## Anticipated Judge Questions & Accurate Answers
- **Q1: Can your app diagnose jaundice from an eye photo?**  
  *A:* No. Camera observations record experimental visual indicators with image-quality feedback only. Ambient lighting, camera sensors, and pigmentation distort color; laboratory bilirubin measurement and clinical evaluation are always required — especially for newborns.
- **Q2: Why are your ML metrics so high — did you fabricate or leak data?**  
  *A:* No. All metrics are computed reproducibly by `backend/ml/train_models.py` on a strictly patient-level stratified split (`70/15/15`) of a **clearly labelled synthetic benchmark dataset** with 4% label noise and realistic missingness. We explicitly do NOT claim these as real clinical validation metrics.
- **Q3: What is genuinely innovative compared to existing apps?**  
  *A:* Rather than claiming standard classifiers or OpenCV as inventions, our contribution is the **integrated, safety-bounded orchestration**: the **JAUVI Reliability Scorecard** separating information quality from medical risk, hard architectural separation of adult vs AAP 2022–aligned newborn workflows, mandatory human verification of OCR values, and built-in fairness/lighting/missingness auditing.
- **Q4: How do you handle newborns safely?**  
  *A:* Adult ML models are never applied to newborns. Newborns use a separate deterministic guideline-reference workflow requiring exact age in hours, gestational age, and measured bilirubin (TSB/TcB); incomplete data explicitly returns `INCONCLUSIVE`, and camera checks always show a critical newborn warning.
- **Q5: How is user data protected?**  
  *A:* `scrypt` password hashing, revocable JWT sessions, strict RBAC blocking self-assigned privileged roles, magic-byte file validation, SHA-256 deduplication, audit trails, consent tracking, and DPDP-aligned permanent account deletion.
