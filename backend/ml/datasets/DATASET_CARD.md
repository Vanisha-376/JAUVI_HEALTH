# JAUVI HEALTH — Dataset Card & Research Integrity Statement

## 1. Adult Experimental Benchmark Dataset (`jauvi_synthetic_adult_benchmark_v1`)

| Attribute | Value |
|---|---|
| **Dataset Name** | `jauvi_synthetic_adult_benchmark_v1` |
| **Source** | Generated reproducibly by `backend/ml/train_models.py` (seed `42`) |
| **License / Access** | Internal open research benchmark (no real patient data) |
| **Population** | Simulated adult cohort (`n = 2,400` unique simulated patients; zero duplicate IDs across splits) |
| **Collection Method** | Parametric Monte Carlo sampling informed by published biochemical reference ranges (total/direct bilirubin, ALT, AST, ALP, symptom prevalence) with realistic biological overlap, sensor noise, missingness, and ambient-lighting perturbations |
| **Features** | `total_bilirubin`, `direct_bilirubin`, `alt`, `ast`, `alp`, `symptom_count`, `dark_urine`, `fatigue`, `scleral_b_star_index`, `age_years`, `prior_liver_history`, `skin_tone_group` (audit-only, NOT used as predictive feature!), `lighting_condition` (audit-only!) |
| **Limitations** | **SYNTHETIC BENCHMARK — NOT REAL CLINICAL EVIDENCE.** Cannot establish clinical sensitivity, specificity, or diagnostic validity. Real-world deployment requires prospective IRB-approved multi-center data with confirmed serum bilirubin labels and Fitzpatrick pigmentation documentation. |
| **Intended Use** | Engineering pipeline verification, algorithm comparison, calibration/uncertainty analysis, missing-data stress testing, and reproducible academic demonstration. |

## 2. Recommended Real-World Public / Controlled Datasets for Future Validation

1. **UCI Indian Liver Patient Dataset (ILPD)** — UCI Machine Learning Repository (CC BY 4.0); adult liver disease cohort containing bilirubin, ALT, AST, ALP, albumin. Limitation: binary liver disease label rather than severity-graded jaundice; regional single-center bias.
2. **Neonate Bilirubin & Digital Photography Research Cohorts** — Peer-reviewed studies (e.g., *BiliCam*, *neoSCB*, *Sclera Jaundice* cohorts). Usually require institutional data-use agreements and ethics approval; must NOT be scraped or used without permission.
3. **Prospective Multi-Site JAUVI Validation Protocol (Proposed)** — Paired smartphone sclera/skin captures under controlled and ambient lighting with simultaneous serum TSB/TcB, device EXIF metadata, and verified Fitzpatrick skin-tone classification.

## 3. Data Splitting & Leakage Prevention

- Strictly **patient-level stratified splitting**: 70% Train (`n=1,680`), 15% Validation (`n=360`), 15% Held-out Test (`n=360`).
- Preprocessing (`SimpleImputer` median + `StandardScaler`) is fitted **only on the training split** inside scikit-learn `Pipeline` objects.
- Protected/audit attributes (`skin_tone_group`, `lighting_condition`) are excluded from model training features and used solely to audit fairness and lighting robustness.
