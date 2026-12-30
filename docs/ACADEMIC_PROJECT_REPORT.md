# JAUVI HEALTH — Final-Year Academic Project Report
### *See the Signs. Understand the Risk. Take Action.*

---

## 1. Project Title
**JAUVI HEALTH: An Accessible, Explainable, and Uncertainty-Aware Multimodal Jaundice Health-Support Platform**

## 2. Abstract
Jaundice is a visible clinical sign of elevated bilirubin affecting adults, children, and newborns worldwide. While mild physiological neonatal jaundice is common, delayed recognition of severe hyperbilirubinemia or underlying adult hepatobiliary disease can lead to preventable morbidity. JAUVI HEALTH presents a fresh, integrated ten-module healthcare-support and research platform combining (1) role-based smart access with Simple and Professional modes, (2) source-verified global jaundice education, (3) age-specific Adult, Child, and Newborn profiles, (4) OpenCV multi-region camera image-quality assessment and observation indexing, (5) medical-report parsing with mandatory human verification, (6) strictly separated Adult ML benchmark and AAP 2022–aligned neonatal guideline workflows, (7) chronological patient monitoring, (8) a multilingual (English, Tamil, Hindi) grounded healthcare assistant, (9) a fairness, lighting, cross-device, and missingness research suite, and (10) branded PDF/CSV reporting and security auditing. A key engineering contribution is the **JAUVI Reliability Scorecard**, which separates information quality and completeness from medical risk so uncertain inputs yield an explicit `inconclusive` status rather than overconfident predictions. The system is explicitly positioned as a research and healthcare-support prototype, not a validated diagnostic device.

## 3. Introduction
Bilirubin accumulates when red blood cell breakdown exceeds hepatic processing or biliary excretion. Visible yellowing typically presents first in the sclera before the skin, yet human visual estimation is unreliable across lighting environments and skin pigmentation. JAUVI HEALTH bridges patient education, structured medical record organization, camera quality gating, explainable modeling, and timely escalation guidance inside one calm, accessible interface.

## 4. Problem Statement
Existing consumer jaundice apps frequently suffer from five critical gaps: (a) claiming diagnostic accuracy from uncalibrated smartphone images, (b) mixing adult and neonatal clinical logic, (c) failing to handle poor lighting, blur, or missing laboratory data, (d) presenting opaque scores without explanations or uncertainty indicators, and (e) lacking multilingual, low-literacy accessibility and role-appropriate security.

## 5. Existing System
Current approaches fall into: (i) clinical laboratory measurement (serum Total/Direct Bilirubin, ALT, AST, ALP), (ii) hospital transcutaneous bilirubinometry (TcB) devices, (iii) standalone single-region smartphone colorimetry research prototypes, and (iv) static web health articles.

## 6. Limitations of Existing Approaches
- Serum testing is accurate but requires clinic access and turnaround time.
- TcB meters are costly and unavailable in many community or home settings.
- Consumer photo apps often lack ambient-light/glare rejection, skin-pigmentation fairness audits, and uncertainty signaling.
- Most academic prototypes omit patient records, report OCR verification, multilingual guidance, and clinical review workflows.

## 7. Proposed System
JAUVI HEALTH integrates all ten required workflows around one shared PostgreSQL-ready SQLAlchemy database and FastAPI REST architecture, enforcing strict medical safety boundaries (never diagnosing, never using camera screening to rule out neonatal jaundice, and never trusting unverified OCR output silently).

## 8. Objectives
1. Build a unified, responsive, accessible healthcare-support platform with ten connected modules.
2. Provide real-time OpenCV Image-Quality Assessment (IQA) with automatic retake feedback.
3. Implement PDF/image lab report extraction with explicit confidence and mandatory user verification.
4. Separate adult experimental ML assessment from AAP 2022–aligned neonatal guideline logic.
5. Introduce the **JAUVI Reliability Scorecard** separating data reliability from disease risk.
6. Audit lighting robustness, skin-pigmentation fairness, cross-device variance, and missing-data degradation reproducibly.
7. Support English, Tamil, and Hindi with voice input/output and Simple/Professional modes.

