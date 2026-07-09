import json
from pathlib import Path

from app.store import ALLOWED_EDGE_TYPES

DATA = Path(__file__).resolve().parents[2] / "data"


def _load_nodes():
    nodes = []
    for node_file in (DATA / "nodes").glob("*.json"):
        payload = json.loads(node_file.read_text(encoding="utf-8"))
        for node in payload["nodes"]:
            nodes.append(node)
    return nodes


def _load_edges():
    return json.loads((DATA / "edges" / "edges.json").read_text(encoding="utf-8"))["edges"]


def test_every_edge_endpoint_exists_as_a_node():
    node_ids = {node["id"] for node in _load_nodes()}
    for edge in _load_edges():
        assert edge["source"] in node_ids, f"missing source {edge['source']}"
        assert edge["target"] in node_ids, f"missing target {edge['target']}"


def test_node_ids_are_unique():
    ids = [node["id"] for node in _load_nodes()]
    duplicates = {i for i in ids if ids.count(i) > 1}
    assert not duplicates, f"duplicate node ids: {duplicates}"


def test_every_node_has_a_nonempty_description():
    for node in _load_nodes():
        description = node.get("properties", {}).get("description", "")
        assert description.strip(), f"node {node['id']} is missing a description"


def test_every_edge_type_is_allowed():
    for edge in _load_edges():
        assert edge["type"] in ALLOWED_EDGE_TYPES, f"unknown edge type {edge['type']}"


def test_dataset_is_a_substantial_demo_set():
    nodes = _load_nodes()
    assert len(nodes) >= 100, f"expected a large demo set, got {len(nodes)} nodes"
