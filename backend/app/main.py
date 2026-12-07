from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.core.logging_config import setup_logging

# Before importing the rest of the app, so their loggers use this config
setup_logging(settings.LOG_LEVEL)

from app.api.auth import router as auth_router  # noqa: E402
from app.api.chat import router as chat_router  # noqa: E402
from app.api.documents import router as documents_router  # noqa: E402
from app.api.upload import router as upload_router  # noqa: E402
from app.core.database import init_db  # noqa: E402
from app.core.vectorstore import vector_store  # noqa: E402


@asynccontextmanager
async def lifespan(app: FastAPI):
    vector_store.ensure_ready()
    init_db()
    yield


app = FastAPI(title=settings.APP_NAME, lifespan=lifespan)

origins = [o.strip() for o in settings.CORS_ORIGINS.split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def read_root():
    return {"message": "Welcome to Alethea Backend! For API documentation, visit /docs or /redoc."}


app.include_router(auth_router, prefix="/api", tags=["auth"])
app.include_router(upload_router, prefix="/api", tags=["upload"])
app.include_router(chat_router, prefix="/api", tags=["chat"])
app.include_router(documents_router, prefix="/api", tags=["documents"])