## 9. Literature Review (Foundational Public-Health & Research Basis)
- **AAP 2022 Hyperbilirubinemia Clinical Practice Guideline** (*Pediatrics*, 2022;150(3):e2022058859): Establishes hour-specific TSB/TcB thresholds by gestational age and neurotoxicity risk factors; explicitly notes visual inspection alone is unreliable.
- **WHO Recommendations on Newborn Health** & **Global Hepatitis Report (2024)**: Highlights danger signs requiring prompt referral and preventable viral hepatitis causes.
- **Bhutani et al. (2013)** & **Olusanya et al. (2015)**: Document the disproportionate burden of severe neonatal hyperbilirubinemia in low- and middle-income regions with delayed access to screening and phototherapy.
- **CDC & MedlinePlus Liver Function Guidance**: Defines biochemical bilirubin/liver enzyme panels and hepatitis prevention.

## 10. Research Gap
Few accessible academic prototypes unify multi-region image-quality gating, verified OCR lab ingestion, age-specific neonatal safety separation, baseline-referenced explainability, and explicit information-quality scoring inside one reproducible, fairness-audited platform.

## 11. Novel Contribution (Accurately Scoped)
JAUVI HEALTH does **not** claim standard algorithms (Logistic Regression, Random Forest, Gradient Boosting, OpenCV Haar cascades, CIELAB conversion) as original inventions. The engineering and research contribution is their **integrated, safety-bounded, uncertainty-aware orchestration**: specifically, the **JAUVI Reliability Scorecard**, hard architectural separation of adult vs neonatal workflows, mandatory OCR verification gating, and unified multi-axis robustness/fairness auditing.

## 12. System Architecture
See [ARCHITECTURE_AND_DIAGRAMS.md](ARCHITECTURE_AND_DIAGRAMS.md) for full architecture, DFD, ER, Use-Case, Activity, and Sequence diagrams.

## 13. Technology Stack
- **Frontend:** React 18, TypeScript, Vite 6, Tailwind CSS v4, Lucide Icons, Recharts.
- **Backend:** Python 3.13, FastAPI, Pydantic v2, SQLAlchemy 2.x, PyJWT, stdlib `hashlib.scrypt`.
- **Database:** SQLite (WAL + FK enforcement, dev default) / PostgreSQL 16 (production Docker Compose).
- **AI/ML:** NumPy, Pandas, SciPy, Scikit-learn (Logistic Regression, Decision Tree, Random Forest, Gradient Boosting), Joblib.
- **Computer Vision:** OpenCV (`cv2`) Haar cascades, Laplacian blur variance, CIELAB/YCbCr/HSV analysis.
- **Documents & Voice:** Built-in PDF stream parser + optional `pypdf`/`pytesseract`, pure-Python PDF 1.4 generator, browser WebRTC `getUserMedia` and Web Speech API.

## 14. Module Descriptions
Covers all ten modules documented in [README.md](../README.md) and [API_DOCUMENTATION.md](API_DOCUMENTATION.md).

## 15–19. DFD, Use-Case, Activity, Sequence & Database ER Diagrams
Provided in full Mermaid syntax in [ARCHITECTURE_AND_DIAGRAMS.md](ARCHITECTURE_AND_DIAGRAMS.md) and [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md).

## 20. AI Methodology
Four candidate models were evaluated on a strictly patient-level stratified split (`70% / 15% / 15%`, seed `42`) with training-fit `SimpleImputer(strategy='median')` and `StandardScaler` inside scikit-learn `Pipeline` objects to eliminate leakage. Model selection used **validation ROC-AUC** only. Local explanations use baseline-referenced marginal (leave-one-feature-replaced) attribution vs training medians.

## 21. Computer-Vision Methodology
Multi-region pipeline (`sclera` primary; `face`, `skin`, `palm` supplementary). Computes Laplacian variance (blur), grayscale intensity/std (exposure/contrast), highlight/shadow fractions, gray-world warm/cool ambient cast index, Haar cascade ROI detection with explicit fallback labeling, tissue pixel masking inclusive across skin tones, and gray-world white-balanced CIELAB `b*` observation index.

## 22. Dataset Descriptions
Documented transparently in [DATASET_CARD.md](../backend/ml/datasets/DATASET_CARD.md). Metrics reflect `jauvi_synthetic_adult_benchmark_v1` (`n=2,400` simulated adults) — **not** real clinical patient records.

## 23. Experimental Methodology
Reproducible execution via `python backend/ml/train_models.py` generates `adult_model_bundle.joblib` and `evaluation_report.json`, covering: (A) multimodal ablation, (B) lighting robustness across 4 regimes, (C) fairness across Fitzpatrick I–II / III–IV / V–VI audit groups, (D) cross-device camera gain/offset shifts, and (F) missing-data stress tests.

