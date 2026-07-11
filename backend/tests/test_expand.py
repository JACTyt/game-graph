import pytest
from fastapi.testclient import TestClient

from app.main import create_app
from app.models import EnrichmentResult
from app.routers import enrich as enrich_module
from app.routers import expand as expand_module
from app.store import GraphStore, get_store

NODES = [
    {"id": "game:doom", "type": "Game", "label": "DOOM", "properties": {}},
    {"id": "studio:id-software", "type": "Studio", "label": "id Software", "properties": {}},
]
EDGES = []


def make_client():
    app = create_app()
    store = GraphStore.from_payloads(NODES, EDGES)
    app.dependency_overrides[get_store] = lambda: store
    return TestClient(app)


@pytest.fixture(autouse=True)
def clear_caches():
    expand_module._CACHE.clear()
    enrich_module._CACHE.clear()
    yield
    expand_module._CACHE.clear()
    enrich_module._CACHE.clear()


def _stub(monkeypatch, qid, related):
    async def fake_resolve_enrichment(node_id, node):
        return EnrichmentResult(found=True, title=node.label)

    async def fake_resolve_qid(title, label):
        return qid

    async def fake_fetch_related(qid_arg, entries):
        return related

    monkeypatch.setattr(expand_module, "resolve_enrichment", fake_resolve_enrichment)
    monkeypatch.setattr(expand_module, "resolve_qid", fake_resolve_qid)
    monkeypatch.setattr(expand_module, "fetch_related", fake_fetch_related)


def test_expand_maps_relations_and_dedupes_existing(monkeypatch):
    # tag "0" is the Game->Studio DEVELOPED_BY relation.
    _stub(
        monkeypatch,
        "Q7889",
        [
            {"tag": "0", "qid": "Q193559", "label": "id Software"},  # matches existing studio
            {"tag": "1", "qid": "Q210593", "label": "Bethesda Softworks"},  # new publisher
        ],
    )
    client = make_client()

    body = client.get("/api/expand/game:doom").json()

    ids = {n["id"] for n in body["nodes"]}
    # existing studio reused by its real id; new publisher gets a wd: id
    assert "studio:id-software" in ids
    assert "wd:Q210593" in ids

    edge_pairs = {(e["source"], e["target"], e["type"]) for e in body["edges"]}
    assert ("game:doom", "studio:id-software", "DEVELOPED_BY") in edge_pairs
    assert ("game:doom", "wd:Q210593", "PUBLISHED_BY") in edge_pairs


def test_expand_returns_empty_when_no_qid(monkeypatch):
    _stub(monkeypatch, None, [])
    client = make_client()

    body = client.get("/api/expand/game:doom").json()
    assert body == {"nodes": [], "edges": []}


def test_expand_empty_for_type_without_config(monkeypatch):
    # Genre has config, but a node type we don't expand returns empty without
    # ever calling Wikidata. Use a bare store with an unsupported type.
    app = create_app()
    store = GraphStore.from_payloads(
        [{"id": "x:1", "type": "Mystery", "label": "X", "properties": {}}], []
    )
    app.dependency_overrides[get_store] = lambda: store
    client = TestClient(app)

    assert client.get("/api/expand/x:1").json() == {"nodes": [], "edges": []}


def test_discovered_node_becomes_first_class(monkeypatch):
    # Expanding DOOM discovers a new publisher...
    _stub(
        monkeypatch,
        "Q7889",
        [{"tag": "1", "qid": "Q210593", "label": "Bethesda Softworks"}],
    )

    async def fake_title_for_qid(qid):
        return "Bethesda Softworks"

    async def fake_summary(title):
        return {"title": title, "extract": "A publisher.", "thumbnail": None, "url": None}

    monkeypatch.setattr(enrich_module, "wikipedia_title_for_qid", fake_title_for_qid)
    monkeypatch.setattr(enrich_module, "fetch_wikipedia_summary", fake_summary)
    client = make_client()

    client.get("/api/expand/game:doom")  # registers wd:Q210593 into the store

    # ...which is now browsable as a real node...
    node_resp = client.get("/api/graph/node/wd:Q210593")
    assert node_resp.status_code == 200
    neighbor_ids = {n["id"] for n in node_resp.json()["nodes"]}
    assert {"wd:Q210593", "game:doom"} <= neighbor_ids

    # ...and enrichable.
    enriched = client.get("/api/enrich/wd:Q210593").json()
    assert enriched["found"] is True
    assert enriched["extract"] == "A publisher."


def test_expand_404_for_unknown_node():
    client = make_client()
    assert client.get("/api/expand/game:nope").status_code == 404
