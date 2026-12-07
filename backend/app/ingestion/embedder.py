"""OpenAI embedding helpers shared by ingestion and retrieval.

Both document ingestion and query retrieval must use the same embedding model
and vector size, otherwise Pinecone will reject the vectors or return garbage
matches. We use `text-embedding-3-small` with explicit 1536-dimensional
outputs so the collection schema stays stable.
"""
from openai import OpenAI

from app.core.config import settings

EMBEDDING_MODEL = "text-embedding-3-small"
EMBEDDING_DIMENSIONS = 1536

openai_client = OpenAI(api_key=settings.OPENAI_API_KEY)


def _embed_batch(texts: list[str]) -> list[list[float]]:
    response = openai_client.embeddings.create(
        model=EMBEDDING_MODEL,
        input=texts,
        dimensions=EMBEDDING_DIMENSIONS,
    )
    return [item.embedding for item in response.data]


def embed_texts(texts: list[str]) -> list[list[float]]:
    return _embed_batch(texts)


def embed_query(text: str) -> list[float]:
    return _embed_batch([text])[0]
