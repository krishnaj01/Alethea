from qdrant_client import QdrantClient
from app.core.config import settings

qdrant_client = QdrantClient(
    url=settings.QDRANT_URL,
    api_key=settings.QDRANT_API_KEY or None,  # required for Qdrant Cloud, unused for local docker
    timeout=120,
)
