"""
One-off migration: copy every chunk from the old Qdrant collection into Pinecone.
Delete this script once the migration is done -- the app no longer uses Qdrant.

- Qdrant is read through its plain REST API (no qdrant-client dependency).
  It needs QDRANT_URL, QDRANT_API_KEY and QDRANT_COLLECTION_NAME, read from
  the environment or backend/.env; the app itself ignores these.
- Vectors are copied as-is (same OpenAI embedding model), so there is no
  re-embedding cost and search results stay the same.
- Each chunk goes into namespace = its user_id, with the deterministic id
  "{document_id}#{chunk_index}". Re-running is safe: it overwrites in place.
- Chunks whose document no longer exists in the database (left behind by the
  old delete bug) are skipped unless --include-orphans is passed.
- Afterwards it verifies per-namespace counts and checks that a sample of
  chunks finds itself as the top match in Pinecone.

Usage (from the backend/ folder):
    .venv/bin/python -m scripts.migrate_qdrant_to_pinecone --dry-run
    .venv/bin/python -m scripts.migrate_qdrant_to_pinecone
"""
import argparse
import os
import random
import sys
import time
from collections import Counter, defaultdict
from urllib.parse import urlparse

import httpx
from dotenv import dotenv_values

from app.core.config import BASE_DIR, settings
from app.core.database import SessionLocal
from app.core.vectorstore import ChunkRecord, chunk_id, vector_store
from app.models import Document

SCROLL_PAGE_SIZE = 256
REQUIRED_FIELDS = ("user_id", "chat_id", "document_id", "chunk_index")


def qdrant_config() -> tuple[str, str, str]:
    env = {**dotenv_values(BASE_DIR / ".env"), **os.environ}
    url = (env.get("QDRANT_URL") or "").rstrip("/")
    api_key = env.get("QDRANT_API_KEY") or ""
    collection = env.get("QDRANT_COLLECTION_NAME") or ""
    if not url or not collection:
        sys.exit("Set QDRANT_URL, QDRANT_API_KEY and QDRANT_COLLECTION_NAME (env or backend/.env) to migrate.")
    if urlparse(url).port is None:
        url += ":6333"  # Qdrant's REST port; qdrant-client used to add this implicitly
    return url, api_key, collection


def read_qdrant_points() -> list[dict]:
    """Returns [{id, vector, payload}] for every point, via POST /points/scroll."""
    url, api_key, collection = qdrant_config()
    print(f"Reading all points from Qdrant collection '{collection}'...")
    headers = {"api-key": api_key} if api_key else {}

    points, offset = [], None
    with httpx.Client(timeout=120) as client:
        while True:
            body = {"limit": SCROLL_PAGE_SIZE, "with_payload": True, "with_vector": True}
            if offset is not None:
                body["offset"] = offset
            response = client.post(f"{url}/collections/{collection}/points/scroll", headers=headers, json=body)
            response.raise_for_status()
            result = response.json()["result"]
            points.extend(result["points"])
            offset = result.get("next_page_offset")
            if offset is None:
                return points


def to_records(points: list[dict], include_orphans: bool) -> tuple[dict[str, list[ChunkRecord]], Counter]:
    db = SessionLocal()
    try:
        existing_docs = {doc_id for (doc_id,) in db.query(Document.id).all()}
    finally:
        db.close()

    skipped = Counter()
    by_user: dict[str, dict[str, ChunkRecord]] = defaultdict(dict)  # user -> id -> record (dedupes)
    for p in points:
        payload = p.get("payload") or {}
        vector = p.get("vector")
        if any(payload.get(f) is None for f in REQUIRED_FIELDS):
            skipped["missing required payload fields"] += 1
            continue
        if not include_orphans and payload["document_id"] not in existing_docs:
            skipped["document deleted from database (orphan)"] += 1
            continue
        if not isinstance(vector, list):
            skipped["unexpected vector format"] += 1
            continue

        record_id = chunk_id(payload["document_id"], int(payload["chunk_index"]))
        by_user[payload["user_id"]][record_id] = ChunkRecord(id=record_id, vector=vector, metadata=dict(payload))

    return {user: list(recs.values()) for user, recs in by_user.items()}, skipped


def verify(by_user: dict[str, list[ChunkRecord]], sample_size: int = 10) -> bool:
    index = vector_store.index
    expected = {user: len(recs) for user, recs in by_user.items()}
    print("\nVerifying namespace counts (Pinecone stats can take a few seconds to catch up)...")
    counts = {}
    for _ in range(12):
        stats = index.describe_index_stats()
        counts = {user: stats.namespaces[user].vector_count if user in stats.namespaces else 0 for user in expected}
        if all(counts[u] >= expected[u] for u in expected):
            break
        time.sleep(5)

    ok = True
    for user, want in expected.items():
        got = counts.get(user, 0)
        ok &= got >= want
        print(f"  namespace {user}: expected >= {want}, found {got}  [{'ok' if got >= want else 'MISMATCH'}]")

    all_records = [(user, r) for user, recs in by_user.items() for r in recs]
    sample = random.sample(all_records, min(sample_size, len(all_records)))
    print(f"\nSpot-checking {len(sample)} chunks (each should be its own top match)...")
    for user, record in sample:
        matches = index.query(
            vector=record.vector,
            top_k=1,
            namespace=user,
            filter={"chat_id": {"$eq": record.metadata["chat_id"]}},
        ).matches
        top = matches[0].id if matches else None
        ok &= top == record.id
        print(f"  {record.id}: {'ok' if top == record.id else f'MISMATCH (top match {top})'}")
    return ok


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--dry-run", action="store_true", help="read and plan only; write nothing to Pinecone")
    parser.add_argument("--include-orphans", action="store_true", help="also copy chunks of documents deleted from the DB")
    args = parser.parse_args()

    points = read_qdrant_points()
    print(f"  {len(points)} points read.")

    by_user, skipped = to_records(points, args.include_orphans)
    total = sum(len(r) for r in by_user.values())
    print(f"\nPlan: {total} chunks into Pinecone index '{settings.PINECONE_INDEX_NAME}':")
    for user, recs in by_user.items():
        docs = len({r.metadata["document_id"] for r in recs})
        print(f"  namespace {user}: {len(recs)} chunks from {docs} documents")
    for reason, n in skipped.items():
        print(f"  skipped {n}: {reason}")

    if args.dry_run:
        print("\nDry run: nothing written.")
        return

    vector_store.ensure_ready()
    for user, recs in by_user.items():
        vector_store.upsert_chunks(user, recs)
        print(f"  upserted {len(recs)} chunks into namespace {user}")

    if verify(by_user):
        print("\n✅ Migration verified.")
    else:
        sys.exit("\n❌ Verification failed; see MISMATCH lines above. Safe to re-run.")


if __name__ == "__main__":
    main()
