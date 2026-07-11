from app.external.wikidata import _build_query


def test_build_query_uses_mul_label_fallback():
    # Many Wikidata labels now live under the multilingual "mul" code; without
    # the fallback the label service returns the QID and those entities get
    # dropped (e.g. the main GTA games).
    query = _build_query("Q132730", [("0", "P179", False)])
    assert 'wikibase:language "en,mul"' in query


def test_build_query_emits_forward_and_reverse_branches():
    query = _build_query("Q1", [("0", "P178", True), ("1", "P123", False)])
    assert "wd:Q1 wdt:P178 ?other" in query
    assert "?other wdt:P123 wd:Q1" in query


def test_build_query_applies_optional_type_constraint():
    # A 4th tuple element constrains ?other to a Wikidata class so reverse
    # lookups return real games, not mods / bundles / editions.
    query = _build_query("Q1", [("0", "P179", False, "Q7889")])
    assert "?other wdt:P31 wd:Q7889" in query
