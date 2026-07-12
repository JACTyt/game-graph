from app.external.wikidata import _build_query, _parse_related


def _binding(tag, qid, label, year=None):
    b = {
        "tag": {"value": tag},
        "other": {"value": f"http://www.wikidata.org/entity/{qid}"},
        "otherLabel": {"value": label},
    }
    if year is not None:
        b["year"] = {"value": str(year)}
    return b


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


def test_build_query_requests_release_year():
    query = _build_query("Q1", [("0", "P179", False)])
    assert "wdt:P577" in query  # publication date
    assert "?year" in query


def test_parse_related_extracts_year():
    rows = _parse_related([_binding("0", "Q7889", "GTA V", 2013)])
    assert rows == [{"tag": "0", "qid": "Q7889", "label": "GTA V", "year": 2013}]


def test_parse_related_keeps_earliest_year_across_duplicate_rows():
    rows = _parse_related(
        [
            _binding("0", "Q7889", "GTA V", 2014),  # PC port
            _binding("0", "Q7889", "GTA V", 2013),  # original
        ]
    )
    assert len(rows) == 1
    assert rows[0]["year"] == 2013


def test_parse_related_skips_unlabeled_entities():
    # Label service echoed the QID -> no usable label, drop it.
    rows = _parse_related([_binding("0", "Q999", "Q999")])
    assert rows == []
