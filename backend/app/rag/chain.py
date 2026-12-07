import logging
import re

from langchain_openai import ChatOpenAI

from app.core.config import settings
from app.rag.retriever import retrieve

logger = logging.getLogger(__name__)

# Matches citation groups the model writes: [1], [1, 3], [2,4,5]. Adjacent
# groups like [2][4] match separately.
_CITATION_GROUP_RE = re.compile(r"\[(\d+(?:\s*,\s*\d+)*)\]")


def cited_markers(answer: str, max_marker: int) -> set[int]:
    """Returns the source numbers the answer actually cites, ignoring any
    number that isn't a real source (e.g. a stray [0] or [99])."""
    markers = set()
    for group in _CITATION_GROUP_RE.findall(answer):
        for number in group.split(","):
            n = int(number)
            if 1 <= n <= max_marker:
                markers.add(n)
    return markers


llm = ChatOpenAI(
    api_key=settings.OPENAI_API_KEY,
    model=settings.OPENAI_CHAT_MODEL,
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

    # Only return sources the answer actually cites. Markers keep their
    # original numbers so the chips match the [n] in the answer text.
    used = cited_markers(response.content, max_marker=len(retrieved))
    citations = [
        {
            "marker": i + 1,
            "document_id": r["document_id"],
            "filename": r["filename"],
            "page": r["page"],
            "snippet": r["text"][:280],
        }
        for i, r in enumerate(retrieved)
        if i + 1 in used
    ]

    logger.info(
        "Answered question (%d chars) in chat %s: cited %d of %d sources",
        len(question), chat_id, len(citations), len(retrieved),
    )
    return {"answer": response.content, "citations": citations}
