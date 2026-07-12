from fastapi.testclient import TestClient

from app.main import create_app
from app.store import GraphStore, get_store

NODES = [
    {"id": "game:doom", "type": "Game", "label": "DOOM", "properties": {}},
    {"id": "engine:idtech1", "type": "Engine", "label": "id Tech 1", "properties": {}},
]
EDGES = [
    {"type": "USES_ENGINE", "source": "game:doom", "target": "engine:idtech1"},
]


def make_client():
    app = create_app()
    store = GraphStore.from_payloads(NODES, EDGES)
    app.dependency_overrides[get_store] = lambda: store
    return TestClient(app)


def test_seed_endpoint_returns_graph_shape():
    client = make_client()

    resp = client.get("/api/graph/seed")

    assert resp.status_code == 200
    body = resp.json()
    labels = {n["label"] for n in body["nodes"]}
    assert "DOOM" in labels
    assert body["edges"][0]["type"] == "USES_ENGINE"


def test_node_endpoint_returns_neighbors():
    client = make_client()

    resp = client.get("/api/graph/node/game:doom")

    assert resp.status_code == 200
    ids = {n["id"] for n in resp.json()["nodes"]}
    assert ids == {"game:doom", "engine:idtech1"}


def test_node_endpoint_404_for_unknown():
    client = make_client()

    resp = client.get("/api/graph/node/game:nope")

    assert resp.status_code == 404


def test_search_endpoint_matches_label():
    client = make_client()

    resp = client.get("/api/graph/search", params={"q": "doo"})

    assert resp.status_code == 200
    assert resp.json()["nodes"][0]["id"] == "game:doom"


def test_register_teaches_the_store_about_imported_nodes():
    client = make_client()

    # An imported discovered node the store has never seen.
    payload = {
        "nodes": [
            {
                "id": "wd:Q17452",
                "type": "Game",
                "label": "Grand Theft Auto V",
                "properties": {"source": "Wikidata", "wikidata": "Q17452", "year": 2013},
            }
        ],
        "edges": [
            {
                "id": "wd:Q17452->engine:idtech1:USES_ENGINE",
                "type": "USES_ENGINE",
                "source": "wd:Q17452",
                "target": "engine:idtech1",
            }
        ],
    }
    resp = client.post("/api/graph/register", json=payload)
    assert resp.status_code == 200
    assert resp.json()["registered"] == 1

    # Now the backend knows it — it's browsable as a real node.
    node_resp = client.get("/api/graph/node/wd:Q17452")
    assert node_resp.status_code == 200
