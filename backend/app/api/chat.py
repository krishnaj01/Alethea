import json

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.auth import get_current_user
from app.core.database import get_db
from app.models import User, Chat, Message
from app.api.documents import purge_document_data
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

    result = ask_question(request.question, user_id=user.id, chat_id=chat_row.id)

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


class RenameChatRequest(BaseModel):
    title: str


@router.patch("/chats/{chat_id}")
@router.put("/chats/{chat_id}")
def rename_chat(
    chat_id: str,
    request: RenameChatRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    chat_row = db.query(Chat).filter(Chat.id == chat_id, Chat.owner_id == user.id).first()
    if chat_row is None:
        raise HTTPException(status_code=404, detail="Chat not found")

    new_title = request.title.strip()
    if not new_title:
        raise HTTPException(status_code=400, detail="Title cannot be empty")

    chat_row.title = new_title
    db.commit()
    db.refresh(chat_row)
    return {"id": chat_row.id, "title": chat_row.title}


@router.delete("/chats/{chat_id}")
def delete_chat(chat_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Deletes a chat with all its messages and documents (vectors + files)."""
    chat_row = db.query(Chat).filter(Chat.id == chat_id, Chat.owner_id == user.id).first()
    if chat_row is None:
        raise HTTPException(status_code=404, detail="Chat not found")

    # External data first (see purge_document_data); then one DB delete, which
    # cascades to the chat's messages and document rows.
    for doc in chat_row.documents:
        purge_document_data(doc)
    db.delete(chat_row)
    db.commit()
    return {"message": "deleted"}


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
