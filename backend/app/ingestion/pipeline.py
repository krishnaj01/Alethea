import tempfile
import uuid
from pathlib import Path

from app.ingestion.loader import load_pdf
from app.ingestion.chunker import chunk_documents
from app.ingestion.embedder import embed_texts

from app.core.config import settings
from app.core.qdrant import qdrant_client
from app.core.storage import storage
from app.core.database import SessionLocal
from app.models import Document


QDRANT_UPSERT_BATCH_SIZE = 64


def _batched(items: list[dict], batch_size: int) -> list[list[dict]]:
    return [items[i:i + batch_size] for i in range(0, len(items), batch_size)]


def ingest_document(document_id: str, user_id: str, chat_id: str, storage_key: str):
    """Reads the PDF back out of storage, chunks it, embeds it, and stores
    vectors in Qdrant with page-level provenance so answers can cite exactly
    where they came from. Runs as a background task after upload."""

    db = SessionLocal()
    doc_row = db.query(Document).filter(Document.id == document_id).first()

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

            # Step 2: Chunk while preserving page metadata
            chunks = chunk_documents(pages)

            # Step 3: Embed each chunk
            chunk_embeddings = embed_texts([c.page_content for c in chunks])

            # Step 4: Upsert into Qdrant with full provenance in the payload
            points = []
            for i, (chunk, embedding) in enumerate(zip(chunks, chunk_embeddings)):
                points.append({
                    "id": str(uuid.uuid4()),
                    "vector": embedding,
                    "payload": {
                        "text": chunk.page_content,
                        "document_id": document_id,
                        "user_id": user_id,
                        "chat_id": chat_id,
                        "filename": doc_row.filename if doc_row else Path(storage_key).name,
                        # PyPDFLoader's page is 0-indexed; store a human-friendly 1-indexed page too
                        "page": chunk.metadata.get("page", 0),
                        "page_display": chunk.metadata.get("page", 0) + 1,
                        "chunk_index": i,
                    },
                })

            for batch_number, point_batch in enumerate(_batched(points, QDRANT_UPSERT_BATCH_SIZE), start=1):
                qdrant_client.upsert(
                    collection_name=settings.QDRANT_COLLECTION_NAME,
                    points=point_batch,
                    wait=True,
                )
                print(
                    f"✅ Upserted batch {batch_number} "
                    f"({len(point_batch)} points) for document {document_id}."
                )

            if doc_row:
                doc_row.status = "ready"
                doc_row.page_count = len({c.metadata.get("page", 0) for c in chunks})
                db.commit()

            print(f"✅ Ingested document {document_id}: {len(points)} chunks across pages.")
        finally:
            Path(tmp_path).unlink(missing_ok=True)

    except Exception as exc:
        print(f"❌ Ingestion failed for document {document_id}: {exc}")
        if doc_row:
            doc_row.status = "failed"
            db.commit()
        raise
    finally:
        db.close()
