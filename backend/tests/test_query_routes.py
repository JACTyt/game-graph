from fastapi.testclient import TestClient

from app.ai.intent import Operation, QueryIntent
from app.main import create_app
from app.routers.query import get_intent_extractor
from app.store import GraphStore, get_store

NODES = [
    {"id": "game:doom", "type": "Game", "label": "DOOM", "properties": {}},
    {"id": "game:quake", "type": "Game", "label": "Quake", "properties": {}},
]
EDGES = [
    {"type": "INSPIRED_BY", "source": "game:quake", "target": "game:doom"},
]


def make_client(intent):
    app = create_app()
    store = GraphStore.from_payloads(NODES, EDGES)
    app.dependency_overrides[get_store] = lambda: store
    app.dependency_overrides[get_intent_extractor] = lambda: (lambda q: intent)
    return TestClient(app)


def test_natural_query_returns_subgraph():
    intent = QueryIntent(operation=Operation.NEIGHBORS_OF, entities=["game:doom"])
    client = make_client(intent)

    resp = client.post("/api/query/natural", json={"question": "connected to DOOM?"})

    assert resp.status_code == 200
    ids = {n["id"] for n in resp.json()["nodes"]}
    assert "game:doom" in ids
    assert "game:quake" in ids


def test_unsupported_intent_returns_422_envelope():
    intent = QueryIntent(operation=Operation.UNSUPPORTED)
    client = make_client(intent)

    resp = client.post("/api/query/natural", json={"question": "tell me a joke"})

    assert resp.status_code == 422
    assert resp.json()["error"]["type"] == "unsupported_query"
