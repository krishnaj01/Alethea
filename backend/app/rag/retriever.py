from qdrant_client.models import Filter, FieldCondition, MatchValue

from app.core.config import settings
from app.core.qdrant import qdrant_client
from app.ingestion.embedder import embed_query


def retrieve(query: str, user_id: str, chat_id: str, top_k: int = 10) -> list[dict]:
    """Returns the top-k chunks for this query, scoped to documents owned by
    `user_id` and attached to `chat_id` so content is strictly isolated per chat.
    Each result keeps its source metadata (filename, page) for citations."""

    vector = embed_query(query)

    user_and_chat_filter = Filter(
        must=[
            FieldCondition(key="user_id", match=MatchValue(value=user_id)),
            FieldCondition(key="chat_id", match=MatchValue(value=chat_id)),
        ]
    )

    if hasattr(qdrant_client, "query_points"):
        response = qdrant_client.query_points(
            collection_name=settings.QDRANT_COLLECTION_NAME,
            query=vector,
            query_filter=user_and_chat_filter,
            limit=top_k,
        )
        hits = response.points
    else:
        # Backward compatibility with older qdrant-client versions.
        hits = qdrant_client.search(
            collection_name=settings.QDRANT_COLLECTION_NAME,
            query_vector=vector,
            query_filter=user_and_chat_filter,
            limit=top_k,
        )

    print(f"✅ Retrieved {len(hits)} results for query: {query!r}")

    return [
        {
            "text": hit.payload["text"],
            "document_id": hit.payload.get("document_id"),
            "filename": hit.payload.get("filename"),
            "page": hit.payload.get("page_display", hit.payload.get("page", 0)),
            "score": hit.score,
        }
        for hit in hits
    ]
