import json

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.auth import get_current_user
from app.core.database import get_db
from app.models import User, Chat, Message
from app.rag.chain import ask_question

router = APIRouter()


class ChatRequest(BaseModel):
    question: str
    chat_id: str | None = None  # omit to start a new chat


class CitationOut(BaseModel):
    marker: int
    document_id: str | None
    filename: str | None
    page: int
    snippet: str


class ChatResponse(BaseModel):
    chat_id: str
    answer: str
    citations: list[CitationOut]


@router.post("/chat", response_model=ChatResponse)
def chat(
    request: ChatRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if request.chat_id:
        chat_row = db.query(Chat).filter(
            Chat.id == request.chat_id, Chat.owner_id == user.id
        ).first()
        if chat_row is None:
            raise HTTPException(status_code=404, detail="Chat not found")
    else:
        chat_row = Chat(owner_id=user.id, title=request.question[:60])
        db.add(chat_row)
        db.commit()
        db.refresh(chat_row)

    db.add(Message(chat_id=chat_row.id, role="user", content=request.question))
    db.commit()

    result = ask_question(request.question, user_id=user.id)

    db.add(Message(
        chat_id=chat_row.id,
        role="assistant",
        content=result["answer"],
        citations_json=json.dumps(result["citations"]),
    ))
    db.commit()

    return ChatResponse(chat_id=chat_row.id, answer=result["answer"], citations=result["citations"])


@router.get("/chats")
def list_chats(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    chats = db.query(Chat).filter(Chat.owner_id == user.id).order_by(Chat.created_at.desc()).all()
    return [{"id": c.id, "title": c.title, "created_at": c.created_at} for c in chats]


@router.get("/chats/{chat_id}/messages")
def get_chat_messages(chat_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    chat_row = db.query(Chat).filter(Chat.id == chat_id, Chat.owner_id == user.id).first()
    if chat_row is None:
        raise HTTPException(status_code=404, detail="Chat not found")

    return [
        {
            "id": m.id,
            "role": m.role,
            "content": m.content,
            "citations": json.loads(m.citations_json) if m.citations_json else [],
            "created_at": m.created_at,
        }
        for m in chat_row.messages
    ]
