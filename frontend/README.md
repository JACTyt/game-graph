# GameGraph Frontend

React + Vite SPA: force-directed graph navigation, type filters, node search, and
natural-language queries over the GameGraph backend.

## Setup

```bash
cd frontend
npm install
```

Optionally set the API URL (defaults to `http://localhost:8000`):

```bash
echo "VITE_API_URL=http://localhost:8000" > .env.local
```

## Run (dev)

```bash
npm run dev
```

Open http://localhost:5173. The backend must be running and seeded
(see `../backend/README.md`).

## Test

```bash
npm test
```

## Build

```bash
npm run build
```
