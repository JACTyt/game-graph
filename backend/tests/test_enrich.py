import pytest
from fastapi.testclient import TestClient

from app.main import create_app
from app.routers import enrich as enrich_module
from app.store import GraphStore, get_store

NODES = [
    {"id": "game:doom", "type": "Game", "label": "DOOM", "properties": {}},
    {
        "id": "game:control",
        "type": "Game",
        "label": "Control",
        "properties": {"wikipedia": "Control (video game)"},
    },
    {
        "id": "wd:Q1194689",
        "type": "Publisher",
        "label": "Bandai Namco",
        "properties": {"source": "Wikidata", "wikidata": "Q1194689"},
    },
]
EDGES = []


def make_client():
    app = create_app()
    store = GraphStore.from_payloads(NODES, EDGES)
    app.dependency_overrides[get_store] = lambda: store
    return TestClient(app)


@pytest.fixture(autouse=True)
def clear_cache():
    enrich_module._CACHE.clear()
    yield
    enrich_module._CACHE.clear()


def test_enrich_returns_summary_and_prefers_video_game_title(monkeypatch):
    calls = []

    async def fake_fetch(title):
        calls.append(title)
        return {
            "title": title,
            "extract": "A 1993 first-person shooter.",
            "thumbnail": "https://img/doom.png",
            "url": "https://en.wikipedia.org/wiki/Doom",
        }

    monkeypatch.setattr(enrich_module, "fetch_wikipedia_summary", fake_fetch)
    client = make_client()

    body = client.get("/api/enrich/game:doom").json()

    assert body["found"] is True
    assert body["extract"] == "A 1993 first-person shooter."
    assert body["thumbnail"] == "https://img/doom.png"
    assert calls[0] == "DOOM (video game)"  # type-aware disambiguation first


def test_enrich_uses_wikipedia_override_property(monkeypatch):
    calls = []

    async def fake_fetch(title):
        calls.append(title)
        return {"title": title, "extract": "x", "thumbnail": None, "url": None}

    monkeypatch.setattr(enrich_module, "fetch_wikipedia_summary", fake_fetch)
    client = make_client()

    client.get("/api/enrich/game:control")

    assert calls == ["Control (video game)"]


def test_enrich_caches_successful_lookups(monkeypatch):
    calls = []

    async def fake_fetch(title):
        calls.append(title)
        return {"title": title, "extract": "cached", "thumbnail": None, "url": None}

    monkeypatch.setattr(enrich_module, "fetch_wikipedia_summary", fake_fetch)
    client = make_client()

    client.get("/api/enrich/game:doom")
    client.get("/api/enrich/game:doom")

    assert len(calls) == 1  # second request served from cache


def test_enrich_is_graceful_when_no_result(monkeypatch):
    async def fake_fetch(title):
        return None

    monkeypatch.setattr(enrich_module, "fetch_wikipedia_summary", fake_fetch)
    client = make_client()

    body = client.get("/api/enrich/game:doom").json()

    assert body["found"] is False
    assert body["extract"] is None


def test_enrich_prefers_wikidata_qid_when_present(monkeypatch):
    seen = []

    async def fake_title_for_qid(qid):
        seen.append(qid)
        return "Bandai Namco Entertainment"

    async def fake_fetch(title):
        return {"title": title, "extract": "A publisher.", "thumbnail": None, "url": None}

    monkeypatch.setattr(enrich_module, "wikipedia_title_for_qid", fake_title_for_qid)
    monkeypatch.setattr(enrich_module, "fetch_wikipedia_summary", fake_fetch)
    client = make_client()

    body = client.get("/api/enrich/wd:Q1194689").json()

    assert seen == ["Q1194689"]  # resolved via the stored QID sitelink
    assert body["found"] is True
    assert body["title"] == "Bandai Namco Entertainment"


def test_enrich_404_for_unknown_node():
    client = make_client()
    assert client.get("/api/enrich/game:nope").status_code == 404


def test_images_returns_thumbnails_only_for_found_nodes(monkeypatch):
    async def fake_fetch(title):
        if title.startswith("DOOM"):
            return {
                "title": title,
                "extract": "x",
                "thumbnail": "https://img/doom.png",
                "thumbnail_width": 220,
                "thumbnail_height": 320,
                "url": None,
            }
        return None  # Control resolves to nothing here

    monkeypatch.setattr(enrich_module, "fetch_wikipedia_summary", fake_fetch)
    client = make_client()

    body = client.post(
        "/api/enrich/images",
        json={"ids": ["game:doom", "game:control", "game:nope"]},
    ).json()

    assert body == {
        "game:doom": {"url": "https://img/doom.png", "width": 220, "height": 320}
    }
