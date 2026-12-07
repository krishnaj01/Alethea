from app.core.vectorstore import vector_store
from app.ingestion.embedder import embed_query


def retrieve(query: str, user_id: str, chat_id: str, top_k: int = 10) -> list[dict]:
    """Returns the top-k chunks for this query, scoped to documents owned by
    `user_id` and attached to `chat_id` so content is strictly isolated per chat.
    Each result keeps its source metadata (filename, page) for citations."""

    vector = embed_query(query)
    hits = vector_store.search(vector, user_id=user_id, chat_id=chat_id, top_k=top_k)

    print(f"✅ Retrieved {len(hits)} results for query: {query!r}")
    return hits