## 24. Evaluation Metrics
Accuracy, Precision, Recall (Sensitivity), Specificity, F1-score, ROC-AUC, Brier Score (calibration), Confusion Matrix, and 5-fold cross-validated ROC-AUC.

## 25. Actual Computed Results (Synthetic Benchmark ONLY)
Executed directly from `backend/ml/train_models.py` (held-out test set, `n=360`):

| Model | Test Acc | Precision | Sensitivity | Specificity | F1 | ROC-AUC | Brier |
|---|---|---|---|---|---|---|---|
| Logistic Regression | 0.950 | 0.964 | 0.884 | 0.983 | 0.922 | 0.942 | 0.047 |
| Decision Tree | 0.936 | 0.946 | 0.860 | 0.975 | 0.900 | 0.938 | 0.058 |
| Random Forest | 0.956 | 0.957 | 0.909 | 0.979 | 0.932 | 0.943 | 0.050 |
| **Gradient Boosting (Selected via Val AUC)** | **0.950** | **0.940** | **0.909** | **0.971** | **0.924** | **0.943** | **0.043** |

*Reminder: Synthetic benchmark results verify software pipeline integrity only and are NOT clinical validation figures.*

## 26. Security Considerations
- `hashlib.scrypt` password hashing with random per-user salt and constant-time comparison.
- PyJWT access tokens backed by revocable `user_sessions` table.
- Strict RBAC: public registration denies `doctor`, `nurse`, `researcher`, and `admin`.
- Magic-byte file-type inspection, size limits, sanitized filenames, path-traversal guards, SHA-256 deduplication.
- Security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`), immutable `audit_logs`, explicit consent timestamps, and DPDP-aligned account erasure. (Formal legal compliance audit not yet claimed.)

## 27. Accessibility Considerations
English, Tamil (`தமிழ்`), and Hindi (`हिन्दी`); Simple Mode vs Professional Mode; high-contrast option; semantic focus outlines and keyboard-accessible modals; screen-reader ARIA labels; non-color-only status badges; Web Speech STT & TTS; responsive mobile/tablet/desktop layouts.

## 28. Medical Limitations
Not a diagnostic device; camera images cannot confirm or rule out jaundice or measure blood bilirubin; newborn jaundice can escalate rapidly; synthetic ML benchmark cannot replace prospective multi-center IRB-approved clinical data; OCR output requires manual confirmation.

## 29. Future Enhancements
- IRB-approved paired smartphone/serum-bilirubin validation cohort with color calibration card (e.g., Macbeth/gray reference).
- Native mobile app with offline-first encrypted SQLite sync for low-bandwidth community health workers.
- Full official AAP 2022 nomogram plotting inside authorized clinician workflows.
- Expanded regional languages and hospital HL7 FHIR integration.

## 30. Conclusion
JAUVI HEALTH demonstrates how accessible UI/UX, OpenCV quality gating, verified document ingestion, age-specific clinical safety boundaries, explainable AI, and uncertainty-aware reliability scoring can work together in one coherent, responsible healthcare-support platform.

## 31. References
1. Kemper AR, et al. *Clinical Practice Guideline Revision: Management of Hyperbilirubinemia in the Newborn Infant 35 or More Weeks of Gestation.* Pediatrics. 2022;150(3):e2022058859.
2. World Health Organization (WHO). *Global Hepatitis Report 2024* & *Newborn Health Recommendations*.
3. Centers for Disease Control and Prevention (CDC). *Viral Hepatitis Guidance*. https://www.cdc.gov/hepatitis/
4. UNICEF. *Newborn Health & Every Newborn Action Plan Resources*. https://www.unicef.org/health/newborn-health
5. Bhutani VK, et al. *Neonatal hyperbilirubinemia and Rhesus disease of the newborn: incidence and impairment estimates.* Pediatric Research. 2013;74(Suppl 1):86–100.
6. Olusanya BO, et al. *Management of late-preterm and term infants with hyperbilirubinaemia in resource-constrained settings.* BMC Pediatrics. 2015;15:39.
7. Ministry of Health & Family Welfare (MoHFW), India. *National Viral Hepatitis Control Programme (NVHCP)* & *Facility-Based Newborn Care (FBNC)*.
