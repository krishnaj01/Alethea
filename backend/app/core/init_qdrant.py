from qdrant_client.models import Distance, VectorParams
from app.core.qdrant import qdrant_client
from app.core.config import settings

def qdrant_create_collection():
    try:
        collection = qdrant_client.get_collection(settings.QDRANT_COLLECTION_NAME)

        if collection:
            print(f"✅ Collection '{settings.QDRANT_COLLECTION_NAME}' already exists.")
            return

    except Exception as exc:
        print(
            f"❌ Collection '{settings.QDRANT_COLLECTION_NAME}' not found or unavailable. "
            f"Creating it now. Details: {exc}"
        )
        
        qdrant_client.create_collection(
            collection_name=settings.QDRANT_COLLECTION_NAME,
            vectors_config=VectorParams(
                # size=1536,
                # size=2048, # nvidia/llama-nemotron-embed-vl-1b-v2:free
                size=384,

                # Because Phase 1 uses: OpenAI's text-embedding-3-small model which produces 1536-dimensional vectors.

                # This should match the dimension of your embeddings (Phase1: 1536 for OpenAI's text-embedding-3-small model)

                distance=Distance.COSINE

                # Using COSINE distance for semantic similarity search, which is common for text embeddings.
            ),
        )
        
        print(f"✅ Collection '{settings.QDRANT_COLLECTION_NAME}' created successfully.")
        
    finally:
        print("✅ Qdrant collection initialization finished.")
    