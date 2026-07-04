import json
from pathlib import Path

DATA = Path(__file__).resolve().parents[2] / "data"


def test_every_edge_endpoint_exists_as_a_node():
    node_ids = set()
    for node_file in (DATA / "nodes").glob("*.json"):
        payload = json.loads(node_file.read_text(encoding="utf-8"))
        for node in payload["nodes"]:
            node_ids.add(node["id"])

    edge_payload = json.loads((DATA / "edges" / "edges.json").read_text(encoding="utf-8"))
    for edge in edge_payload["edges"]:
        assert edge["source"] in node_ids, f"missing source {edge['source']}"
        assert edge["target"] in node_ids, f"missing target {edge['target']}"
