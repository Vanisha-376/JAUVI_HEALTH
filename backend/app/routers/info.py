"""Module 2: Global Jaundice Intelligence — verified educational content, guidelines & scoped statistics."""
from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import ResearchMetadata

router = APIRouter(prefix="/api/info", tags=["Module 2: Global Jaundice Intelligence"])

EDUCATION_SECTIONS = [
    {
        "id": "overview",
        "title": "What is Jaundice?",
        "summary": "Jaundice (icterus) is a yellowish tint of the whites of the eyes (sclera), mucous membranes, or skin caused by elevated bilirubin in the bloodstream. It is a clinical sign of an underlying condition — not a standalone disease.",
        "points": [
            "Bilirubin is a yellow pigment produced naturally as old red blood cells break down.",
            "Normally, the liver processes bilirubin and removes it through bile and stool.",
            "Visible yellowing often appears first in the sclera (whites of the eyes) before the skin.",
            "Laboratory testing (serum Total, Direct, and Indirect bilirubin) is required to measure bilirubin accurately.",
        ],
    },
    {
        "id": "types",
        "title": "Types & Causes of Jaundice",
        "summary": "Clinicians broadly group jaundice by where the disruption occurs along bilirubin processing.",
        "points": [
            "Pre-hepatic (hemolytic): Faster-than-usual breakdown of red blood cells (e.g., hemolytic anemia, blood-group incompatibility in newborns).",
            "Hepatic (hepatocellular): Reduced liver processing capacity (e.g., viral hepatitis A/B/C/E, alcohol-related injury, medication toxicity, metabolic conditions).",
            "Post-hepatic (obstructive / cholestatic): Blocked bile ducts preventing bilirubin drainage (e.g., gallstones, biliary stricture, pancreatic masses).",
        ],
    },
    {
        "id": "signs",
        "title": "Common Visible Signs & Associated Symptoms",
        "summary": "Visible signs alone cannot determine the cause or severity of jaundice.",
        "points": [
            "Yellow tint in the whites of the eyes (primary observational sign) or skin.",
            "Dark tea- or cola-colored urine and pale/clay-colored stools.",
            "Unusual fatigue, loss of appetite, nausea, itching (pruritus), or upper-right abdominal discomfort.",
            "Note on nails & tongue: They may be observed educationally, but poor vascular reliability means they must NOT be treated as standalone jaundice indicators.",
        ],
    },
    {
        "id": "age_groups",
        "title": "Adult, Childhood & Newborn Differences",
        "summary": "Age completely changes the clinical context, common causes, and urgency thresholds.",
        "points": [
            "Adults: Often linked to viral hepatitis, gallstones, medications, alcohol, or liver disease; evaluate with full LFT panel and physician exam.",
            "Children: Causes include viral infections, inherited conditions, or hemolysis; always review lab ranges with a pediatrician.",
            "Newborns: Common after 24 hours due to immature liver enzymes, but severe elevations can rapidly cause neurological harm (kernicterus). Jaundice in the first 24 hours, poor feeding, fever, or lethargy is an EMERGENCY.",
        ],
    },
    {
        "id": "prevention",
        "title": "Prevention, Awareness & Medical Evaluation",
        "summary": "Preventable causes can be reduced with vaccination, safe hygiene, and timely testing.",
        "points": [
            "Hepatitis A & B vaccination per national immunization schedules.",
            "Clean drinking water, hand hygiene, and safe food handling.",
            "Avoid unverified herbal cures or self-medication — some supplements can worsen liver stress.",
            "Diagnostic methods: Serum TSB/Direct bilirubin, Liver Function Tests (ALT, AST, ALP), Transcutaneous Bilirubinometry (TcB) for screening newborns, and abdominal ultrasound when ordered by a doctor.",
        ],
    },
    {
        "id": "when_to_seek_care",
        "title": "When Immediate Medical Attention Is Necessary",
        "summary": "Do NOT delay care waiting for an app or camera result.",
        "points": [
            "Newborns: Yellowing within the first 24 hours of life, poor feeding, limpness, hard to wake, fever, high-pitched crying, or body arching.",
            "Adults / Children: Severe abdominal pain, high fever, confusion or extreme drowsiness, persistent vomiting, bleeding/bruising easily, or black/bloody stools.",
            "Any persistent yellowing of the eyes or skin warrants prompt in-person medical evaluation.",
        ],
    },
]


@router.get("/overview")
def get_info_overview(db: Session = Depends(get_db)):
    guidelines = db.query(ResearchMetadata).filter(ResearchMetadata.category == "guideline").all()
    stats = db.query(ResearchMetadata).filter(ResearchMetadata.category == "global_stat").all()
    return {
        "education_sections": EDUCATION_SECTIONS,
        "guidelines": [
            {
                "code": g.code,
                "title": g.title,
                "source_org": g.source_org,
                "year_or_date": g.year_or_date,
                "population": g.population,
                "region": g.region,
                "license_or_access": g.license_or_access,
                "key_points": (g.payload or {}).get("key_points", []),
                "url": (g.payload or {}).get("url", ""),
                "limitations": g.limitations,
            }
            for g in guidelines
        ],
        "global_statistics": [
            {
                "code": s.code,
                "title": s.title,
                "source_org": s.source_org,
                "year_or_date": s.year_or_date,
                "population": s.population,
                "region": s.region,
                "metric": (s.payload or {}).get("metric", ""),
                "definition": (s.payload or {}).get("definition", ""),
                "note": (s.payload or {}).get("note", ""),
                "limitations": s.limitations,
            }
            for s in stats
        ],
        "integrity_note": (
            "JAUVI HEALTH cites established public-health organizations (WHO, UNICEF, CDC, AAP, MoHFW India) "
            "and never invents unverified country-level prevalence percentages."
        ),
    }
