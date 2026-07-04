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
