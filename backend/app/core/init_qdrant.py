from qdrant_client.models import Distance, VectorParams, PayloadSchemaType
from app.core.qdrant import qdrant_client
from app.core.config import settings


EMBEDDING_DIMENSIONS = 1536


def _existing_vector_size(collection) -> int | None:
    try:
        vectors = collection.config.params.vectors
        return getattr(vectors, "size", None)
    except Exception:
        return None


def qdrant_create_collection():
    needs_create = False
    try:
        collection = qdrant_client.get_collection(settings.QDRANT_COLLECTION_NAME)
        existing_size = _existing_vector_size(collection)

        if existing_size == EMBEDDING_DIMENSIONS:
            print(f"✅ Collection '{settings.QDRANT_COLLECTION_NAME}' already exists.")
            return

        if existing_size is not None and existing_size != EMBEDDING_DIMENSIONS:
            print(
                f"⚠️ Collection '{settings.QDRANT_COLLECTION_NAME}' uses vector size "
                f"{existing_size}, expected {EMBEDDING_DIMENSIONS}. Recreating it."
            )
            qdrant_client.delete_collection(settings.QDRANT_COLLECTION_NAME)
            needs_create = True

    except Exception as exc:
        print(
            f"❌ Collection '{settings.QDRANT_COLLECTION_NAME}' not found or unavailable. "
            f"Creating it now. Details: {exc}"
        )
        needs_create = True

    if needs_create:
        qdrant_client.create_collection(
            collection_name=settings.QDRANT_COLLECTION_NAME,
            vectors_config=VectorParams(
                size=EMBEDDING_DIMENSIONS,
                distance=Distance.COSINE,
            ),
        )

        # Index user_id so per-user filtering (see app/rag/retriever.py) is fast
        # instead of scanning every vector in the collection.
        qdrant_client.create_payload_index(
            collection_name=settings.QDRANT_COLLECTION_NAME,
            field_name="user_id",
            field_schema=PayloadSchemaType.KEYWORD,
        )

        print(f"✅ Collection '{settings.QDRANT_COLLECTION_NAME}' created successfully.")

    print("✅ Qdrant collection initialization finished.")
