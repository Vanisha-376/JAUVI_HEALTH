"""Universal Multilingual Healthcare Assistant (English, Tamil, Hindi).

Strictly retrieval-grounded on verified public-health knowledge cards.
Never invents facts, never prescribes medication, always highlights uncertainty,
and actively detects urgent red-flag symptoms.
"""
from __future__ import annotations

from typing import Any

URGENT_KEYWORDS = [
    # English
    "newborn", "baby", "infant", "first 24", "24 hours", "poor feeding", "won't feed", "not feeding",
    "lethargy", "hard to wake", "high-pitched cry", "arching", "seizure", "fever", "confusion",
    "drowsy", "severe pain", "blood", "bleeding", "vomiting", "black stool", "unconscious", "emergency",
    # Tamil transliterated / unicode
    "பிறந்த குழந்தை", "காய்ச்சல்", "மயக்கம்", "குழந்தை பால் குடிக்கவில்லை", "ரத்தம்", "கடுமையான வலி", "அவசரம்",
    # Hindi unicode
    "नवजात", "बुखार", "बेहोश", "दूध नहीं पी", "खून", "तेज दर्द", "आपातकाल", "भ्रम",
]

KNOWLEDGE_BASE: list[dict[str, Any]] = [
    {
        "id": "what_is_jaundice",
        "keywords": ["what is jaundice", "jaundice", "bilirubin", "மஞ்சள் காமாலை", "பிலிரூபின்", "पीलिया", "बिलीरुबिन"],
        "sources": ["WHO Liver Health Fact Sheet", "CDC Viral Hepatitis & Jaundice Guidance", "NHS Jaundice Overview"],
        "en": (
            "Jaundice is a yellow tint in the whites of the eyes (sclera) or skin caused by a build-up of bilirubin — "
            "a natural yellow substance made when red blood cells break down. Jaundice itself is a sign, not a single disease. "
            "A doctor identifies the cause using a medical history, exam, and blood tests (total/direct bilirubin and liver enzymes)."
        ),
        "ta": (
            "மஞ்சள் காமாலை என்பது இரத்த சிவப்பணுக்கள் உடையும்போது உருவாகும் 'பிலிரூபின்' என்ற மஞ்சள் நிறப் பொருள் உடலில் அதிகமாக சேர்வதால் "
            "கண்களின் வெள்ளைப் பகுதி மற்றும் தோல் மஞ்சள் நிறமாக மாறும் நிலையாகும். இது ஒரு அறிகுறி மட்டுமே; தனிப்பட்ட நோய் அல்ல. "
            "சரியான காரணத்தை இரத்தப் பரிசோதனை மற்றும் மருத்துவரின் பரிசோதனையால் மட்டுமே கண்டறிய முடியும்."
        ),
        "hi": (
            "पीलिया (जॉन्डिस) में आंखों के सफेद भाग या त्वचा का रंग पीला पड़ जाता है। ऐसा रक्त में 'बिलीरुबिन' नामक पीले पदार्थ के "
            "बढ़ने के कारण होता है। पीलिया एक संकेत है, अपने आप में एक बीमारी नहीं। इसके सटीक कारण का पता डॉक्टर जांच और "
            "रक्त परीक्षण (बिलीरुबिन व लिवर टेस्ट) से लगाते हैं।"
        ),
    },
    {
        "id": "types_causes",
        "keywords": ["type", "cause", "prehepatic", "hepatic", "posthepatic", "hepatitis", "gallstone", "வகை", "காரணம்", "प्रकार", "कारण"],
        "sources": ["MedlinePlus / NIH Bilirubin Guidance", "WHO Hepatitis Overview"],
        "en": (
            "Doctors commonly group jaundice into three broad categories: (1) Pre-hepatic — faster breakdown of red blood cells "
            "(such as hemolytic anemia); (2) Hepatic — the liver cannot process bilirubin well (such as viral hepatitis, medications, or liver injury); "
            "and (3) Post-hepatic — bile flow is blocked (such as gallstones). Only a qualified clinician can determine which cause applies."
        ),
        "ta": (
            "மஞ்சள் காமாலை பொதுவாக மூன்று வகைப்படும்: (1) இரத்த சிவப்பணுக்கள் விரைவாக உடைவதால் ஏற்படுவது (Pre-hepatic), "
            "(2) கல்லீரல் செயல்பாடு பாதிக்கப்படுவதால் ஏற்படுவது (Hepatic - உதாரணமாக ஹெபடைடிஸ்), "
            "மற்றும் (3) பித்தநீர் பாதை அடைப்பால் ஏற்படுவது (Post-hepatic - பித்தப்பை கற்கள்). மருத்துவரின் பரிசோதனை அவசியம்."
        ),
        "hi": (
            "पीलिया मुख्यतः तीन श्रेणियों में बांटा जाता है: (1) प्री-हेपेटिक — लाल रक्त कोशिकाओं का तेजी से टूटना, "
            "(2) हेपेटिक — लिवर का बिलीरुबिन को ठीक से प्रोसेस न कर पाना (जैसे हेपेटाइटिस), और "
            "(3) पोस्ट-हेपेटिक — पित्त नली में रुकावट (जैसे पित्त की पथरी)। सही कारण केवल डॉक्टर ही जांच कर बता सकते हैं।"
        ),
    },
    {
        "id": "camera_limits",
        "keywords": ["camera", "photo", "phone", "scan", "eye photo", "confirm", "rule out", "கேமரா", "புகைப்படம்", "कैमरा", "फोटो"],
        "sources": ["JAUVI HEALTH Medical Safety Policy", "Clinical Photometry Literature"],
        "en": (
            "A smartphone or webcam camera CANNOT confirm or rule out jaundice and CANNOT measure blood bilirubin levels. "
            "Room lighting, flash glare, camera processing, and skin pigmentation strongly affect captured colors. "
            "In JAUVI HEALTH, camera analysis only records experimental visual observations with image-quality feedback. "
            "If jaundice is suspected — especially in a newborn — always get a proper medical exam and bilirubin test."
        ),
        "ta": (
            "ஸ்மார்ட்போன் அல்லது வெப்கேம் கேமரா மூலம் மஞ்சள் காமாலையை உறுதிப்படுத்தவோ அல்லது இல்லை என்று கூறவோ முடியாது. "
            "அறை வெளிச்சம், ஃப்ளாஷ் மற்றும் தோல் நிறம் ஆகியவை புகைப்படத்தின் நிறத்தை மாற்றும். "
            "எனவே, இரத்த பிலிரூபின் பரிசோதனை மற்றும் மருத்துவரின் மதிப்பீடு எப்போதும் அவசியம்."
        ),
        "hi": (
            "मोबाइल या वेबकैम कैमरा पीलिया की पुष्टि या इसे खारिज नहीं कर सकता और न ही खून में बिलीरुबिन का स्तर माप सकता है। "
            "रोशनी, फ्लैश और त्वचा के रंग से फोटो के रंग बदल जाते हैं। संदेह होने पर हमेशा डॉक्टर से जांच और "
            "बिलीरुबिन ब्लड टेस्ट करवाएं।"
        ),
    },
    {
        "id": "newborn",
        "keywords": ["newborn", "baby", "infant", "neonatal", "phototherapy", "bili", "குழந்தை", "பிறந்த", "நவஜாத", "नवजात", "शिशु"],
        "sources": ["AAP 2022 Hyperbilirubinemia Clinical Practice Guideline", "WHO Newborn Health Recommendations"],
        "en": (
            "Many healthy newborns develop mild jaundice after 24 hours of life, but severe bilirubin levels can become dangerous rapidly. "
            "Jaundice appearing in the first 24 hours, poor feeding, unusual sleepiness/hard to wake, fever, high-pitched crying, "
            "or body arching requires IMMEDIATE medical evaluation. Pediatricians use exact age in hours, gestational age, risk factors, "
            "and measured bilirubin (TcB/TSB) — never a camera alone — to decide whether monitoring or phototherapy is needed."
        ),
        "ta": (
            "பிறந்த குழந்தைகளில் 24 மணி நேரத்திற்குப் பிறகு லேசான மஞ்சள் காமாலை பொதுவானது, ஆனால் அதிக அளவு பிலிரூபின் ஆபத்தானது. "
            "முதல் 24 மணி நேரத்திற்குள் மஞ்சள் நிறம் தோன்றுதல், சரியாகப் பால் குடிக்காமை, அதிக தூக்கம்/மயக்கம், காய்ச்சல் அல்லது "
            "கூர்மையான அழுகை இருந்தால் உடனடியாக மருத்துவரை அணுகவும். குழந்தையின் வயது (மணி நேரத்தில்), பிறந்த வாரம் மற்றும் "
            "பிலிரூபின் அளவு ஆகியவற்றின் அடிப்படையிலேயே மருத்துவர் சிகிச்சை முடிவு செய்வார்."
        ),
        "hi": (
            "कई नवजात शिशुओं में जन्म के 24 घंटे बाद हल्का पीलिया हो सकता है, लेकिन बढ़ा हुआ बिलीरुबिन तेजी से गंभीर हो सकता है। "
            "पहले 24 घंटे में पीलापन, दूध न पीना, बहुत ज्यादा सोना या न जागना, बुखार, तेज रोना या शरीर अकड़ना होने पर "
            "तुरंत डॉक्टर को दिखाएं। डॉक्टर जन्म से घंटे, गर्भकालीन सप्ताह और बिलीरुबिन जांच (TSB/TcB) से ही फैसला लेते हैं।"
        ),
    },
    {
        "id": "labs_report",
        "keywords": ["lab", "report", "alt", "ast", "alp", "direct", "indirect", "liver test", "lft", "அறிக்கை", "रिपोर्ट", "लिवर"],
        "sources": ["MedlinePlus Liver Function Tests", "CDC Clinical Guidance"],
        "en": (
            "A standard Liver Function Test (LFT) typically includes Total, Direct, and Indirect Bilirubin plus liver enzymes "
            "(ALT, AST, ALP). Always verify any automatically extracted OCR numbers and units (mg/dL vs µmol/L) against the original "
            "printed laboratory report, because lab reference ranges differ by laboratory and patient age."
        ),
        "ta": (
            "கல்லீரல் செயல்பாட்டுப் பரிசோதனையில் (LFT) மொத்த, நேரடி மற்றும் மறைமுக பிலிரூபின் மற்றும் ALT, AST, ALP நொதிகள் அடங்கும். "
            "அறிக்கையிலிருந்து தானாகப் பிரித்தெடுக்கப்படும் எண்கள் மற்றும் அலகுகளை (mg/dL அல்லது µmol/L) அசல் அறிக்கையுடன் சரிபார்க்கவும்."
        ),
        "hi": (
            "लिवर फंक्शन टेस्ट (LFT) में सामान्यतः टोटल, डायरेक्ट और इनडायरेक्ट बिलीरुबिन तथा ALT, AST, ALP एंजाइम होते हैं। "
            "अपलोड की गई रिपोर्ट से पढ़े गए मानों और इकाइयों (mg/dL या µmol/L) को मूल रिपोर्ट से जरूर मिलाएं।"
        ),
    },
    {
        "id": "navigation",
        "keywords": ["how to use", "where", "navigate", "start", "upload", "scorecard", "reliability", "எப்படி", "कैसे"],
        "sources": ["JAUVI HEALTH User Guide"],
        "en": (
            "Here is the easiest way to use JAUVI HEALTH: (1) Create an age-appropriate profile in 'My Health' (Adult, Child, or Newborn). "
            "(2) Optionally capture a well-lit observation in 'Camera Screening'. (3) Upload and verify your lab report in 'Medical Reports'. "
            "(4) Run 'AI Assessment' to review structured findings and the JAUVI Reliability Scorecard (which rates information completeness, "
            "not disease risk). (5) Track history and appointments in 'Monitoring', or export a summary PDF in 'Reports & Administration'."
        ),
        "ta": (
            "JAUVI HEALTH-ஐ பயன்படுத்த: (1) 'My Health'-ல் வயதிற்கு ஏற்ப சுயவிவரத்தை உருவாக்கவும் (பெரியவர், குழந்தை, பிறந்த குழந்தை). "
            "(2) 'Camera Screening'-ல் வெளிச்சமான சூழலில் புகைப்படம் எடுக்கலாம். (3) 'Medical Reports'-ல் பரிசோதனை அறிக்கையைப் பதிவேற்றி சரிபார்க்கவும். "
            "(4) 'AI Assessment'-ல் நம்பகத்தன்மை அட்டவணையைப் (Reliability Scorecard) பார்க்கவும். (5) 'Monitoring'-ல் தொடர்ச்சியாக கண்காணிக்கவும்."
        ),
        "hi": (
            "JAUVI HEALTH का उपयोग करने का सरल तरीका: (1) 'My Health' में उम्र के अनुसार प्रोफाइल बनाएं (वयस्क, बच्चा या नवजात)। "
            "(2) 'Camera Screening' में अच्छी रोशनी में वैकल्पिक निरीक्षण करें। (3) 'Medical Reports' में लैब रिपोर्ट अपलोड कर जांचें। "
            "(4) 'AI Assessment' में जानकारी और रिलायबिलिटी स्कोरकार्ड देखें। (5) 'Monitoring' में रिकॉर्ड और अपॉइंटमेंट ट्रैक करें।"
        ),
    },
    {
        "id": "prevention_diet",
        "keywords": ["prevent", "diet", "food", "water", "alcohol", "treatment", "medicine", "தடுப்பு", "உணவு", "बचाव", "दवा"],
        "sources": ["WHO Hepatitis Prevention Guidelines", "CDC Liver Health Tips"],
        "en": (
            "General prevention steps include hepatitis A/B vaccination where recommended, safe drinking water and hygiene, "
            "limiting alcohol, and consulting a doctor before taking herbal remedies or over-the-counter medicines. "
            "JAUVI HEALTH cannot prescribe medication, recommend stopping prescribed drugs, or endorse unverified home cures for jaundice."
        ),
        "ta": (
            "தடுப்பு நடவடிக்கைகளில் ஹெபடைடிஸ் A/B தடுப்பூசி, சுத்தமான குடிநீர், சுகாதாரம் மற்றும் மது தவிர்ப்பு ஆகியவை அடங்கும். "
            "JAUVI HEALTH எந்த மருந்துகளையும் பரிந்துரைக்காது; அங்கீகரிக்கப்படாத வீட்டு வைத்தியங்களைப் பயன்படுத்த வேண்டாம். "
            "எப்போதும் மருத்துவரின் ஆலோசனையைப் பெறவும்."
        ),
        "hi": (
            "बचाव के सामान्य तरीकों में हेपेटाइटिस A/B टीकाकरण, साफ पानी व स्वच्छता और शराब से परहेज शामिल हैं। "
            "JAUVI HEALTH कोई दवा नहीं लिखता और अप्रमाणित घरेलू नुस्खों की सलाह नहीं देता। किसी भी दवा या उपचार के लिए "
            "केवल योग्य डॉक्टर से परामर्श लें।"
        ),
    },
]


