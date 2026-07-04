from fastapi import APIRouter, Depends
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from app.ai.extract import extract_intent
from app.query_runner import UnsupportedIntentError, run_intent
from app.store import GraphStore, get_store

router = APIRouter(prefix="/api/query", tags=["query"])


class NaturalQuery(BaseModel):
    question: str


def get_intent_extractor():
    return extract_intent


@router.post("/natural")
def natural(
    payload: NaturalQuery,
    store: GraphStore = Depends(get_store),
    extractor=Depends(get_intent_extractor),
):
    intent = extractor(payload.question)
    try:
        graph = run_intent(store, intent)
    except UnsupportedIntentError as exc:
        return JSONResponse(
            status_code=422,
            content={"error": {"type": "unsupported_query", "message": str(exc)}},
        )
    return graph.model_dump()
