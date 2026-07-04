import anthropic

from app.ai.intent import QueryIntent
from app.config import get_settings

SCHEMA_PROMPT = """\
You translate questions about the video-game industry into a structured query \
intent over a knowledge graph.

Node types: Game, Studio, Publisher, Engine, Developer, Franchise, Genre.
Each node has an id like "game:doom" or "studio:valve" and a human label.
Edge types: DEVELOPED_BY, PUBLISHED_BY, USES_ENGINE, INSPIRED_BY, SEQUEL_TO, \
WORKED_ON, ACQUIRED_BY, SIMILAR_TO, HAS_GENRE.

Choose exactly one operation:
- neighbors_of: everything directly connected to one entity. Fill `entities` \
  with one id.
- trace_lineage: design/influence lineage following INSPIRED_BY from one entity. \
  Fill `entities` with one id.
- common_neighbors: things connected to BOTH of two entities (e.g. developers who \
  worked on two games). Fill `entities` with two ids.
- filter_by_genre_and_country: games of a genre made by studios from a country. \
  Fill `genre` and `country`.
- unsupported: the question does not fit any operation above.

Resolve names to ids when you can (e.g. "Half-Life" -> "game:half-life"). If you \
cannot map the question, return operation "unsupported".
"""


def _build_client() -> anthropic.Anthropic:
    return anthropic.Anthropic(api_key=get_settings().anthropic_api_key)


def extract_intent(question: str, client: anthropic.Anthropic | None = None) -> QueryIntent:
    client = client or _build_client()
    response = client.messages.parse(
        model="claude-opus-4-8",
        max_tokens=1024,
        system=SCHEMA_PROMPT,
        messages=[{"role": "user", "content": question}],
        output_format=QueryIntent,
    )
    return response.parsed_output
