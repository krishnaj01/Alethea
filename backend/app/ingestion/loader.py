import logging
from langchain_community.document_loaders import PyPDFLoader
from langchain_core.documents import Document

logger = logging.getLogger(__name__)

def load_pdf(file_path: str) -> list[Document]:
    loader = PyPDFLoader(file_path)
    documents = loader.load()
    logger.debug("Loaded %d pages from %s", len(documents), file_path)
    return documents