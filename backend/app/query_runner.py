from app.ai.intent import Operation, QueryIntent
from app.models import Graph, GraphEdge
from app.repository import get_node_with_neighbors
from app.store import GraphStore


class UnsupportedIntentError(Exception):
    pass


def _edge(u: str, v: str, key: str, data: dict) -> GraphEdge:
    return GraphEdge(id=key, type=data["type"], source=u, target=v)


def _trace_lineage(store: GraphStore, start: str) -> Graph:
    if not store.has(start):
        return Graph()

    visited = {start}
    edges: list[GraphEdge] = []
    frontier = [start]
    while frontier:
        current = frontier.pop()
        for u, v, key, data in store.graph.out_edges(current, keys=True, data=True):
            if data["type"] != "INSPIRED_BY":
                continue
            edges.append(_edge(u, v, key, data))
            if v not in visited:
                visited.add(v)
                frontier.append(v)
    return Graph(nodes=[store.node(i) for i in visited], edges=edges)


def _common_neighbors(store: GraphStore, a: str, b: str) -> Graph:
    if not store.has(a) or not store.has(b):
        return Graph()

    def adjacent(node: str) -> set[str]:
        return set(store.graph.successors(node)) | set(store.graph.predecessors(node))

    shared = adjacent(a) & adjacent(b)
    ids = {a, b} | shared
    edges = [
        _edge(u, v, key, data)
        for u, v, key, data in store.graph.edges(keys=True, data=True)
        if (u in {a, b} and v in shared) or (v in {a, b} and u in shared)
    ]
    return Graph(nodes=[store.node(i) for i in ids], edges=edges)


def _filter_by_genre_and_country(store: GraphStore, genre: str, country: str) -> Graph:
    genre_needle = genre.lower()
    country_needle = country.lower()
    nodes: dict[str, object] = {}
    edges: list[GraphEdge] = []

    for game, attrs in store.graph.nodes(data=True):
        if attrs["type"] != "Game":
            continue

        genre_hits = [
            (v, key, data)
            for _, v, key, data in store.graph.out_edges(game, keys=True, data=True)
            if data["type"] == "HAS_GENRE" and genre_needle in store.label_of(v).lower()
        ]
        studio_hits = [
            (v, key, data)
            for _, v, key, data in store.graph.out_edges(game, keys=True, data=True)
            if data["type"] == "DEVELOPED_BY"
            and store.country_of(v).lower() == country_needle
        ]

        if genre_hits and studio_hits:
            nodes[game] = store.node(game)
            for v, key, data in genre_hits + studio_hits:
                nodes[v] = store.node(v)
                edges.append(_edge(game, v, key, data))

    return Graph(nodes=list(nodes.values()), edges=edges)


def run_intent(store: GraphStore, intent: QueryIntent) -> Graph:
    if intent.operation is Operation.NEIGHBORS_OF:
        if not intent.entities:
            raise UnsupportedIntentError("neighbors_of requires an entity")
        return get_node_with_neighbors(store, intent.entities[0])

    if intent.operation is Operation.TRACE_LINEAGE:
        if not intent.entities:
            raise UnsupportedIntentError("trace_lineage requires an entity")
        return _trace_lineage(store, intent.entities[0])

    if intent.operation is Operation.COMMON_NEIGHBORS:
        if len(intent.entities) < 2:
            raise UnsupportedIntentError("common_neighbors requires two entities")
        return _common_neighbors(store, intent.entities[0], intent.entities[1])

    if intent.operation is Operation.FILTER_BY_GENRE_AND_COUNTRY:
        if not intent.genre or not intent.country:
            raise UnsupportedIntentError("filter requires genre and country")
        return _filter_by_genre_and_country(store, intent.genre, intent.country)

    raise UnsupportedIntentError(f"unsupported operation: {intent.operation}")