def answer_health_query(message: str, language: str = "en") -> dict[str, Any]:
    lang = language if language in {"en", "ta", "hi"} else "en"
    q_low = message.lower().strip()

    urgent_flag = any(kw in q_low for kw in URGENT_KEYWORDS)

    # Keyword-overlap retrieval over grounded knowledge cards
    best_card = None
    best_score = 0
    for card in KNOWLEDGE_BASE:
        score = sum(1 for kw in card["keywords"] if kw.lower() in q_low)
        if score > best_score:
            best_score = score
            best_card = card

    if best_card and best_score > 0:
        reply = best_card[lang]
        sources = best_card["sources"]
    else:
        sources = ["JAUVI HEALTH Medical Safety Policy", "WHO / CDC Public Health Guidance"]
        if lang == "ta":
            reply = (
                "இந்தக் கேள்விக்கான சரிபார்க்கப்பட்ட குறிப்பு எங்கள் தகவல் களஞ்சியத்தில் இல்லை. "
                "மஞ்சள் காமாலை அறிகுறிகள், பரிசோதனை அறிக்கைகள், கேமரா வரம்புகள், பிறந்த குழந்தை பாதுகாப்பு "
                "அல்லது செயலியைப் பயன்படுத்தும் முறை பற்றி நீங்கள் கேட்கலாம். தனிப்பட்ட மருத்துவ ஆலோசனைக்கு மருத்துவரை அணுகவும்."
            )
        elif lang == "hi":
            reply = (
                "इस प्रश्न का सत्यापित उत्तर मेरे वर्तमान ज्ञान आधार में उपलब्ध नहीं है, इसलिए मैं कोई अनुमान नहीं लगाऊंगा। "
                "आप पीलिया के लक्षण, प्रकार, नवजात सुरक्षा, कैमरा सीमाएं, लैब रिपोर्ट या ऐप उपयोग के बारे में पूछ सकते हैं। "
                "व्यक्तिगत सलाह के लिए कृपया डॉक्टर से मिलें।"
            )
        else:
            reply = (
                "I do not have verified reference material matching that exact question, so I will not guess or invent medical information. "
                "You can ask about jaundice signs, causes, newborn safety, camera limitations, liver-panel reports, prevention, or how to use JAUVI HEALTH. "
                "For personal medical decisions, please consult a qualified healthcare professional."
            )

    if urgent_flag:
        if lang == "ta":
            prefix = "⚠️ அவசர எச்சரிக்கை: நீங்கள் குறிப்பிட்ட அறிகுறிகள் அல்லது பிறந்த குழந்தை தொடர்பான கேள்விக்கு உடனடி மருத்துவர்/மருத்துவமனை மதிப்பீடு அவசியம். தாமதிக்க வேண்டாம்.\n\n"
        elif lang == "hi":
            prefix = "⚠️ तत्काल सूचना: आपने जो लक्षण या नवजात से जुड़ा संकेत बताया है, उसके लिए तुरंत डॉक्टर या अस्पताल में जांच कराएं। देरी न करें।\n\n"
        else:
            prefix = "⚠️ URGENT SAFETY NOTE: If you or a newborn has warning signs (jaundice within 24 hours, poor feeding, fever, unusual drowsiness, severe pain, confusion, or bleeding), seek immediate in-person medical evaluation. Do not delay care.\n\n"
        reply = prefix + reply

    return {
        "reply": reply,
        "language": lang,
        "urgent_flag": urgent_flag,
        "sources": sources,
        "grounded": best_card is not None and best_score > 0,
    }
