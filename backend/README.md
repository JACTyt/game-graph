# GameGraph Backend

FastAPI service that serves an in-memory knowledge graph (loaded from `data/*.json`
into NetworkX at startup) and answers natural-language questions by extracting a
typed intent with Claude and traversing the graph.

## Setup

1. `cd backend`
2. `python -m venv .venv && source .venv/bin/activate` (Windows: `.venv\Scripts\activate`)
3. `pip install -e ".[dev]"`
4. (Optional) Copy `.env.example` to `.env` and add an `ANTHROPIC_API_KEY` — only
   required for natural-language queries. Graph browsing works without it.

There is **no database to install or seed** — the graph is loaded from the JSON
files under `../data/` when the app starts.

## Run the API

```bash
uvicorn app.main:app --reload
```

Docs at http://localhost:8000/docs

## Test

```bash
python -m pytest -v
```

## Data

The graph is authored as JSON under `../data/`:
- `data/nodes/*.json` — one file per node type (`{"type": "Game", "nodes": [...]}`)
- `data/edges/edges.json` — typed relationships (`{"edges": [{"type", "source", "target"}]}`)

Edit these files and restart the server to change the graph.

## Endpoints

| Method | Path | Purpose |
|--------|------|---------|
| `GET`  | `/api/graph/seed` | Small initial graph for first paint |
| `GET`  | `/api/graph/node/{id}` | A node plus its immediate neighbors |
| `GET`  | `/api/graph/search?q=` | Typeahead node search by name |
| `POST` | `/api/query/natural` | `{ "question": "..." }` → focused subgraph |
