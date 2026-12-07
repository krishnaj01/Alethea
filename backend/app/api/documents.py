from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.core.auth import get_current_user
from app.core.database import get_db
from app.core.storage import storage
from app.core.vectorstore import vector_store
from app.models import User, Document

router = APIRouter()


@router.get("/documents")
def list_documents(chat_id: str | None = None, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    query = db.query(Document).filter(Document.owner_id == user.id)
    if chat_id:
        query = query.filter(Document.chat_id == chat_id)
    docs = query.order_by(Document.created_at.desc()).all()
    return [
        {
            "id": d.id,
            "chat_id": d.chat_id,
            "filename": d.filename,
            "status": d.status,
            "page_count": d.page_count,
            "created_at": d.created_at,
        }
        for d in docs
    ]


@router.delete("/documents/{document_id}")
def delete_document(document_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    doc = db.query(Document).filter(Document.id == document_id, Document.owner_id == user.id).first()
    if doc is None:
        raise HTTPException(status_code=404, detail="Document not found")

    # Remove its chunks from the vector store too, otherwise a deleted
    # document keeps showing up (and being cited) in answers.
    vector_store.delete_document(user.id, doc.id)
    storage.delete(doc.storage_key)
    db.delete(doc)
    db.commit()
    return {"message": "deleted"}


@router.get("/documents/{document_id}/file")
def get_document_file(document_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Always proxies the PDF bytes through the backend, regardless of which
    storage backend is behind it (local disk or Backblaze B2). The frontend
    fetches this with its normal authenticated axios client and hands the
    raw bytes to react-pdf directly -- no presigned URLs, no separate CORS
    config needed on the bucket, no second auth mechanism to get right.
    """
    doc = db.query(Document).filter(Document.id == document_id, Document.owner_id == user.id).first()
    if doc is None:
        raise HTTPException(status_code=404, detail="Document not found")

    try:
        data = storage.read(doc.storage_key)
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="File not found in storage")

    return Response(
        content=data,
        media_type="application/pdf",
        headers={"Content-Disposition": f'inline; filename="{doc.filename}"'},
    )
