import json
from functools import lru_cache
from pathlib import Path

import networkx as nx

from app.models import GraphNode

# store.py lives at backend/app/store.py; the data dir is at <repo-root>/data.
DATA_DIR = Path(__file__).resolve().parents[2] / "data"

ALLOWED_EDGE_TYPES = {
    "DEVELOPED_BY", "PUBLISHED_BY", "USES_ENGINE", "INSPIRED_BY",
    "SEQUEL_TO", "WORKED_ON", "ACQUIRED_BY", "SIMILAR_TO", "HAS_GENRE",
    "IN_FRANCHISE",
}


def edge_id(source: str, target: str, edge_type: str) -> str:
    return f"{source}->{target}:{edge_type}"


def load_payloads(data_dir: Path) -> tuple[list[dict], list[dict]]:
    """Read node/edge JSON files into flat dicts."""
    nodes: list[dict] = []
    for node_file in sorted((data_dir / "nodes").glob("*.json")):
        payload = json.loads(node_file.read_text(encoding="utf-8"))
        node_type = payload["type"]
        for node in payload["nodes"]:
            nodes.append({
                "id": node["id"],
                "type": node_type,
                "label": node["label"],
                "properties": node.get("properties", {}),
            })

    edge_payload = json.loads((data_dir / "edges" / "edges.json").read_text(encoding="utf-8"))
    edges = edge_payload["edges"]
    return nodes, edges


class GraphStore:
    """In-memory knowledge graph backed by a NetworkX MultiDiGraph."""

    def __init__(self, graph: nx.MultiDiGraph):
        self.graph = graph

    @classmethod
    def from_payloads(cls, nodes: list[dict], edges: list[dict]) -> "GraphStore":
        g = nx.MultiDiGraph()
        for node in nodes:
            g.add_node(
                node["id"],
                type=node["type"],
                label=node["label"],
                properties=node.get("properties", {}),
            )
        for edge in edges:
            if edge["type"] not in ALLOWED_EDGE_TYPES:
                raise ValueError(f"unknown edge type: {edge['type']}")
            g.add_edge(
                edge["source"],
                edge["target"],
                key=edge_id(edge["source"], edge["target"], edge["type"]),
                type=edge["type"],
            )
        return cls(g)

    @classmethod
    def from_data_dir(cls, data_dir: Path) -> "GraphStore":
        nodes, edges = load_payloads(data_dir)
        return cls.from_payloads(nodes, edges)

    def has(self, node_id: str) -> bool:
        return node_id in self.graph

    def add_discovered(self, nodes, edges) -> None:
        """Absorb nodes/edges discovered at runtime (e.g. from Wikidata) so they
        become first-class: enrichable, browsable, and re-expandable."""
        for node in nodes:
            if node.id not in self.graph:
                self.graph.add_node(
                    node.id,
                    type=node.type,
                    label=node.label,
                    properties=node.properties,
                )
        for edge in edges:
            if edge.source in self.graph and edge.target in self.graph:
                if not self.graph.has_edge(edge.source, edge.target, key=edge.id):
                    self.graph.add_edge(
                        edge.source, edge.target, key=edge.id, type=edge.type
                    )

    def node(self, node_id: str) -> GraphNode:
        attrs = self.graph.nodes[node_id]
        return GraphNode(
            id=node_id,
            type=attrs["type"],
            label=attrs["label"],
            properties=attrs["properties"],
        )

    def country_of(self, node_id: str) -> str:
        return self.graph.nodes[node_id]["properties"].get("country", "")

    def label_of(self, node_id: str) -> str:
        return self.graph.nodes[node_id]["label"]


@lru_cache
def get_store() -> GraphStore:
    return GraphStore.from_data_dir(DATA_DIR)
