import pytest

from app.ai.intent import Operation, QueryIntent
from app.query_runner import UnsupportedIntentError, run_intent
from app.store import GraphStore

# A small graph covering every operation:
# DOOM -> Quake -> Half-Life lineage; two devs sharing a game; an RPG by a JP studio.
NODES = [
    {"id": "game:doom", "type": "Game", "label": "DOOM", "properties": {}},
    {"id": "game:quake", "type": "Game", "label": "Quake", "properties": {}},
    {"id": "game:half-life", "type": "Game", "label": "Half-Life", "properties": {}},
    {"id": "studio:id", "type": "Studio", "label": "id Software", "properties": {"country": "USA"}},
    {"id": "dev:carmack", "type": "Developer", "label": "John Carmack", "properties": {}},
    {"id": "dev:romero", "type": "Developer", "label": "John Romero", "properties": {}},
    {"id": "game:dragonquest", "type": "Game", "label": "Dragon Quest", "properties": {}},
    {"id": "studio:squareenix", "type": "Studio", "label": "Square Enix", "properties": {"country": "Japan"}},
    {"id": "genre:rpg", "type": "Genre", "label": "RPG", "properties": {}},
]
EDGES = [
    {"type": "INSPIRED_BY", "source": "game:quake", "target": "game:doom"},
    {"type": "INSPIRED_BY", "source": "game:half-life", "target": "game:quake"},
    {"type": "WORKED_ON", "source": "dev:carmack", "target": "game:doom"},
    {"type": "WORKED_ON", "source": "dev:romero", "target": "game:doom"},
    {"type": "DEVELOPED_BY", "source": "game:dragonquest", "target": "studio:squareenix"},
    {"type": "HAS_GENRE", "source": "game:dragonquest", "target": "genre:rpg"},
]


def make_store():
    return GraphStore.from_payloads(NODES, EDGES)


def test_neighbors_of_returns_adjacent_nodes():
    intent = QueryIntent(operation=Operation.NEIGHBORS_OF, entities=["game:doom"])
    graph = run_intent(make_store(), intent)

    ids = {n.id for n in graph.nodes}
    assert "game:doom" in ids
    assert "game:quake" in ids  # quake INSPIRED_BY doom
    assert "dev:carmack" in ids


def test_trace_lineage_follows_inspired_by_chain():
    # half-life -> quake -> doom
    intent = QueryIntent(operation=Operation.TRACE_LINEAGE, entities=["game:half-life"])
    graph = run_intent(make_store(), intent)

    ids = {n.id for n in graph.nodes}
    assert ids == {"game:half-life", "game:quake", "game:doom"}
    assert all(e.type == "INSPIRED_BY" for e in graph.edges)


def test_common_neighbors_finds_shared_node():
    intent = QueryIntent(operation=Operation.COMMON_NEIGHBORS, entities=["dev:carmack", "dev:romero"])
    graph = run_intent(make_store(), intent)

    ids = {n.id for n in graph.nodes}
    assert "game:doom" in ids  # both devs worked on DOOM


def test_filter_by_genre_and_country():
    intent = QueryIntent(operation=Operation.FILTER_BY_GENRE_AND_COUNTRY, genre="RPG", country="Japan")
    graph = run_intent(make_store(), intent)

    ids = {n.id for n in graph.nodes}
    assert "game:dragonquest" in ids
    assert "studio:squareenix" in ids
    assert "genre:rpg" in ids


def test_unsupported_operation_raises():
    with pytest.raises(UnsupportedIntentError):
        run_intent(make_store(), QueryIntent(operation=Operation.UNSUPPORTED))


def test_common_neighbors_requires_two_entities():
    with pytest.raises(UnsupportedIntentError):
        run_intent(make_store(), QueryIntent(operation=Operation.COMMON_NEIGHBORS, entities=["dev:carmack"]))


def test_filter_requires_genre_and_country():
    with pytest.raises(UnsupportedIntentError):
        run_intent(make_store(), QueryIntent(operation=Operation.FILTER_BY_GENRE_AND_COUNTRY, genre="RPG"))
