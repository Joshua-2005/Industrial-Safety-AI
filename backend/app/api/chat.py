"""
AI Chat API — RAG-powered safety assistant.
"""
import os
import json
from fastapi import APIRouter, Depends, UploadFile, File, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.models import ChatHistory
from app.schemas.schemas import ChatMessageRequest, ChatMessageResponse
from app.ai.assistant import chat as ai_chat, index_pdf
from app.core.config import settings

router = APIRouter(tags=["AI Assistant"])


@router.post("/chat", response_model=ChatMessageResponse)
async def chat(payload: ChatMessageRequest, db: Session = Depends(get_db)):
    """Send a message to the AI Safety Assistant."""
    # Load conversation history
    history = (
        db.query(ChatHistory)
        .filter(ChatHistory.session_id == payload.session_id)
        .order_by(ChatHistory.id.desc())
        .limit(10)
        .all()
    )
    hist_dicts = [{"role": h.role, "content": h.content} for h in reversed(history)]

    response, citations = ai_chat(payload.message, payload.session_id, hist_dicts)

    # Persist messages
    db.add(ChatHistory(session_id=payload.session_id, role="user", content=payload.message))
    db.add(ChatHistory(
        session_id=payload.session_id,
        role="assistant",
        content=response,
        citations=json.dumps(citations),
    ))
    db.commit()

    return ChatMessageResponse(
        response=response,
        citations=citations,
        session_id=payload.session_id,
    )


@router.get("/chat/history")
def get_chat_history(session_id: str = "default", db: Session = Depends(get_db)):
    """Retrieve conversation history for a session."""
    rows = (
        db.query(ChatHistory)
        .filter(ChatHistory.session_id == session_id)
        .order_by(ChatHistory.id.asc())
        .all()
    )
    return {
        "session_id": session_id,
        "messages": [
            {
                "role": r.role,
                "content": r.content,
                "citations": json.loads(r.citations) if r.citations else [],
                "timestamp": r.timestamp.isoformat() if r.timestamp else None,
            }
            for r in rows
        ],
    }


@router.post("/upload")
async def upload_document(file: UploadFile = File(...)):
    """Upload a PDF safety manual for RAG indexing."""
    if not file.filename.endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported")

    upload_dir = settings.UPLOAD_DIR
    os.makedirs(upload_dir, exist_ok=True)
    file_path = os.path.join(upload_dir, file.filename)

    content = await file.read()
    if len(content) > settings.MAX_UPLOAD_SIZE:
        raise HTTPException(status_code=413, detail="File too large (max 10 MB)")

    with open(file_path, "wb") as f:
        f.write(content)

    success, message = index_pdf(file_path)
    if not success:
        raise HTTPException(status_code=500, detail=f"Failed to index PDF: {message}")

    return {"message": message, "filename": file.filename}
