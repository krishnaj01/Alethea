# Alethea Backend

FastAPI backend for a Retrieval-Augmented Generation (RAG) workflow over your own PDFs.

Flow:
- Upload PDF documents (stored in Backblaze B2 / S3, or local disk in dev)
- Chunk document text, keeping page numbers for citations
- Embed chunks with OpenAI `text-embedding-3-small` (1536-dim)
- Store vectors in Pinecone: one namespace per user, ids `{document_id}#{chunk_index}`
- Retrieve top-k chunks for a chat question and answer with inline `[n]` citations

## Tech Stack

- FastAPI + SQLAlchemy (Postgres in production, SQLite by default)
- Pinecone (serverless vector database)
- OpenAI (embeddings + `gpt-4o-mini` for answers)
- Google sign-in, with our own session JWT
- `uv` (Python package and environment manager)

## Prerequisites

- Python 3.12+
- `uv` installed: `curl -LsSf https://astral.sh/uv/install.sh | sh`
- A Pinecone index: serverless, **dimension 1536**, **metric cosine** (see `../DEPLOYMENT.md`)

## 1) Configure Environment Variables

Copy `.env.example` to `.env` and fill it in. The essentials:

```env
OPENAI_API_KEY=your_openai_api_key
PINECONE_API_KEY=your_pinecone_api_key
PINECONE_INDEX_NAME=alethea-docs
GOOGLE_CLIENT_ID=your_google_oauth_client_id.apps.googleusercontent.com
JWT_SECRET_KEY=generate_a_long_random_string_here
STORAGE_BACKEND=local   # or s3 with the B2_* settings
```

## 2) Install Dependencies

```bash
uv sync
```

This creates/updates `.venv` and installs dependencies from `pyproject.toml`.

## 3) Run the API

```bash
uv run uvicorn app.main:app --reload
```

On startup the backend checks the Pinecone index exists with the right
dimension and metric, and creates any missing database tables.

App URLs:
- API base: `http://127.0.0.1:8000`
- Swagger docs: `http://127.0.0.1:8000/docs`
- ReDoc: `http://127.0.0.1:8000/redoc`

## 4) Basic Usage

1. Upload a PDF using `POST /api/upload`.
2. Ask a question using `POST /api/chat`.
3. The backend retrieves the top-k relevant chunks from Pinecone and generates a cited answer.
