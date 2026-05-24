from pathlib import Path

from fastapi import APIRouter, UploadFile

from app.ingestion.pipeline import ingest_document

router = APIRouter()
UPLOAD_DIR = "uploads"

@router.post("/upload")
async def upload_document(
    file: UploadFile
):
    # Ensure the upload directory exists
    Path(UPLOAD_DIR).mkdir(parents=True, exist_ok=True)
    
    # Save the uploaded file to the server
    file_location = Path(UPLOAD_DIR) / file.filename
    
    with open(file_location, "wb") as f:
        f.write(await file.read())
    
    # Ingest the document into the system
    ingest_document(str(file_location))
    
    return {
        "message": "uploaded"
    }