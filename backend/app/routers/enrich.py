import asyncio

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from app.external.wiki import fetch_wikipedia_summary
from app.external.wikidata import wikipedia_title_for_qid
from app.models import EnrichmentResult, GraphNode
from app.store import GraphStore, get_store

router = APIRouter(prefix="/api/enrich", tags=["enrich"])

# Successful lookups are cached in memory keyed by node id. Misses are not
# cached, so a transient network failure can be retried on the next request.
_CACHE: dict[str, EnrichmentResult] = {}
_MAX_CONCURRENCY = 6


def _candidate_titles(node: GraphNode) -> list[str]:
    """Wikipedia page titles to try, most specific first."""
    override = (node.properties or {}).get("wikipedia")
    if override:
        return [override]
    label = node.label
    if node.type == "Game":
        return [f"{label} (video game)", label]
    if node.type == "Engine":
        return [f"{label} (game engine)", label]
    if node.type == "Franchise":
        return [f"{label} (series)", f"{label} (franchise)", label]
    return [label]


async def _resolve(node_id: str, node: GraphNode) -> EnrichmentResult:
    if node_id in _CACHE:
        return _CACHE[node_id]

    titles: list[str] = []
    # A discovered node carries its Wikidata QID; its exact enwiki sitelink is
    # the most reliable title, so try that before label-based guesses.
    qid = (node.properties or {}).get("wikidata")
    if qid:
        sitelink = await wikipedia_title_for_qid(qid)
        if sitelink:
            titles.append(sitelink)
    titles.extend(_candidate_titles(node))

    result = EnrichmentResult(found=False)
    for title in titles:
        data = await fetch_wikipedia_summary(title)
        if data:
            result = EnrichmentResult(found=True, **data)
            break
    if result.found:
        _CACHE[node_id] = result
    return result


@router.get("/{node_id}", response_model=EnrichmentResult)
async def enrich(node_id: str, store: GraphStore = Depends(get_store)) -> EnrichmentResult:
    if not store.has(node_id):
        raise HTTPException(
            status_code=404,
            detail={"type": "not_found", "message": f"node {node_id} not found"},
        )
    return await _resolve(node_id, store.node(node_id))


class ImageRequest(BaseModel):
    ids: list[str]


class NodeImage(BaseModel):
    url: str
    width: int | None = None
    height: int | None = None


@router.post("/images")
async def images(
    request: ImageRequest, store: GraphStore = Depends(get_store)
) -> dict[str, NodeImage]:
    """Return {node_id: {url, width, height}} for ids that have an image.

    Reuses the same per-node cache as /enrich and limits how many Wikipedia
    calls run at once so a large batch stays polite. The dimensions let the
    client size each node to its image's aspect ratio.
    """
    semaphore = asyncio.Semaphore(_MAX_CONCURRENCY)

    async def resolve_one(node_id: str) -> tuple[str, NodeImage | None]:
        if not store.has(node_id):
            return node_id, None
        async with semaphore:
            result = await _resolve(node_id, store.node(node_id))
        if not (result.found and result.thumbnail):
            return node_id, None
        return node_id, NodeImage(
            url=result.thumbnail,
            width=result.thumbnail_width,
            height=result.thumbnail_height,
        )

    pairs = await asyncio.gather(*(resolve_one(node_id) for node_id in request.ids))
    return {node_id: image for node_id, image in pairs if image}
