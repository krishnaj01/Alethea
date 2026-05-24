from langchain_openai import ChatOpenAI

from app.core.config import settings
from app.rag.retriever import retrieve

llm = ChatOpenAI(
    api_key=settings.OPENAI_API_KEY,
    # model="gpt-4o-mini",
    model="openrouter/owl-alpha",
    base_url="https://openrouter.ai/api/v1",
)

def ask_question(question: str):
    retrieved_docs = retrieve(question)
    
    context = "\n\n".join(retrieved_docs)
    
    prompt = f"""
    You are an assistant that helps answer questions based on the following retrieved documents:\n
    
    Context:
    {context}\n\n
    
    Question: 
    {question}\n\n
    
    Answer:
    """
    
    # response = llm(prompt)
    response = llm.invoke(prompt)
    
    print(f"✅ Generated response for the question: {question}")
    
    return response.content