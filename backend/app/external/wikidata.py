"""Async client for Wikidata: resolve an entity, then fetch related entities.

Two steps:
  1. resolve_qid() maps a Wikipedia title (preferred) or label to a QID via the
     enwiki sitelink, falling back to entity search.
  2. fetch_related() runs a single SPARQL query with one UNION branch per
     relation and returns [{tag, qid, label}].

Never raises; any failure yields None / [] so the caller degrades gracefully.
"""
import re

import httpx

API_URL = "https://www.wikidata.org/w/api.php"
SPARQL_URL = "https://query.wikidata.org/sparql"
TIMEOUT = 8.0
USER_AGENT = "GameGraph/0.1 (https://github.com/game-graph/game-graph) python-httpx"


def _headers(extra: dict | None = None) -> dict:
    headers = {"User-Agent": USER_AGENT}
    if extra:
        headers.update(extra)
    return headers


# Wikidata "instance of" (P31) → our node type, for typing free-text searches.
_TYPE_FROM_P31 = {
    "Q7889": "Game",         # video game
    "Q210167": "Studio",     # video game developer
    "Q1137109": "Publisher", # video game publisher
    "Q1936685": "Engine",    # video game engine
    "Q659563": "Genre",      # video game genre
    "Q7058673": "Franchise", # video game series
    "Q196600": "Franchise",  # media franchise
    "Q5": "Developer",       # human
    "Q4830453": "Studio",    # business
    "Q891723": "Studio",     # public company
    "Q783794": "Studio",     # company
    "Q6881511": "Studio",    # enterprise
}


async def search_entities(query: str, limit: int = 7) -> list[dict]:
    try:
        async with httpx.AsyncClient(timeout=TIMEOUT, headers=_headers()) as client:
            resp = await client.get(
                API_URL,
                params={
                    "action": "wbsearchentities",
                    "search": query,
                    "language": "en",
                    "uselang": "en",
                    "type": "item",
                    "limit": str(limit),
                    "format": "json",
                },
            )
    except httpx.HTTPError:
        return []
    if resp.status_code != 200:
        return []
    return [
        {"qid": hit["id"], "label": hit.get("label", hit["id"])}
        for hit in resp.json().get("search", [])
    ]


async def _get_entities(qids: list[str]) -> dict:
    if not qids:
        return {}
    try:
        async with httpx.AsyncClient(timeout=TIMEOUT, headers=_headers()) as client:
            resp = await client.get(
                API_URL,
                params={
                    "action": "wbgetentities",
                    "ids": "|".join(qids),
                    "props": "claims|labels|descriptions",
                    "languages": "en|mul",
                    "format": "json",
                },
            )
    except httpx.HTTPError:
        return {}
    if resp.status_code != 200:
        return {}
    return resp.json().get("entities", {})


def _claim_qids(entity: dict, prop: str) -> list[str]:
    out = []
    for claim in entity.get("claims", {}).get(prop, []):
        value = claim.get("mainsnak", {}).get("datavalue", {}).get("value")
        if isinstance(value, dict) and value.get("id"):
            out.append(value["id"])
    return out


def _entity_year(entity: dict) -> int | None:
    for prop in ("P577", "P571"):
        for claim in entity.get("claims", {}).get(prop, []):
            time = (
                claim.get("mainsnak", {}).get("datavalue", {}).get("value", {}).get("time")
            )
            match = re.match(r"[+-]?(\d{4})", time or "")
            if match:
                return int(match.group(1))
    return None


def _entity_label(entity: dict, fallback: str) -> str:
    labels = entity.get("labels", {})
    for lang in ("en", "mul"):
        if lang in labels:
            return labels[lang]["value"]
    return fallback


def _entity_description(entity: dict) -> str | None:
    descriptions = entity.get("descriptions", {})
    for lang in ("en", "mul"):
        if lang in descriptions:
            return descriptions[lang]["value"]
    return None


def _entity_type(entity: dict) -> str | None:
    for p31 in _claim_qids(entity, "P31"):
        our_type = _TYPE_FROM_P31.get(p31)
        if our_type:
            return our_type
    return None


async def cirrus_search_qids(query: str, limit: int = 10) -> list[str]:
    """Wikidata full-text (CirrusSearch) — relevance-ranked, tolerant of variants."""
    try:
        async with httpx.AsyncClient(timeout=TIMEOUT, headers=_headers()) as client:
            resp = await client.get(
                API_URL,
                params={
                    "action": "query",
                    "list": "search",
                    "srsearch": query,
                    "srlimit": str(limit),
                    "srnamespace": "0",
                    "format": "json",
                },
            )
    except httpx.HTTPError:
        return []
    if resp.status_code != 200:
        return []
    hits = resp.json().get("query", {}).get("search", [])
    return [h["title"] for h in hits if h.get("title", "").startswith("Q")]


async def resolve_search_candidates(query: str, limit: int = 6) -> list[dict]:
    """Ranked list of typed gaming entities for a free-text query. Combines
    relevance full-text search with label/alias search for good recall."""
    prefix = [c["qid"] for c in await search_entities(query)]  # precise label/alias
    cirrus = await cirrus_search_qids(query)  # fuzzy recall / relevance

    ordered = []
    for qid in [*prefix, *cirrus]:
        if qid not in ordered:
            ordered.append(qid)
    if not ordered:
        return []

    entities = await _get_entities(ordered)
    out = []
    for qid in ordered:
        entity = entities.get(qid)
        if not entity:
            continue
        our_type = _entity_type(entity)
        if not our_type:
            continue
        out.append({
            "qid": qid,
            "type": our_type,
            "label": _entity_label(entity, qid),
            "description": _entity_description(entity),
            "year": _entity_year(entity),
        })
        if len(out) >= limit:
            break
    return out


