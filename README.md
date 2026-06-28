# GameGraph — Interactive Knowledge Graph of the Gaming Industry

> Navigate the gaming industry as a living, interconnected universe — not a database.

---

## What Is GameGraph?

GameGraph is a relationship-first exploration platform for the gaming industry. Instead of searching for facts on isolated pages, users navigate a dynamic knowledge graph where every studio, engine, developer, franchise, and acquisition is a node — and every connection tells a story.

Forget static wikis. GameGraph lets you ask: *"Where did the team behind Half-Life go next? What engines power the biggest RPGs? How did one studio's collapse reshape an entire genre?"* Then it shows you.

---

## Core Features

### 🕸️ Graph Navigation
Explore the industry as a zoomable, draggable force-directed graph. Click any node to expand its relationships. Filter by relationship type — studios, technologies, franchises, developer careers, industry events.

### 📅 Timeline Mode
Replay the evolution of the gaming industry across decades. Watch studios form, games release, and acquisitions reshape the landscape in a playable timeline simulation.

### 🏢 Studio Deep Dives
Every studio is its own subgraph — its franchises, its alumni, its technology stack, its acquisitions. Trace how talent flows in and out over time.

### 👤 Developer Career Paths
Follow individual developers across studios and projects. Discover the human networks behind iconic games and see how talent migration shapes the industry.

### 🤖 AI-Powered Natural Language Queries
Ask questions directly in plain English:

- *"Games similar to Skyrim but made by Japanese studios"*
- *"Studios that shipped both RPGs and FPS games"*
- *"Developers who worked on both GTA and Red Dead Redemption"*

The AI layer translates natural language into graph traversal queries and returns a focused subgraph visualization.

### 📊 Smart Insights Engine
Surface non-obvious patterns automatically — most influential engines by genre, studios with the highest cross-genre diversity, the most reused engines in AAA development, and more.

---

## Data Model

GameGraph is built on a multi-relational knowledge graph. Everything is a node; everything is a relationship.

**Node types:** `Game` · `Studio` · `Publisher` · `Engine` · `Developer` · `Franchise` · `Technology` · `Event`

**Edge types:** `developed_by` · `published_by` · `uses_engine` · `inspired_by` · `sequel_to` · `worked_on` · `acquired_by` · `similar_to`

---

## Example Graph

```
Cyberpunk 2077
 ├── Studio       → CD Projekt Red
 │     ├── Witcher Series
 │     └── REDengine development
 ├── Engine       → REDengine 4
 ├── Publisher    → CD Projekt
 ├── Based on     → Cyberpunk 2020 (tabletop RPG)
 ├── Genre        → Action RPG
 ├── Similar to   → Deus Ex · GTA V · Starfield
 └── Key Devs     → [clickable nodes]
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React, Cytoscape.js, D3.js |
| Backend | FastAPI |
| Database | Neo4j |
| AI Layer | LLM query parser → graph traversal |

**Why Neo4j?** Graph databases make multi-hop relationship queries fast and natural. Queries like "show me all developers who worked at a studio that later got acquired by Microsoft" are a single traversal — not a chain of painful SQL joins.

---

## Visualization Modes

- **Force-directed graph** — nodes sized by influence, edges weighted by relationship strength
- **Cluster view** — auto-grouped by genre, geography, or technology
- **Heatmap overlay** — visualize popularity or connectivity density
- **Influence path** — trace design lineage across games: `DOOM → Quake → Half-Life → Counter-Strike → Valorant`

---

## Why This Project

GameGraph demonstrates:

- **Advanced data modeling** — multi-relational graph schema design
- **Graph theory in practice** — traversal, clustering, shortest paths, subgraph extraction
- **AI + structured data fusion** — LLM as a natural language interface to a typed knowledge graph
- **Complex UI engineering** — force-directed rendering, zoom, filter, and cluster interactions
- **Systems thinking** — modeling an entire industry ecosystem as a coherent data structure

---

## Status

> 🚧 In active development.
