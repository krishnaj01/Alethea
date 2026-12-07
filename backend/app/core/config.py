from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent.parent.parent
# app/core/config.py -> app/core -> app -> backend


class Settings(BaseSettings):
    """Application settings. All values are read from environment variables
    or a .env file in the backend root (see .env.example)."""

    APP_NAME: str = "EnterpriseRAG Backend"
    # DEBUG, INFO, WARNING or ERROR
    LOG_LEVEL: str = "INFO"

    # --- LLM / embeddings ---
    OPENAI_API_KEY: str
    # Model that writes the answers. (The embedding model is fixed in
    # app/ingestion/embedder.py: changing it means re-embedding everything.)
    OPENAI_CHAT_MODEL: str = "gpt-4o-mini"

    # --- Vector DB (Pinecone serverless index, dimension 1536, metric cosine) ---
    PINECONE_API_KEY: str
    PINECONE_INDEX_NAME: str

    # --- Relational DB (users, documents, chat history) ---
    # Defaults to a local SQLite file for easy dev setup. In production,
    # point this at Postgres, e.g.:
    # postgresql+psycopg2://user:pass@host:5432/dbname
    DATABASE_URL: str = f"sqlite:///{BASE_DIR / 'app.db'}"

    # --- File storage ---
    # "local" for dev, "s3" for production (S3-compatible storage such as
    # AWS S3, Backblaze B2, MinIO, etc.)
    STORAGE_BACKEND: str = "local"
    LOCAL_STORAGE_DIR: str = str(BASE_DIR / "uploads")

    # Backward-compatible S3-compatible storage settings.
    # For Backblaze B2, prefer the B2_* env vars below; for older deployments,
    # the S3_* names still work.
    S3_BUCKET_NAME: str = ""
    S3_REGION: str = ""
    S3_ENDPOINT_URL: str = ""  # leave blank for AWS S3; set for B2/MinIO/etc.
    S3_ACCESS_KEY_ID: str = ""
    S3_SECRET_ACCESS_KEY: str = ""

    # Preferred Backblaze B2 aliases.
    B2_BUCKET_NAME: str = ""
    B2_REGION: str = ""
    B2_ENDPOINT_URL: str = ""
    B2_ACCESS_KEY_ID: str = ""
    B2_SECRET_ACCESS_KEY: str = ""

    # --- Auth (Google OAuth + our own session JWT) ---
    GOOGLE_CLIENT_ID: str = ""
    GOOGLE_CLIENT_SECRET: str = ""
    JWT_SECRET_KEY: str = "change-me-in-production"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days

    # --- CORS ---
    # Comma-separated list of allowed frontend origins, e.g.
    # "http://localhost:5173,https://myapp.vercel.app"
    CORS_ORIGINS: str = "http://localhost:5173"

    model_config = SettingsConfigDict(
        env_file=BASE_DIR / ".env",
        extra="ignore",
    )

    @property
    def object_storage_bucket_name(self) -> str:
        return self.B2_BUCKET_NAME or self.S3_BUCKET_NAME

    @property
    def object_storage_region(self) -> str:
        return self.B2_REGION or self.S3_REGION

    @property
    def object_storage_endpoint_url(self) -> str:
        return self.B2_ENDPOINT_URL or self.S3_ENDPOINT_URL

    @property
    def object_storage_access_key_id(self) -> str:
        return self.B2_ACCESS_KEY_ID or self.S3_ACCESS_KEY_ID

    @property
    def object_storage_secret_access_key(self) -> str:
        return self.B2_SECRET_ACCESS_KEY or self.S3_SECRET_ACCESS_KEY


settings = Settings()
