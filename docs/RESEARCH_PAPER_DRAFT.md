# JAUVI HEALTH — Research Paper Draft (IEEE/ACM-Style Structure)

**Title:** *Accessible, Explainable, and Uncertainty-Aware Multimodal Jaundice Health Assessment: Design and Benchmarking of the JAUVI HEALTH Platform*

## Abstract
Visual assessment of jaundice is known to be unreliable across ambient lighting conditions, camera sensors, and skin pigmentation groups. Yet existing consumer-facing screening apps frequently output uncalibrated confidence scores without disclosing data gaps, lighting distortions, or age-specific clinical boundaries. We present **JAUVI HEALTH**, an open, modular, ten-module healthcare-support platform implementing real-time OpenCV image-quality gating, verified laboratory report ingestion, strictly separated adult ML and neonatal AAP 2022–aligned guideline workflows, baseline-referenced marginal explainability, and a dedicated **Reliability Scorecard** that decouples information completeness from medical risk. We evaluate four standard classifiers (Logistic Regression, Decision Tree, Random Forest, Gradient Boosting) on a reproducible, patient-level synthetic adult benchmark (`n=2,400`, seed `42`) with explicit missing-data, ambient-lighting, cross-device, and Fitzpatrick-group fairness audits. Results illustrate realistic degradation under missing laboratory panels and highlight why camera-only outputs cannot replace bilirubin testing.

## I. Introduction & Motivation
Severe hyperbilirubinemia remains a preventable cause of neonatal neurological injury in low-resource settings, while adult jaundice signals diverse hepatobiliary disorders requiring laboratory workup. The challenge is not merely predictive accuracy — it is **responsible uncertainty communication**, age-specific safety separation, and accessible deployment across languages and device tiers.

## II. Related Work & Research Gap
Prior mobile studies investigate scleral or dermal colorimetry under controlled illumination, while tabular ML works (e.g., UCI ILPD) classify liver disease without image quality gating or neonatal separation. To our knowledge, few student/open healthcare architectures combine quality-gated multi-region capture, mandatory OCR verification, exact age-separated workflows, and an explicit non-diagnostic **Reliability Scorecard** in one end-to-end deployable system.

## III. System Methodology
1. **Quality-Gated Multi-Region CV Pipeline:** Sclera (primary) and face/skin/palm (supplementary) analyzed via Laplacian blur variance, exposure/clipping histograms, gray-world ambient cast estimation, Haar-cascade ROI detection, inclusive YCrCb tissue masking, and white-balanced CIELAB `b*` observation indices.
2. **Human-in-the-Loop Report Ingestion:** Magic-byte validation, SHA-256 deduplication, PDF/image extraction, confidence scoring, and mandatory user verification before lab values feed assessments.
3. **Age-Separated Inference:** Hard boundary between adult ML (`Pipeline`: median imputation → scaling → classifier) and deterministic neonatal guideline bands indexed by postnatal hours, gestational age, and neurotoxicity risk factors.
4. **JAUVI Reliability Scorecard:** Weighted composite of image quality, verified lab availability, profile completeness, and validation status — explicitly yielding `inconclusive` when neonatal bilirubin or core data is absent.

## IV. Experimental Protocol & Results (Synthetic Benchmark)
Using a patient-level stratified `70/15/15` split (`train=1,680`, `val=360`, `test=360`) with 4% label noise and realistic missingness (6–16%), Gradient Boosting achieved validation-selected performance of **Test Accuracy 0.950, Sensitivity 0.909, Specificity 0.971, F1 0.924, ROC-AUC 0.943, and Brier 0.043**. Full per-group fairness, lighting, cross-device, ablation, and missing-data degradation tables are generated automatically by `backend/ml/train_models.py` into `backend/ml/artifacts/evaluation_report.json`.

## V. Ethical, Safety & Validity Limitations
We emphasize that **no real clinical validation is claimed**. Real-world deployment requires prospective IRB-approved multi-center data collection pairing standardized reference color cards, device metadata, Fitzpatrick skin-tone classification, and simultaneous serum TSB measurements.

## VI. Conclusion
By prioritizing uncertainty transparency, age-specific safety boundaries, multilingual accessibility, and reproducible auditing over inflated diagnostic claims, JAUVI HEALTH establishes a credible engineering foundation for future clinical research in jaundice health-support technology.
