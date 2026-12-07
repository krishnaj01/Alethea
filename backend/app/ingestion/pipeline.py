import logging
import tempfile
from pathlib import Path

from app.ingestion.loader import load_pdf
from app.ingestion.chunker import chunk_documents
from app.ingestion.embedder import embed_texts

from app.core.storage import storage
from app.core.database import SessionLocal
from app.core.vectorstore import ChunkRecord, chunk_id, vector_store
from app.models import Document

logger = logging.getLogger(__name__)


def ingest_document(document_id: str, user_id: str, chat_id: str, storage_key: str):
    """Reads the PDF back out of storage, chunks it, embeds it, and stores
    vectors in Pinecone (see app/core/vectorstore.py) with page-level
    provenance so answers can cite exactly where they came from. Runs as a
    background task after upload.

    The user can delete the document (or its chat) while this is still
    running. Status updates are therefore single UPDATE statements whose
    row count tells us whether the document still exists; if it was deleted
    mid-ingestion, the vectors we just wrote are removed again so nothing is
    left orphaned in Pinecone."""

    db = SessionLocal()
    doc_row = db.query(Document).filter(Document.id == document_id).first()
    if doc_row is None:
        logger.info("Document %s was deleted before ingestion started; skipping", document_id)
        db.close()
        return
    filename = doc_row.filename

    def set_status(**values) -> bool:
        """Updates the document row; returns False if it no longer exists."""
        updated = db.query(Document).filter(Document.id == document_id).update(values)
        db.commit()
        return updated > 0

    try:
        # PyPDFLoader needs a real file on disk, regardless of storage
        # backend, so pull the bytes down to a temp file first.
        pdf_bytes = storage.read(storage_key)
        with tempfile.NamedTemporaryFile(suffix=".pdf", delete=False) as tmp:
            tmp.write(pdf_bytes)
            tmp_path = tmp.name

        try:
            # Step 1: Load the PDF -- one Document per page, with `page` in metadata
            pages = load_pdf(tmp_path)

            # Step 2: Chunk while preserving page metadata. OpenAI rejects empty
            # inputs, and a PDF with no text layer (e.g. a scan) has nothing to
            # embed -- fail with a clear reason instead of an API error.
            chunks = [c for c in chunk_documents(pages) if c.page_content.strip()]
            if not chunks:
                raise ValueError("No extractable text in this PDF (is it a scanned image?)")

            # Step 3: Embed each chunk
            chunk_embeddings = embed_texts([c.page_content for c in chunks])

            # Step 4: Upsert into the vector store with full provenance in the metadata.
            # Deterministic ids ("{document_id}#{i}") make re-ingestion idempotent
            # and let delete_document find every chunk by prefix.
            points = [
                ChunkRecord(
                    id=chunk_id(document_id, i),
                    vector=embedding,
                    metadata={
                        "text": chunk.page_content,
                        "document_id": document_id,
                        "user_id": user_id,
                        "chat_id": chat_id,
                        "filename": filename,
                        # PyPDFLoader's page is 0-indexed; store a human-friendly 1-indexed page too
                        "page": chunk.metadata.get("page", 0),
                        "page_display": chunk.metadata.get("page", 0) + 1,
                        "chunk_index": i,
                    },
                )
                for i, (chunk, embedding) in enumerate(zip(chunks, chunk_embeddings))
            ]
            vector_store.upsert_chunks(user_id, points)

            page_count = len({c.metadata.get("page", 0) for c in chunks})
            if not set_status(status="ready", page_count=page_count):
                # Deleted while we were embedding: undo our upsert.
                vector_store.delete_document(user_id, document_id)
                logger.info("Document %s was deleted during ingestion; removed its vectors", document_id)
                return

            logger.info("Ingested document %s: %d chunks from %d pages", document_id, len(points), page_count)
        finally:
            Path(tmp_path).unlink(missing_ok=True)

    except Exception as exc:
        db.rollback()
        if not set_status(status="failed"):
            # Most likely failed *because* it was deleted (e.g. the PDF is gone
            # from storage). Clean up any partial upsert and stop quietly.
            vector_store.delete_document(user_id, document_id)
            logger.info("Document %s was deleted during ingestion; cleaned up", document_id)
            return
        # Logged once with the traceback; the "failed" status is what the user
        # sees. Not re-raised: this is a background task, so there's no caller
        # to handle it, and re-raising would only log the same error again.
        logger.exception("Ingestion failed for document %s", document_id)
    finally:
        db.close()
