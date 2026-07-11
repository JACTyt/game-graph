"""Async client for Wikidata: resolve an entity, then fetch related entities.

Two steps:
  1. resolve_qid() maps a Wikipedia title (preferred) or label to a QID via the
     enwiki sitelink, falling back to entity search.
  2. fetch_related() runs a single SPARQL query with one UNION branch per
     relation and returns [{tag, qid, label}].

Never raises; any failure yields None / [] so the caller degrades gracefully.
"""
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
    return (
        "SELECT ?tag ?other ?otherLabel WHERE { "
        + " UNION ".join(branches)
        + ' SERVICE wikibase:label { bd:serviceParam wikibase:language "en,mul". } } LIMIT 60'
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

    out = []
    for binding in resp.json().get("results", {}).get("bindings", []):
        uri = binding.get("other", {}).get("value", "")
        qid_other = uri.rsplit("/", 1)[-1]
        label = binding.get("otherLabel", {}).get("value", "")
        tag = binding.get("tag", {}).get("value", "")
        # Skip entities with no English label (label service echoes the QID).
        if not qid_other.startswith("Q") or not label or label == qid_other:
            continue
        out.append({"tag": tag, "qid": qid_other, "label": label})
    return out
