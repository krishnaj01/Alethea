# Deployment Guide

This covers everything needed to take this from your laptop to a hosted app:
Google OAuth setup, Backblaze B2 for file storage, Pinecone, a database,
and where to actually host the backend/frontend.

---

## 1. Google OAuth setup (do this first)

1. Go to [Google Cloud Console](https://console.cloud.google.com/) → create a
   new project (or pick an existing one).
2. **APIs & Services → OAuth consent screen**
   - User type: "External" (unless you have a Google Workspace org).
   - Fill in app name, support email. You can leave scopes at the default
     (email, profile, openid) — that's all this app needs.
   - Add yourself as a test user while the app is in "Testing" mode (Google
     limits unverified apps to 100 test users; fine for a project/demo — you
     only need verification if you're launching publicly at scale).
3. **APIs & Services → Credentials → Create Credentials → OAuth client ID**
   - Application type: **Web application**
   - **Authorized JavaScript origins**: add every origin your frontend runs
     on, e.g. `http://localhost:5173` and `https://your-app.vercel.app`
   - **Authorized redirect URIs**: not required for this flow (we use Google
     Identity Services' one-tap/button flow, which is JS-origin based, not a
     redirect-based flow) — you can leave it empty.
4. Copy the generated **Client ID** (ends in `.apps.googleusercontent.com`).
   You do NOT need the client secret — the backend verifies ID tokens using
   Google's public keys, not a secret.
5. Put the Client ID in:
   - `frontend/.env` → `VITE_GOOGLE_CLIENT_ID`
   - `backend/.env` → `GOOGLE_CLIENT_ID` (the backend checks incoming tokens
     were issued for this exact client ID, so it must match)

That's the whole setup — no consent-screen review needed for testing/personal
use, and nothing else to configure on Google's side.

---

## 2. Backblaze B2 (file storage)

Local disk storage will NOT survive a redeploy on any hosting platform, so
production uses B2 (S3-compatible, generous free tier, no egress fees to
most CDNs). The frontend never talks to B2 directly — every PDF request goes
through the backend at `GET /documents/{id}/file`, which streams the bytes
straight through. That means you do **not** need to configure bucket CORS
or public access for the viewer to work; the bucket can stay fully private.

1. [backblaze.com](https://www.backblaze.com) → **B2 Cloud Storage** →
   **Create a Bucket**. Private is fine (and preferred, since nothing
   accesses it directly from the browser).
2. **Account → App Keys → Add a New Application Key**
   - Scope it to just this bucket.
   - Copy the **keyID** and **applicationKey** — B2 shows the application
     key only once.
3. On the bucket's page, note its **Endpoint** (e.g.
   `s3.us-west-004.backblazeb2.com`) and **Region** (e.g. `us-west-004`).
4. Fill in `backend/.env`:
   ```
   STORAGE_BACKEND=s3
   B2_BUCKET_NAME=your-bucket-name
   B2_REGION=us-west-004
   B2_ENDPOINT_URL=https://s3.us-west-004.backblazeb2.com
   B2_ACCESS_KEY_ID=<keyID>
   B2_SECRET_ACCESS_KEY=<applicationKey>
   ```

The 100MB upload cap and PDF-signature check are enforced in
`app/api/upload.py` before anything reaches B2, so oversized or non-PDF files
never get uploaded in the first place.

---

## 3. Pinecone (vector database)

1. [app.pinecone.io](https://app.pinecone.io) → create a project, then
   **Create index**:
   - Name: e.g. `alethea-docs`
   - Configuration: **custom / bring your own vectors** (not an integrated
     embedding model -- embeddings come from OpenAI)
   - Dimension **1536**, metric **cosine** (must match
     `text-embedding-3-small` in `app/ingestion/embedder.py`)
   - Capacity mode **Serverless**, AWS `us-east-1` (the free Starter plan region)
2. **API Keys** → create a key.
3. `backend/.env` (and the same on your backend host):
   ```
   PINECONE_API_KEY=...
   PINECONE_INDEX_NAME=alethea-docs
   ```
   The index is not created automatically: on startup the backend only
   checks that it exists with the right dimension and metric, and refuses to
   start otherwise. Each user's chunks live in their own namespace
   (namespace = user id), so one user's search can never touch another's.

---

## 4. Database (users, documents, chat history)

Defaults to a local SQLite file — fine for local dev, but most hosting
platforms wipe local disk on redeploy, so use Postgres in production.
Free options that work with zero extra setup: **Supabase**, **Neon**, or
**Railway Postgres**. Copy the connection string into:

```
DATABASE_URL=postgresql+psycopg2://user:password@host:5432/dbname
```

Tables are created automatically on startup (`init_db()` in `app/main.py`).

---

## 5. Hosting

**Backend** — any container host works since there's a `Dockerfile`:
- [Render](https://render.com) — "New Web Service" → connect the repo →
  it detects the Dockerfile. Add all the `backend/.env` variables under
  Environment.
- [Railway](https://railway.app) — similar flow, and can host Postgres
  alongside it in the same project.
- [Fly.io](https://fly.io) — `fly launch` from the `backend/` folder.

Whichever you pick, set `CORS_ORIGINS` to your deployed frontend URL, and
set the platform's request body size limit to at least 100MB+ (Render/Fly's
defaults are already generous; if you put a reverse proxy like Nginx in
front, add `client_max_body_size 100M;`).

**Frontend** — [Vercel](https://vercel.com) or [Netlify](https://netlify.com):
- Root directory: `frontend/`
- Build command: `npm run build`, output directory: `dist`
- Env vars: `VITE_API_URL` (your deployed backend's `/api` URL) and
  `VITE_GOOGLE_CLIENT_ID`
- Add the deployed frontend URL to Google's **Authorized JavaScript
  origins** (step 1.3) and to `CORS_ORIGINS` on the backend.

---

## 6. Running locally end-to-end

```bash
# Backend
cd backend
cp .env.example .env   # fill in the values above
uv sync                # installs exactly what uv.lock pins (same as the Render build)
uv run uvicorn app.main:app --reload

# Frontend (separate terminal)
cd frontend
cp .env.example .env   # fill in VITE_GOOGLE_CLIENT_ID + VITE_API_URL
npm install
npm run dev
```

Visit `http://localhost:5173`, sign in with Google, upload a PDF, and ask
it a question — the answer will come back with clickable `[n]` citation
chips that open the PDF to the exact page the answer came from.
