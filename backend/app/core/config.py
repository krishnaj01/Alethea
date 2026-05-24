from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

# BaseSettings is a special Pydantic class designed for application configuration.

# Define the application settings using Pydantic's BaseSettings. This allows us to easily manage configuration through environment variables or a .env file.

BASE_DIR = Path(__file__).resolve().parent.parent.parent
# app/core/config.py -> app/core -> app -> backend

class Settings(BaseSettings):
    """Application settings."""

    APP_NAME: str = "EnterpriseRAG Backend"
    OPENAI_API_KEY: str
    QDRANT_URL: str
    QDRANT_COLLECTION_NAME: str
    HF_TOKEN: str
    
    # Specify that the settings should be loaded from a .env file
    # class Config:
    #     env_file = ".env"
    model_config = SettingsConfigDict(
        env_file=BASE_DIR / ".env",
        extra="ignore"
    )
        
        
settings = Settings()
print("✅ Settings loaded successfully.")
# print(settings.model_dump())