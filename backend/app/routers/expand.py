import re

from fastapi import APIRouter, Depends, HTTPException

from app.external.wikidata import fetch_related, resolve_qid
from app.models import Graph, GraphEdge, GraphNode
from app.routers.enrich import _resolve as resolve_enrichment
from app.store import GraphStore, get_store

router = APIRouter(prefix="/api/expand", tags=["expand"])

# Cached per (node_id, cap) since the cap changes how many games are returned.
_CACHE: dict[tuple[str, int | None], Graph] = {}
_MAX_RESULTS = 24  # default cap on games per expansion (client-overridable)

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
    # Organizations often both develop and publish (Rockstar Games develops via
    # sub-studios but publishes GTA), so pull both games-developed and
    # games-published for Studio and Publisher alike.
    "Studio": [
        ("P178", False, "DEVELOPED_BY", "Game", False),
        ("P123", False, "PUBLISHED_BY", "Game", False),
        ("P127", True, "ACQUIRED_BY", "Publisher", True),
    ],
    "Publisher": [
        ("P123", False, "PUBLISHED_BY", "Game", False),
        ("P178", False, "DEVELOPED_BY", "Game", False),
    ],
    "Engine": [("P408", False, "USES_ENGINE", "Game", False)],
    "Genre": [("P136", False, "HAS_GENRE", "Game", False)],
    "Franchise": [("P179", False, "IN_FRANCHISE", "Game", False)],
    "Developer": [("P800", True, "WORKED_ON", "Game", True)],
}


def _norm(label: str) -> str:
    return re.sub(r"[^a-z0-9]", "", label.lower())


# A company can act as both developer and publisher (e.g. Rockstar Games), so
# these types share one identity for dedup — a discovered Publisher reuses an
# existing Studio of the same name rather than spawning a duplicate.
_ORG_TYPES = {"Studio", "Publisher"}


def _existing_index(store: GraphStore):
    """Returns (typed_index, org_index):
    typed_index[(type, norm)] -> id ; org_index[norm] -> id (Studio/Publisher)."""
    typed = {}
    org = {}
    for node_id, attrs in store.graph.nodes(data=True):
        node_type = attrs["type"]
        norm = _norm(attrs["label"])
        typed[(node_type, norm)] = node_id
        if node_type in _ORG_TYPES:
            org.setdefault(norm, node_id)
    return typed, org


def _match_existing(typed, org, other_type, label):
    norm = _norm(label)
    exact = typed.get((other_type, norm))
    if exact:
        return exact
    if other_type in _ORG_TYPES:
        return org.get(norm)  # same company under the other org role
    return None


@router.get("/{node_id}", response_model=Graph)
async def expand(
    node_id: str, limit: int = _MAX_RESULTS, store: GraphStore = Depends(get_store)
) -> Graph:
    if not store.has(node_id):
        raise HTTPException(
            status_code=404,
            detail={"type": "not_found", "message": f"node {node_id} not found"},
        )
    cap = limit if limit and limit > 0 else None  # limit<=0 means "no cap"
    cache_key = (node_id, cap)
    if cache_key in _CACHE:
        return _CACHE[cache_key]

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

    typed_index, org_index = _existing_index(store)
    fragment_nodes: dict[str, GraphNode] = {}
    edges: dict[str, GraphEdge] = {}

    def _entry_for(item):
        try:
            return entries[int(item["tag"])]
        except (ValueError, IndexError):
            return None

    # Keep every non-game relation (e.g. acquired-by), and cap games to the
    # most recent so recognizable titles survive an org's large catalogue.
    games = [r for r in related if (e := _entry_for(r)) and e[3] == "Game"]
    others = [r for r in related if (e := _entry_for(r)) and e[3] != "Game"]
    games.sort(key=lambda r: (r.get("year") is not None, r.get("year") or 0), reverse=True)
    selected = others + (games if cap is None else games[:cap])

    for item in selected:
        entry = _entry_for(item)
        if entry is None:
            continue
        _prop, _subject, edge_type, other_type, node_is_source = entry

        existing_id = _match_existing(typed_index, org_index, other_type, item["label"])
        if existing_id:
            other_id = existing_id
            if other_id != node_id and other_id not in fragment_nodes:
                fragment_nodes[other_id] = store.node(other_id)
        else:
            other_id = f"wd:{item['qid']}"
            if other_id not in fragment_nodes:
                properties = {"source": "Wikidata", "wikidata": item["qid"]}
                if item.get("year"):
                    properties["year"] = item["year"]
                fragment_nodes[other_id] = GraphNode(
                    id=other_id,
                    type=other_type,
                    label=item["label"],
                    properties=properties,
                )

        source, target = (node_id, other_id) if node_is_source else (other_id, node_id)
        edge_id = f"{source}->{target}:{edge_type}"
        edges[edge_id] = GraphEdge(id=edge_id, type=edge_type, source=source, target=target)

    result = Graph(nodes=list(fragment_nodes.values()), edges=list(edges.values()))
    # Absorb the discoveries so they become first-class nodes: clicking one now
    # enriches, browses, and re-expands like any seed node.
    store.add_discovered(result.nodes, result.edges)
    _CACHE[cache_key] = result
    return result
