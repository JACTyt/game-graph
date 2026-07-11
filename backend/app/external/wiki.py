"""Thin async client for the Wikipedia REST summary API.

Returns a normalized dict or None. Never raises: any network error, non-200,
disambiguation page, or empty extract is treated as "no result" so callers can
fall back to the hand-authored description.
"""
from urllib.parse import quote

import httpx

SUMMARY_URL = "https://en.wikipedia.org/api/rest_v1/page/summary/"
TIMEOUT = 4.0
# Wikimedia's User-Agent policy requires a descriptive agent with a contact URL,
# otherwise the REST API returns 403. Update the URL to your own project/contact.
USER_AGENT = "GameGraph/0.1 (https://github.com/game-graph/game-graph) python-httpx"


async def fetch_wikipedia_summary(title: str) -> dict | None:
    url = SUMMARY_URL + quote(title, safe="")
    try:
        async with httpx.AsyncClient(
            timeout=TIMEOUT, headers={"User-Agent": USER_AGENT}
        ) as client:
            resp = await client.get(url, follow_redirects=True)
    except httpx.HTTPError:
        return None

    if resp.status_code != 200:
        return None

    data = resp.json()
    if data.get("type") == "disambiguation":
        return None
    extract = data.get("extract")
    if not extract:
        return None

    thumb = data.get("thumbnail") or {}
    page_url = ((data.get("content_urls") or {}).get("desktop") or {}).get("page")
    return {
        "title": data.get("title") or title,
        "extract": extract,
        "thumbnail": thumb.get("source"),
        "thumbnail_width": thumb.get("width"),
        "thumbnail_height": thumb.get("height"),
        "url": page_url,
    }
