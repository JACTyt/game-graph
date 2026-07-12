from fastapi import APIRouter, Depends, HTTPException

from app.models import Graph
from app.repository import (
    get_node_with_neighbors,
    get_seed_graph,
    search_nodes,
)
from app.store import GraphStore, get_store

router = APIRouter(prefix="/api/graph", tags=["graph"])


@router.get("/seed", response_model=Graph)
def seed_graph(store: GraphStore = Depends(get_store)) -> Graph:
    return get_seed_graph(store)


@router.get("/node/{node_id}", response_model=Graph)
def node(node_id: str, store: GraphStore = Depends(get_store)) -> Graph:
    graph = get_node_with_neighbors(store, node_id)
    if not graph.nodes:
        raise HTTPException(status_code=404, detail={"type": "not_found",
                            "message": f"node {node_id} not found"})
    return graph


@router.get("/search", response_model=Graph)
def search(q: str, store: GraphStore = Depends(get_store)) -> Graph:
    return Graph(nodes=search_nodes(store, q))


@router.post("/register")
def register(graph: Graph, store: GraphStore = Depends(get_store)) -> dict:
    """Teach the store about nodes/edges (e.g. from an imported file) so
    discovered (wd:) nodes become enrichable and re-expandable again."""
    store.add_discovered(graph.nodes, graph.edges)
    return {"registered": len(graph.nodes)}
