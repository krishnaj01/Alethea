# from app.ingestion.embedder import embeddings

from app.core.config import settings
from app.core.qdrant import qdrant_client
from app.core.huggingface import huggingface_client



def retrieve(query: str, top_k: int = 5):
    
    # vector = embeddings.embed_query(query)
    
    vector = huggingface_client.feature_extraction(
        query,
        model="ibm-granite/granite-embedding-97m-multilingual-r2"
    )

    if hasattr(qdrant_client, "query_points"):
        response = qdrant_client.query_points(
            collection_name=settings.QDRANT_COLLECTION_NAME,
            query=vector,
            limit=top_k,
        )
        hits = response.points
    else:
        # Backward compatibility with older qdrant-client versions.
        hits = qdrant_client.search(
            collection_name=settings.QDRANT_COLLECTION_NAME,
            query_vector=vector,
            limit=top_k,
        )
        
        
    # result = client.search(
    #     collection_name=settings.COLLECTION_NAME,
    #     query_vector=vector,
    #     limit=5
    # )

    # return [
    #     hit.payload["text"]
    #     for hit in result
    # ]

    print(f"✅ Retrieved {len(hits)} results for query: {query}")

    return [hit.payload["text"] for hit in hits]