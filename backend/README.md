# Basic Enterprise RAG Backend

FastAPI backend for a basic Retrieval-Augmented Generation (RAG) workflow.

Current flow:
- Upload PDF documents
- Chunk document text
- Generate embeddings
- Store vectors in Qdrant
- Retrieve top-k context for chat queries

## Tech Stack

- FastAPI
- Qdrant (vector database)
- Hugging Face Inference API (embeddings)
- `uv` (Python package and environment manager)

## Prerequisites

- Python 3.12+
- Docker and Docker Compose
- `uv` installed

Install `uv` (Linux/macOS):

```bash
curl -LsSf https://astral.sh/uv/install.sh | sh
```

Verify:

```bash
uv --version
```

## 1) Start Qdrant Locally (Docker Compose)

This project already includes a `docker-compose.yml` for Qdrant.

Start Qdrant:

```bash
docker compose up -d
```

Check status:

```bash
docker compose ps
```

View logs:

```bash
docker compose logs -f qdrant
```

Stop Qdrant:

```bash
docker compose down
```

Qdrant default API URL:

```text
http://localhost:6333
```

## 2) Configure Environment Variables

Create a `.env` file in the backend root:

```env
APP_NAME=EnterpriseRAG Backend
QDRANT_URL=http://localhost:6333
QDRANT_COLLECTION_NAME=enterprise_docs

# Required by current ingestion/retrieval flow
HF_TOKEN=your_huggingface_token

# Keep this if any OpenAI-based path is used in your code
OPENAI_API_KEY=your_openai_api_key
```

Notes:
- `HF_TOKEN` is required for Hugging Face embedding calls.
- `OPENAI_API_KEY` is still part of settings and may be used by OpenAI embedding code paths.

## 3) Install Dependencies with `uv`

From the backend root:

```bash
uv sync
```

This creates/updates `.venv` and installs dependencies from `pyproject.toml`.

## 4) Run the API

Start the FastAPI app with reload:

```bash
uv run uvicorn app.main:app --reload
```

App URLs:
- API base: `http://127.0.0.1:8000`
- Swagger docs: `http://127.0.0.1:8000/docs`
- ReDoc: `http://127.0.0.1:8000/redoc`

## 5) Basic Usage

1. Upload a PDF using `POST /api/upload`.
2. Ask a question using `POST /api/chat`.
3. The backend retrieves top-k relevant chunks from Qdrant and generates the response.

## Development Commands

```bash
# Sync dependencies
uv sync

# Run app
uv run uvicorn app.main:app --reload

# Stop local services
docker compose down
```
