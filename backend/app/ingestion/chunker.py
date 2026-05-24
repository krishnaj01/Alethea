from langchain_text_splitters import RecursiveCharacterTextSplitter

splitter = RecursiveCharacterTextSplitter(
    chunk_size=1000, 
    chunk_overlap=200
)

def chunk_documents(documents: list[str]) -> list[str]:
    print(f"🔍 Starting to chunk {len(documents)} documents...")
    return splitter.split_documents(documents)


# Later we'll replace this with semantic chunking.