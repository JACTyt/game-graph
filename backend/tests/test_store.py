from pathlib import Path

from app.models import GraphNode
from app.store import DATA_DIR, GraphStore, load_payloads

SAMPLE_NODES = [
    {"id": "game:doom", "type": "Game", "label": "DOOM", "properties": {"release_year": 1993}},
    {"id": "studio:id", "type": "Studio", "label": "id Software", "properties": {"country": "USA"}},
]
SAMPLE_EDGES = [
    {"type": "DEVELOPED_BY", "source": "game:doom", "target": "studio:id"},
]


def test_from_payloads_builds_nodes_and_typed_edges():
    store = GraphStore.from_payloads(SAMPLE_NODES, SAMPLE_EDGES)

    assert store.node("game:doom") == GraphNode(
        id="game:doom", type="Game", label="DOOM", properties={"release_year": 1993}
    )
    # edge carries its type and a stable id
    edges = list(store.graph.edges(keys=True, data=True))
    assert edges[0][2] == "game:doom->studio:id:DEVELOPED_BY"
    assert edges[0][3]["type"] == "DEVELOPED_BY"


def test_load_payloads_flattens_node_files():
    nodes, edges = load_payloads(DATA_DIR)
    ids = {n["id"] for n in nodes}
    assert "game:doom" in ids
    assert all({"id", "type", "label", "properties"} <= set(n) for n in nodes)


def test_from_data_dir_loads_real_seed_data():
    store = GraphStore.from_data_dir(DATA_DIR)
    assert store.graph.number_of_nodes() > 0
    assert store.graph.number_of_edges() > 0
    assert isinstance(DATA_DIR, Path)
