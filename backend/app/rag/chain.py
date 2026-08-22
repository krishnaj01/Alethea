from langchain_openai import ChatOpenAI

from app.core.config import settings
from app.rag.retriever import retrieve

llm = ChatOpenAI(
    api_key=settings.OPENAI_API_KEY,
    model="gpt-4o-mini",
)


def ask_question(question: str, user_id: str, chat_id: str) -> dict:
    """Retrieves relevant chunks, asks the LLM to answer using only those
    chunks (each tagged with a [n] source marker), and returns both the
    answer text and a structured citations list the frontend can render as
    clickable chips that jump the PDF viewer to the right page."""

    retrieved = retrieve(question, user_id=user_id, chat_id=chat_id)

    if not retrieved:
        return {
            "answer": "I don't have any relevant documents to answer that yet. "
                      "Try uploading a PDF first.",
            "citations": [],
        }

    numbered_context = "\n\n".join(
        f"[{i + 1}] (source: {r['filename']}, page {r['page']})\n{r['text']}"
        for i, r in enumerate(retrieved)
    )

    prompt = f"""You are an assistant that answers questions using ONLY the numbered
sources below. Every factual claim in your answer must include the matching
[n] marker(s) for the source(s) it came from, right after the claim. If the
sources don't contain the answer, say so plainly instead of guessing.

Sources:
{numbered_context}

Question:
{question}

Answer (with inline [n] citation markers):"""

    response = llm.invoke(prompt)

    print(f"✅ Generated response for the question: {question!r}")

    citations = [
        {
            "marker": i + 1,
            "document_id": r["document_id"],
            "filename": r["filename"],
            "page": r["page"],
            "snippet": r["text"][:280],
        }
        for i, r in enumerate(retrieved)
    ]

    return {"answer": response.content, "citations": citations}
