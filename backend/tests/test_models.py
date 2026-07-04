from app.models import Graph, GraphEdge, GraphNode


def test_graph_serializes_to_shared_shape():
    graph = Graph(
        nodes=[GraphNode(id="game:doom", type="Game", label="DOOM", properties={"release_year": 1993})],
        edges=[GraphEdge(id="e1", type="USES_ENGINE", source="game:doom", target="engine:idtech1")],
    )

    dumped = graph.model_dump()

    assert dumped["nodes"][0] == {
        "id": "game:doom",
        "type": "Game",
        "label": "DOOM",
        "properties": {"release_year": 1993},
    }
    assert dumped["edges"][0] == {
        "id": "e1",
        "type": "USES_ENGINE",
        "source": "game:doom",
        "target": "engine:idtech1",
    }


def test_empty_graph_defaults():
    graph = Graph()
    assert graph.nodes == []
    assert graph.edges == []
