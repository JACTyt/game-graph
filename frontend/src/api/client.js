const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

export async function fetchSeed() {
  const resp = await fetch(`${BASE_URL}/api/graph/seed`);
  return resp.json();
}

export async function fetchNode(id) {
  const resp = await fetch(`${BASE_URL}/api/graph/node/${encodeURIComponent(id)}`);
  return resp.json();
}

export async function searchNodes(q) {
  const resp = await fetch(`${BASE_URL}/api/graph/search?q=${encodeURIComponent(q)}`);
  return resp.json();
}

// Returns a ranked list of candidate entities: [{id, type, label, description, year}].
export async function searchWikidata(q) {
  try {
    const resp = await fetch(`${BASE_URL}/api/search/wikidata?q=${encodeURIComponent(q)}`);
    if (!resp.ok) return [];
    return resp.json();
  } catch {
    return [];
  }
}

export async function fetchEnrichment(id) {
  try {
    const resp = await fetch(`${BASE_URL}/api/enrich/${encodeURIComponent(id)}`);
    if (!resp.ok) return { found: false };
    return resp.json();
  } catch {
    return { found: false };
  }
}

export async function fetchNodeImages(ids) {
  if (!ids.length) return {};
  try {
    const resp = await fetch(`${BASE_URL}/api/enrich/images`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids }),
    });
    if (!resp.ok) return {};
    return resp.json();
  } catch {
    return {};
  }
}

export async function registerGraph(graph) {
  try {
    await fetch(`${BASE_URL}/api/graph/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nodes: graph.nodes ?? [], edges: graph.edges ?? [] }),
    });
  } catch {
    // best-effort: the view still works, discovered nodes just stay inert
  }
}

export async function expandNode(id, limit) {
  try {
    const query = limit != null ? `?limit=${encodeURIComponent(limit)}` : "";
    const resp = await fetch(`${BASE_URL}/api/expand/${encodeURIComponent(id)}${query}`);
    if (!resp.ok) return { nodes: [], edges: [] };
    return resp.json();
  } catch {
    return { nodes: [], edges: [] };
  }
}

export async function naturalQuery(question) {
  const resp = await fetch(`${BASE_URL}/api/query/natural`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question }),
  });
  const body = await resp.json();
  if (resp.ok) {
    return { ok: true, graph: body };
  }
  return {
    ok: false,
    errorType: body?.error?.type ?? "error",
    message: body?.error?.message ?? "Something went wrong.",
  };
}
