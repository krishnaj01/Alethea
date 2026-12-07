from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.core.auth import get_current_user
from app.core.database import get_db
from app.core.filenames import content_disposition
from app.core.storage import storage
from app.core.vectorstore import vector_store
from app.models import User, Document

router = APIRouter()


def purge_document_data(doc: Document) -> None:
    """Removes a document's data outside the database: its chunks in Pinecone
    (otherwise it keeps being retrieved and cited) and its PDF in storage.

    Callers do this BEFORE deleting the database row: if this raises, the row
    still exists and the user can simply retry. Deleting the row first could
    leave vectors/files behind with nothing left pointing at them. Both steps
    are no-ops when the data is already gone, so retrying is safe."""
    vector_store.delete_document(doc.owner_id, doc.id)
    storage.delete(doc.storage_key)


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

    purge_document_data(doc)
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
        # Built safely: doc.filename can contain quotes or non-ASCII characters
        headers={"Content-Disposition": content_disposition(doc.filename)},
    )
