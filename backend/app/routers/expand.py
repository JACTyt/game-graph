import re

from fastapi import APIRouter, Depends, HTTPException

from app.external.wikidata import fetch_related, resolve_qid
from app.models import Graph, GraphEdge, GraphNode
from app.routers.enrich import _resolve as resolve_enrichment
from app.store import GraphStore, get_store

router = APIRouter(prefix="/api/expand", tags=["expand"])

_CACHE: dict[str, Graph] = {}
_MAX_RESULTS = 24

# Wikidata class per node type, used to constrain discovered entities so a
# reverse lookup (e.g. games in a franchise) returns real games rather than
# mods, bundles, or editions that merely reference the entity.
_TYPE_CLASS = {"Game": "Q7889"}  # video game

# Per source-type relations to pull from Wikidata. Each entry:
#   (property_id, node_is_subject, edge_type, other_type, node_is_edge_source)
# node_is_subject: whether our node is the subject of the Wikidata triple.
# node_is_edge_source: whether our node is the source of the resulting edge
# (our edges always run Game -> X, so for reverse lookups the game is source).
EXPANSION_CONFIG: dict[str, list[tuple]] = {
    "Game": [
        ("P178", True, "DEVELOPED_BY", "Studio", True),
        ("P123", True, "PUBLISHED_BY", "Publisher", True),
        ("P408", True, "USES_ENGINE", "Engine", True),
        ("P136", True, "HAS_GENRE", "Genre", True),
        ("P179", True, "IN_FRANCHISE", "Franchise", True),
    ],
    "Studio": [
        ("P178", False, "DEVELOPED_BY", "Game", False),
        ("P127", True, "ACQUIRED_BY", "Publisher", True),
    ],
    "Publisher": [("P123", False, "PUBLISHED_BY", "Game", False)],
    "Engine": [("P408", False, "USES_ENGINE", "Game", False)],
    "Genre": [("P136", False, "HAS_GENRE", "Game", False)],
    "Franchise": [("P179", False, "IN_FRANCHISE", "Game", False)],
    "Developer": [("P800", True, "WORKED_ON", "Game", True)],
}


def _norm(label: str) -> str:
    return re.sub(r"[^a-z0-9]", "", label.lower())


def _existing_index(store: GraphStore) -> dict[tuple[str, str], str]:
    """(type, normalized_label) -> existing node id, to dedupe discoveries."""
    index = {}
    for node_id, attrs in store.graph.nodes(data=True):
        index[(attrs["type"], _norm(attrs["label"]))] = node_id
    return index


@router.get("/{node_id}", response_model=Graph)
async def expand(node_id: str, store: GraphStore = Depends(get_store)) -> Graph:
    if not store.has(node_id):
        raise HTTPException(
            status_code=404,
            detail={"type": "not_found", "message": f"node {node_id} not found"},
        )
    if node_id in _CACHE:
        return _CACHE[node_id]

    node = store.node(node_id)
    entries = EXPANSION_CONFIG.get(node.type)
    if not entries:
        return Graph()

    # A discovered node already knows its QID; a seed node is resolved via its
    # Wikipedia title (most reliable) then a label search.
    qid = (node.properties or {}).get("wikidata")
    if not qid:
        enrichment = await resolve_enrichment(node_id, node)
        title = enrichment.title if enrichment.found and enrichment.title else node.label
        qid = await resolve_qid(title, node.label)
    if not qid:
        return Graph()

    tagged = [
        (str(i), entry[0], entry[1], _TYPE_CLASS.get(entry[3]))
        for i, entry in enumerate(entries)
    ]
    related = await fetch_related(qid, tagged)

    index = _existing_index(store)
    fragment_nodes: dict[str, GraphNode] = {}
    edges: dict[str, GraphEdge] = {}

    for item in related[:_MAX_RESULTS]:
        try:
            entry = entries[int(item["tag"])]
        except (ValueError, IndexError):
            continue
        _prop, _subject, edge_type, other_type, node_is_source = entry

        existing_id = index.get((other_type, _norm(item["label"])))
        if existing_id:
            other_id = existing_id
            if other_id != node_id and other_id not in fragment_nodes:
                fragment_nodes[other_id] = store.node(other_id)
        else:
            other_id = f"wd:{item['qid']}"
            if other_id not in fragment_nodes:
                fragment_nodes[other_id] = GraphNode(
                    id=other_id,
                    type=other_type,
                    label=item["label"],
                    properties={"source": "Wikidata", "wikidata": item["qid"]},
                )

        source, target = (node_id, other_id) if node_is_source else (other_id, node_id)
        edge_id = f"{source}->{target}:{edge_type}"
        edges[edge_id] = GraphEdge(id=edge_id, type=edge_type, source=source, target=target)

    result = Graph(nodes=list(fragment_nodes.values()), edges=list(edges.values()))
    # Absorb the discoveries so they become first-class nodes: clicking one now
    # enriches, browses, and re-expands like any seed node.
    store.add_discovered(result.nodes, result.edges)
    _CACHE[node_id] = result
    return result