async def resolve_qid(title: str, label: str) -> str | None:
    try:
        async with httpx.AsyncClient(timeout=TIMEOUT, headers=_headers()) as client:
            # Exact enwiki page title → entity (most reliable).
            resp = await client.get(
                API_URL,
                params={
                    "action": "wbgetentities",
                    "sites": "enwiki",
                    "titles": title,
                    "props": "info",
                    "format": "json",
                    "normalize": "1",
                },
            )
            if resp.status_code == 200:
                for qid in resp.json().get("entities", {}):
                    if qid.startswith("Q"):
                        return qid

            # Fallback: fuzzy entity search on the label.
            resp = await client.get(
                API_URL,
                params={
                    "action": "wbsearchentities",
                    "search": label,
                    "language": "en",
                    "format": "json",
                    "type": "item",
                    "limit": "1",
                },
            )
            if resp.status_code == 200:
                hits = resp.json().get("search", [])
                if hits:
                    return hits[0]["id"]
    except httpx.HTTPError:
        return None
    return None


async def wikipedia_title_for_qid(qid: str) -> str | None:
    """The exact English Wikipedia page title for a Wikidata entity, if any."""
    try:
        async with httpx.AsyncClient(timeout=TIMEOUT, headers=_headers()) as client:
            resp = await client.get(
                API_URL,
                params={
                    "action": "wbgetentities",
                    "ids": qid,
                    "props": "sitelinks",
                    "sitefilter": "enwiki",
                    "format": "json",
                },
            )
    except httpx.HTTPError:
        return None
    if resp.status_code != 200:
        return None
    entity = resp.json().get("entities", {}).get(qid, {})
    return entity.get("sitelinks", {}).get("enwiki", {}).get("title")


def _build_query(qid: str, entries: list[tuple]) -> str:
    """entries: (tag, property_id, node_is_subject[, class_qid]).

    An optional 4th element constrains ?other to be an instance of that
    Wikidata class, so reverse lookups return real entities of the expected
    type (e.g. actual video games, not mods, bundles, or editions).
    """
    branches = []
    for entry in entries:
        tag, prop, node_is_subject = entry[0], entry[1], entry[2]
        class_qid = entry[3] if len(entry) > 3 else None
        triple = (
            f"wd:{qid} wdt:{prop} ?other."
            if node_is_subject
            else f"?other wdt:{prop} wd:{qid}."
        )
        constraint = f" ?other wdt:P31 wd:{class_qid}." if class_qid else ""
        branches.append(f'{{ {triple}{constraint} BIND("{tag}" AS ?tag) }}')
    # "en,mul" fallback: many Wikidata labels now live under the multilingual
    # "mul" code. Without it the label service returns the QID for those
    # entities and they get dropped downstream (e.g. the main GTA games).
    # P577 = publication date (games), P571 = inception (orgs); ?year drives the
    # timeline replay. A higher LIMIT absorbs the extra rows a multi-date entity
    # produces (deduped in fetch_related).
    return (
        "SELECT ?tag ?other ?otherLabel ?year WHERE { "
        + " UNION ".join(branches)
        + " OPTIONAL { ?other wdt:P577 ?pubDate. }"
        + " OPTIONAL { ?other wdt:P571 ?incDate. }"
        + " BIND(YEAR(COALESCE(?pubDate, ?incDate)) AS ?year)"
        + ' SERVICE wikibase:label { bd:serviceParam wikibase:language "en,mul". } } LIMIT 200'
    )


async def fetch_related(qid: str, entries: list[tuple[str, str, bool]]) -> list[dict]:
    query = _build_query(qid, entries)
    try:
        async with httpx.AsyncClient(
            timeout=TIMEOUT,
            headers=_headers({"Accept": "application/sparql-results+json"}),
        ) as client:
            resp = await client.get(SPARQL_URL, params={"query": query, "format": "json"})
    except httpx.HTTPError:
        return []
    if resp.status_code != 200:
        return []
    return _parse_related(resp.json().get("results", {}).get("bindings", []))


def _parse_related(bindings: list[dict]) -> list[dict]:
    """Dedupe SPARQL rows by (tag, qid); a multi-date entity yields one row per
    date, so keep the earliest year."""
    seen: dict[tuple[str, str], dict] = {}
    for binding in bindings:
        uri = binding.get("other", {}).get("value", "")
        qid_other = uri.rsplit("/", 1)[-1]
        label = binding.get("otherLabel", {}).get("value", "")
        tag = binding.get("tag", {}).get("value", "")
        # Skip entities with no English label (label service echoes the QID).
        if not qid_other.startswith("Q") or not label or label == qid_other:
            continue

        raw_year = binding.get("year", {}).get("value", "")
        year = int(raw_year) if raw_year.lstrip("-").isdigit() else None

        key = (tag, qid_other)
        if key not in seen:
            seen[key] = {"tag": tag, "qid": qid_other, "label": label, "year": year}
        elif year is not None:
            current = seen[key]["year"]
            if current is None or year < current:
                seen[key]["year"] = year
    return list(seen.values())
