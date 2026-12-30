"""Module 8: Universal Multilingual Healthcare Assistant (English, Tamil, Hindi)."""
from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import AssistantMessage, User
from ..schemas import AssistantQueryRequest
from ..security import get_current_user
from ..services.assistant_service import answer_health_query

router = APIRouter(prefix="/api/assistant", tags=["Module 8: Healthcare Assistant"])

QUICK_PROMPTS = {
    "en": [
        "What is jaundice and what causes it?",
        "Can a smartphone camera confirm or rule out jaundice?",
        "When is newborn jaundice an emergency?",
        "What do ALT, AST, and bilirubin in a lab report mean?",
        "How do I use JAUVI HEALTH step by step?",
    ],
    "ta": [
        "மஞ்சள் காமாலை என்றால் என்ன?",
        "கேமரா மூலம் மஞ்சள் காமாலையை உறுதிப்படுத்த முடியுமா?",
        "பிறந்த குழந்தை மஞ்சள் காமாலை எப்போது அவசரம்?",
        "JAUVI HEALTH செயலியை எப்படி பயன்படுத்துவது?",
    ],
    "hi": [
        "पीलिया क्या होता है और इसके कारण क्या हैं?",
        "क्या कैमरा पीलिया की पुष्टि कर सकता है?",
        "नवजात में पीलिया कब आपातकाल होता है?",
        "JAUVI HEALTH का उपयोग कैसे करें?",
    ],
}


@router.get("/history")
def get_history(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = (
        db.query(AssistantMessage)
        .filter(AssistantMessage.user_id == user.id)
        .order_by(AssistantMessage.created_at.asc())
        .limit(40)
        .all()
    )
    return {
        "messages": [
            {
                "id": m.id,
                "role": m.role,
                "language": m.language,
                "content": m.content,
                "urgent_flag": bool(m.urgent_flag),
                "sources": m.sources or [],
                "created_at": m.created_at.isoformat() if m.created_at else None,
            }
            for m in rows
        ],
        "quick_prompts": QUICK_PROMPTS,
    }


@router.post("/ask")
def ask_assistant(payload: AssistantQueryRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    lang = payload.language if payload.language in {"en", "ta", "hi"} else (user.preferred_language or "en")
    user_msg = AssistantMessage(
        user_id=user.id,
        language=lang,
        role="user",
        content=payload.message.strip(),
        urgent_flag=False,
        sources=[],
    )
    db.add(user_msg)

    result = answer_health_query(payload.message, language=lang)
    bot_msg = AssistantMessage(
        user_id=user.id,
        language=lang,
        role="assistant",
        content=result["reply"],
        urgent_flag=result["urgent_flag"],
        sources=result["sources"],
    )
    db.add(bot_msg)
    db.commit()
    db.refresh(bot_msg)

    return {
        "reply": {
            "id": bot_msg.id,
            "role": "assistant",
            "language": bot_msg.language,
            "content": bot_msg.content,
            "urgent_flag": bool(bot_msg.urgent_flag),
            "sources": bot_msg.sources or [],
            "grounded": result["grounded"],
            "created_at": bot_msg.created_at.isoformat() if bot_msg.created_at else None,
        }
    }


@router.delete("/history")
def clear_history(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    db.query(AssistantMessage).filter(AssistantMessage.user_id == user.id).delete()
    db.commit()
    return {"message": "Conversation history cleared."}
