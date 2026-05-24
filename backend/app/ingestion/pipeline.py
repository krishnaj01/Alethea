import uuid

from app.ingestion.loader import load_pdf
from app.ingestion.chunker import chunk_documents
from app.ingestion.embedder import embeddings

from app.core.config import settings
from app.core.qdrant import qdrant_client
from app.core.huggingface import huggingface_client

def ingest_document(path: str):
    # Step 1: Load the PDF document
    documents = load_pdf(path)
    
    # Step 2: Chunk the document into smaller pieces
    chunks = chunk_documents(documents)
    
    # Step 3: Generate embeddings for each chunk
    # chunk_embeddings = embeddings.embed_documents(
    #     [c.page_content for c in chunks]
    # )
    
    chunk_embeddings = [huggingface_client.feature_extraction(
        c.page_content,
        model="ibm-granite/granite-embedding-97m-multilingual-r2",
    ) for c in chunks]

    
    print(f"✅ Generated embeddings for {len(chunk_embeddings)} chunks.")
    
    # Step 4: Prepare data for Qdrant and insert into the collection
    points = []
    
    for i, (chunk, embedding) in enumerate(zip(chunks, chunk_embeddings)):
        point_id = str(uuid.uuid4())  # Generate a unique ID for each chunk
        points.append({
            "id": point_id,
            "vector": embedding,
            "payload": {
                "text": chunk.page_content,
                "source": path,
                "chunk_index": i
            }
        })
    
    qdrant_client.upsert(
        collection_name=settings.QDRANT_COLLECTION_NAME,
        points=points
    )
    print(f"✅ Inserted {len(points)} points into Qdrant collection: {settings.QDRANT_COLLECTION_NAME}")