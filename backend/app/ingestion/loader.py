from langchain_community.document_loaders import PyPDFLoader

def load_pdf(file_path: str) -> list[str]:
    loader = PyPDFLoader(file_path)
    documents = loader.load()
    print(f"✅ Loaded {len(documents)} documents from PDF: {file_path}")
    return documents