from fastapi import APIRouter
from pydantic import BaseModel

from app.rag.chain import ask_question

router = APIRouter()

class ChatRequest(BaseModel):
    question: str
    
@router.post("/chat")
def chat(request: ChatRequest):
    answer = ask_question(request.question)
    
    return {
        "answer": answer
    }