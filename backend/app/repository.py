from app.models import Graph, GraphEdge, GraphNode
from app.store import GraphStore


def _edge_models(store: GraphStore, triples) -> list[GraphEdge]:
    return [
        GraphEdge(id=key, type=data["type"], source=u, target=v)
        for (u, v, key, data) in triples
    ]


def get_seed_graph(store: GraphStore, node_limit: int = 30) -> Graph:
    # Pick the most-connected nodes so the initial view is an edge-rich,
    # representative overview rather than an arbitrary alphabetical slice.
    order = {node_id: position for position, node_id in enumerate(store.graph.nodes)}
    ranked = sorted(
        store.graph.nodes,
        key=lambda n: (-store.graph.degree(n), order[n]),
    )
    ids = ranked[:node_limit]
    idset = set(ids)
    nodes = [store.node(i) for i in ids]
    edges = _edge_models(
        store,
        (
            (u, v, k, d)
            for u, v, k, d in store.graph.edges(keys=True, data=True)
            if u in idset and v in idset
        ),
    )
    return Graph(nodes=nodes, edges=edges)


def get_node_with_neighbors(store: GraphStore, node_id: str) -> Graph:
    if not store.has(node_id):
        return Graph()

    neighbor_ids = set(store.graph.successors(node_id)) | set(
        store.graph.predecessors(node_id)
    )
    ids = {node_id} | neighbor_ids
    nodes = [store.node(i) for i in ids]
    edges = _edge_models(
        store,
        (
            (u, v, k, d)
            for u, v, k, d in store.graph.edges(keys=True, data=True)
            if u == node_id or v == node_id
        ),
    )
    return Graph(nodes=nodes, edges=edges)


def search_nodes(store: GraphStore, q: str, limit: int = 10) -> list[GraphNode]:
    needle = q.lower()
    results: list[GraphNode] = []
    for node_id, attrs in store.graph.nodes(data=True):
        if needle in attrs["label"].lower():
            results.append(store.node(node_id))
            if len(results) >= limit:
                break
    return results
