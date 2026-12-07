"""
Pinecone vector store.

Data layout:
- One namespace per user (namespace = user_id), so a query can never reach
  another user's vectors. Chat isolation is a metadata filter on chat_id.
- Chunk ids are deterministic: "{document_id}#{chunk_index}". Re-ingesting
  overwrites in place instead of duplicating, and all of a document's chunks
  can be found (and deleted) by the "{document_id}#" prefix.

The index must be serverless with dimension 1536 and metric cosine, to match
the OpenAI embeddings in app/ingestion/embedder.py.
"""
from __future__ import annotations

import logging
from dataclasses import dataclass, field

from pinecone import Pinecone

from app.core.config import settings
from app.ingestion.embedder import EMBEDDING_DIMENSIONS

logger = logging.getLogger(__name__)

UPSERT_BATCH_SIZE = 100  # ~1536 floats each: keeps requests well under Pinecone's 2MB limit


def chunk_id(document_id: str, chunk_index: int) -> str:
    return f"{document_id}#{chunk_index}"


@dataclass
class ChunkRecord:
    id: str  # chunk_id(document_id, chunk_index)
    vector: list[float]
    metadata: dict = field(default_factory=dict)  # text, document_id, user_id, chat_id, filename, page, page_display, chunk_index


class PineconeVectorStore:
    def __init__(self):
        if not settings.PINECONE_API_KEY or not settings.PINECONE_INDEX_NAME:
            raise ValueError("PINECONE_API_KEY and PINECONE_INDEX_NAME must be set in .env.")
        self._pc = Pinecone(api_key=settings.PINECONE_API_KEY)
        self._index = None

    @property
    def index(self):
        # Resolved lazily: Index(name) looks up the index host over the network.
        if self._index is None:
            self._index = self._pc.Index(settings.PINECONE_INDEX_NAME)
        return self._index

    def ensure_ready(self) -> None:
        """Called on startup: verify the index exists and matches our embeddings."""
        name = settings.PINECONE_INDEX_NAME
        if not self._pc.has_index(name):
            raise RuntimeError(
                f"Pinecone index '{name}' does not exist. Create it in the Pinecone console "
                f"(serverless, dimension {EMBEDDING_DIMENSIONS}, metric cosine)."
            )
        stats = self.index.describe_index_stats()
        if stats.dimension != EMBEDDING_DIMENSIONS:
            raise RuntimeError(
                f"Pinecone index '{name}' has dimension {stats.dimension}, expected {EMBEDDING_DIMENSIONS}."
            )
        if stats.metric and stats.metric != "cosine":
            raise RuntimeError(f"Pinecone index '{name}' uses metric {stats.metric!r}, expected 'cosine'.")
        logger.info("Pinecone index %r ready (%d vectors)", name, stats.total_vector_count)

    def upsert_chunks(self, user_id: str, records: list[ChunkRecord]) -> None:
        vectors = [
            # Pinecone rejects null metadata values
            {"id": r.id, "values": r.vector, "metadata": {k: v for k, v in r.metadata.items() if v is not None}}
            for r in records
        ]
        for start in range(0, len(vectors), UPSERT_BATCH_SIZE):
            self.index.upsert(
                vectors=vectors[start:start + UPSERT_BATCH_SIZE],
                namespace=user_id,
                show_progress=False,
            )

    def search(self, vector: list[float], user_id: str, chat_id: str, top_k: int) -> list[dict]:
        """Returns [{text, document_id, filename, page, score}], best first."""
        response = self.index.query(
            vector=vector,
            top_k=top_k,
            namespace=user_id,
            filter={"chat_id": {"$eq": chat_id}},
            include_metadata=True,
        )
        hits = []
        for match in response.matches:
            metadata = match.metadata or {}
            page = metadata.get("page_display", metadata.get("page", 0))
            hits.append({
                "text": metadata.get("text", ""),
                "document_id": metadata.get("document_id"),
                "filename": metadata.get("filename"),
                # Pinecone stores all numbers as floats, so 3 comes back as 3.0
                "page": int(page) if page is not None else 0,
                "score": match.score,
            })
        return hits

    def delete_document(self, user_id: str, document_id: str) -> None:
        # list() pages through ids with this prefix; delete each page.
        for page in self.index.list(prefix=f"{document_id}#", namespace=user_id):
            ids = [item.id for item in page.vectors if item.id]
            if ids:
                self.index.delete(ids=ids, namespace=user_id)


vector_store = PineconeVectorStore()
