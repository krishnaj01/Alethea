from fastapi import FastAPI

from app.api.upload import router as upload_router
from app.api.chat import router as chat_router

from app.core.init_qdrant import qdrant_create_collection

app = FastAPI()

@app.on_event("startup")
def startup_event():
    qdrant_create_collection()
    

@app.get("/")
def read_root():
    return {"message": "Welcome EnterpriseRAG Backend! For API documentation, visit /docs or /redoc."}

app.include_router(upload_router, prefix="/api")
app.include_router(chat_router, prefix="/api")