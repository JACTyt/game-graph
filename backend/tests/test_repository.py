from app.models import GraphNode
from app.repository import (
    get_node_with_neighbors,
    get_seed_graph,
    search_nodes,
)
from app.store import GraphStore

NODES = [
    {"id": "game:doom", "type": "Game", "label": "DOOM", "properties": {}},
    {"id": "studio:id", "type": "Studio", "label": "id Software", "properties": {}},
    {"id": "engine:x", "type": "Engine", "label": "id Tech", "properties": {}},
]
EDGES = [
    {"type": "DEVELOPED_BY", "source": "game:doom", "target": "studio:id"},
    {"type": "USES_ENGINE", "source": "game:doom", "target": "engine:x"},
]


def make_store():
    return GraphStore.from_payloads(NODES, EDGES)


def test_seed_graph_returns_nodes_and_edges():
    graph = get_seed_graph(make_store())

    assert {n.id for n in graph.nodes} == {"game:doom", "studio:id", "engine:x"}
    assert {e.type for e in graph.edges} == {"DEVELOPED_BY", "USES_ENGINE"}


def test_node_with_neighbors_returns_node_and_adjacent():
    graph = get_node_with_neighbors(make_store(), "game:doom")

    ids = {n.id for n in graph.nodes}
    assert ids == {"game:doom", "studio:id", "engine:x"}
    assert len(graph.edges) == 2


def test_node_with_neighbors_unknown_id_is_empty():
    graph = get_node_with_neighbors(make_store(), "game:nope")
    assert graph.nodes == []
    assert graph.edges == []


def test_search_nodes_matches_label_case_insensitively():
    results = search_nodes(make_store(), "doo")
    assert results == [GraphNode(id="game:doom", type="Game", label="DOOM", properties={})]
