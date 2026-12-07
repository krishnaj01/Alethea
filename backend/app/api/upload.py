import io
import uuid

from fastapi import APIRouter, UploadFile, Depends, BackgroundTasks, HTTPException, Form
from sqlalchemy.orm import Session

from app.core.auth import get_current_user
from app.core.database import get_db
from app.core.filenames import clean_display_name, storage_safe_name
from app.core.storage import storage
from app.ingestion.pipeline import ingest_document
from app.models import User, Document, Chat

router = APIRouter()

MAX_FILE_SIZE_BYTES = 100 * 1024 * 1024  # 100 MB
CHUNK_SIZE = 1024 * 1024  # read/validate in 1MB chunks so we never hold more
                          # than one chunk beyond the size cap in memory
PDF_MAGIC_BYTES = b"%PDF-"


async def _read_and_validate_pdf(file: UploadFile) -> bytes:
    """Streams the upload into memory, enforcing the size cap as it goes
    (so an oversized upload is rejected without ever buffering the whole
    thing), then checks the file actually starts with a PDF signature --
    a PDF's content-type/extension can be spoofed, but the magic bytes
    at the start of the file can't be faked without breaking the file."""

    if file.content_type not in ("application/pdf", "application/octet-stream") and \
            not (file.filename or "").lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported right now.")

    buffer = io.BytesIO()
    total = 0
    first_chunk = True

    while True:
        chunk = await file.read(CHUNK_SIZE)
        if not chunk:
            break
        total += len(chunk)
        if total > MAX_FILE_SIZE_BYTES:
            raise HTTPException(
                status_code=413,
                detail=f"File exceeds the 100MB upload limit.",
            )
        if first_chunk:
            if not chunk.startswith(PDF_MAGIC_BYTES):
                raise HTTPException(
                    status_code=400,
                    detail="This file doesn't look like a valid PDF (bad file signature).",
                )
            first_chunk = False
        buffer.write(chunk)

    if total == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    buffer.seek(0)
    return buffer


@router.post("/upload")
async def upload_document(
    file: UploadFile,
    background_tasks: BackgroundTasks,
    chat_id: str | None = Form(None),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    validated_buffer = await _read_and_validate_pdf(file)
    # The client-supplied name is untrusted: clean it once, use it everywhere
    filename = clean_display_name(file.filename)

    if chat_id:
        chat_row = db.query(Chat).filter(Chat.id == chat_id, Chat.owner_id == user.id).first()
        if not chat_row:
            raise HTTPException(status_code=404, detail="Chat not found")
    else:
        chat_row = Chat(owner_id=user.id, title=filename[:60])
        db.add(chat_row)
        db.commit()
        db.refresh(chat_row)

    active_chat_id = chat_row.id
    document_id = str(uuid.uuid4())
    storage_key = f"{user.id}/{active_chat_id}/{document_id}/{storage_safe_name(filename)}"

    # Save the validated bytes through the storage abstraction (local disk
    # in dev, S3-compatible object storage in production -- see
    # app/core/storage.py)
    storage.save(storage_key, validated_buffer, content_type="application/pdf")

    doc = Document(
        id=document_id,
        owner_id=user.id,
        chat_id=active_chat_id,
        filename=filename,
        storage_key=storage_key,
        status="processing",
    )
    db.add(doc)
    db.commit()

    # Chunking + embedding can take a few seconds; don't block the upload response
    background_tasks.add_task(ingest_document, document_id, user.id, active_chat_id, storage_key)

    return {
        "message": "uploaded",
        "document_id": document_id,
        "chat_id": active_chat_id,
        "status": "processing",
    }
