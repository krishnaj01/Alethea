import logging
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_core.documents import Document

logger = logging.getLogger(__name__)

splitter = RecursiveCharacterTextSplitter(
    chunk_size=1000,
    chunk_overlap=200
)

def chunk_documents(documents: list[Document]) -> list[Document]:
    """Splits page-level Documents into smaller chunks. `split_documents`
    preserves each source Document's metadata (including `page`, set by
    PyPDFLoader) onto every chunk it produces from that page, which is what
    lets us cite an exact page number later."""
    logger.debug("Chunking %d pages", len(documents))
    return splitter.split_documents(documents)
