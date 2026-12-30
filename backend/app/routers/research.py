"""Module 9: Research, Fairness, Explainability & Uncertainty-Aware Analytics."""
from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import ResearchMetadata
from ..services.ai_pipeline import load_evaluation_report

router = APIRouter(prefix="/api/research", tags=["Module 9: Research & Fairness"])

RESEARCH_PILLARS = [
    {
        "code": "A",
        "title": "Multi-Region Observation",
        "existing": "Prior mobile bilirubin studies predominantly analyzed single-region captures (either sclera or forehead/sternum).",
        "proposed": "Treat sclera as primary observation and face/skin/palm as supplementary quality-gated context — never treating nails/tongue as standalone indicators.",
        "status": "Implemented (OpenCV ROI + quality gating); clinical pairing pending future study.",
    },
    {
        "code": "B",
        "title": "Lighting Robustness",
        "existing": "Ambient incandescent/fluorescent light casts strongly distort RGB yellowing indices.",
        "proposed": "Explicit gray-world ambient cast estimation, exposure/glare checks, and retake prompting before visual observation.",
        "status": "Implemented + stress-tested across 4 simulated lighting regimes.",
    },
    {
        "code": "C",
        "title": "Skin-Pigmentation Fairness",
        "existing": "Surface skin colorimetry suffers systematic bias across melanin levels when pigmentation isn't audited.",
        "proposed": "Exclude pigmentation from predictive training features while auditing sensitivity, specificity, and ROC-AUC across Fitzpatrick I–II, III–IV, and V–VI groups.",
        "status": "Audited on synthetic benchmark; real Fitzpatrick-labelled clinical audit required.",
    },
    {
        "code": "D",
        "title": "Cross-Device Consistency",
        "existing": "Smartphone ISP pipelines vary widely in white balance, saturation, and sensor gain.",
        "proposed": "Track device metadata alongside chromatic indices and quantify mean score shift under simulated warm/cool/compressed camera profiles.",
        "status": "Simulated perturbation audit implemented.",
    },
    {
        "code": "E",
        "title": "Explainable AI (XAI)",
        "existing": "Black-box risk scores fail to show clinicians what drove an output.",
        "proposed": "Baseline-referenced marginal (leave-one-feature-replaced) attribution showing each biomarker/symptom's contribution vs cohort median.",
        "status": "Implemented live per assessment.",
    },
    {
        "code": "F",
        "title": "Missing-Data Handling",
        "existing": "Real-world patients rarely have complete LFT panels + camera captures simultaneously.",
        "proposed": "Training-fit median imputation pipelines paired with explicit missing-field reporting and stress-test degradation curves.",
        "status": "Implemented + stress-tested across 5 missingness scenarios.",
    },
    {
        "code": "G",
        "title": "Uncertainty-Aware Assessment",
        "existing": "Many consumer health apps display confident scores even on blurry or incomplete inputs.",
        "proposed": "Dedicated JAUVI Reliability Scorecard separating information quality/completeness from medical risk, returning 'inconclusive' when inputs are insufficient.",
        "status": "Implemented across all assessment workflows.",
    },
    {
        "code": "H",
        "title": "Age-Specific Assessment",
        "existing": "Mixing adult and neonatal logic creates severe clinical safety hazards.",
        "proposed": "Hard architectural separation: Adult ML benchmark vs deterministic AAP 2022–aligned neonatal guideline reference.",
        "status": "Implemented and enforced in API logic.",
    },
]


@router.get("/overview")
def get_research_overview(db: Session = Depends(get_db)):
    eval_report = load_evaluation_report()
    datasets = db.query(ResearchMetadata).filter(ResearchMetadata.category == "dataset").all()
    return {
        "research_theme": "Accessible, Explainable and Uncertainty-Aware Multimodal Jaundice Health Assessment",
        "pillars": RESEARCH_PILLARS,
        "evaluation": eval_report,
        "datasets": [
            {
                "code": d.code,
                "title": d.title,
                "source_org": d.source_org,
                "year_or_date": d.year_or_date,
                "population": d.population,
                "region": d.region,
                "license_or_access": d.license_or_access,
                "payload": d.payload or {},
                "limitations": d.limitations,
            }
            for d in datasets
        ],
    }
