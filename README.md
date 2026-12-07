# Enterprise RAG — Full Stack

A chat interface for asking questions over your own PDFs, with answers that
cite the exact source page — backed by Pinecone, Backblaze B2, and
Google sign-in.

```
project/
├── backend/     FastAPI (RAG pipeline, auth, storage, DB)
├── frontend/    React + Vite + Tailwind (chat UI, PDF viewer, dark mode)
└── DEPLOYMENT.md   Step-by-step: Google OAuth, B2, Pinecone, hosting
```

## What changed from the original backend

- **Storage**: uploads no longer live in a local `uploads/` folder (that
  doesn't survive a redeploy). `app/core/storage.py` is a small abstraction —
  local disk for dev, Backblaze B2 (S3-compatible) for production. The
  frontend never talks to the bucket directly — every PDF is streamed
  through `GET /documents/{id}/file` on the backend, so there's no bucket
  CORS config or presigned-URL handling to get right on the client.
- **Citations**: `PyPDFLoader` already tags each page with a `page` number;
  that's now carried through chunking → embeddings → Pinecone metadata, so every
  retrieved chunk knows its source file and page. The LLM is prompted to cite
  `[n]` markers, and the API returns a structured `citations` array the
  frontend renders as clickable chips.
- **Bug fix**: the original code embedded documents with OpenAI
  (`text-embedding-3-small`, 1536-dim) but embedded queries with a
  HuggingFace model (384-dim) against a 384-dim collection — a
  dimension mismatch that would fail at query time. Both sides now use the
  same OpenAI model, `text-embedding-3-small` (`app/ingestion/embedder.py`).
- **Vector store**: Pinecone serverless (`app/core/vectorstore.py`), one
  namespace per user and deterministic chunk ids `{document_id}#{chunk_index}`,
  so re-ingestion is idempotent and deleting a document removes its vectors.
- **Auth**: Google OAuth → backend verifies the ID token → issues its own
  session JWT. Documents, chats, and vector search are all scoped per user.
- **Upload validation**: 100MB size cap and a PDF magic-byte check (not just
  trusting the file extension/content-type), enforced while streaming so an
  oversized file is rejected without ever being fully buffered.
- **Database**: added SQLAlchemy models for users, documents, chats, and
  messages (SQLite by default, swap to Postgres via `DATABASE_URL`).

## What's new on the frontend

React + Vite + Tailwind, with:
- Google sign-in
- Chat UI with markdown rendering and per-message citation chips
- A PDF viewer pane (continuous scroll, all pages loaded up front, real
  selectable text — not page images) that jumps straight to the cited page
- A document sidebar showing upload/processing status
- Light/dark mode (CSS variables, persisted, no flash-of-wrong-theme on load)

See `DEPLOYMENT.md` for the full setup — Google Cloud Console, B2 bucket +
application key, Pinecone index, and where to host both halves.
