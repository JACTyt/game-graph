from fastapi import APIRouter
from pydantic import BaseModel

from app.external.wikidata import resolve_search_candidates

router = APIRouter(prefix="/api/search", tags=["search"])


class SearchCandidate(BaseModel):
    id: str
    type: str
    label: str
    description: str | None = None
    year: int | None = None


@router.get("/wikidata", response_model=list[SearchCandidate])
async def wikidata_search(q: str) -> list[SearchCandidate]:
    """Free-text search against live Wikidata. Returns a ranked list of typed
    gaming entities to disambiguate; picking one is done client-side (it merges
    the node and registers it via /api/graph/register)."""
    candidates = await resolve_search_candidates(q)
    return [
        SearchCandidate(
            id=f"wd:{c['qid']}",
            type=c["type"],
            label=c["label"],
            description=c.get("description"),
            year=c.get("year"),
        )
        for c in candidates
    ]
