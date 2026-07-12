from fastapi.testclient import TestClient

from app.main import create_app
from app.routers import search as search_module
from app.store import GraphStore, get_store


def make_client():
    app = create_app()
    store = GraphStore.from_payloads([], [])
    app.dependency_overrides[get_store] = lambda: store
    return TestClient(app)


def test_wikidata_search_returns_ranked_typed_candidates(monkeypatch):
    async def fake_candidates(query, limit=6):
        return [
            {"qid": "Q17452", "type": "Game", "label": "Grand Theft Auto V",
             "description": "2013 video game", "year": 2013},
            {"qid": "Q192188", "type": "Franchise", "label": "Grand Theft Auto",
             "description": "video game series", "year": None},
        ]

    monkeypatch.setattr(search_module, "resolve_search_candidates", fake_candidates)
    client = make_client()

    body = client.get("/api/search/wikidata", params={"q": "gta"}).json()

    assert len(body) == 2
    assert body[0] == {
        "id": "wd:Q17452",
        "type": "Game",
        "label": "Grand Theft Auto V",
        "description": "2013 video game",
        "year": 2013,
    }
    assert body[1]["type"] == "Franchise"


def test_wikidata_search_empty_when_no_match(monkeypatch):
    async def fake_candidates(query, limit=6):
        return []

    monkeypatch.setattr(search_module, "resolve_search_candidates", fake_candidates)
    client = make_client()

    assert client.get("/api/search/wikidata", params={"q": "zzz"}).json() == []
