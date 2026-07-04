function dedupeById(items) {
  const byId = new Map();
  for (const item of items) {
    byId.set(item.id, item);
  }
  return [...byId.values()];
}

export function mergeGraph(existing, incoming) {
  return {
    nodes: dedupeById([...(existing.nodes ?? []), ...(incoming.nodes ?? [])]),
    edges: dedupeById([...(existing.edges ?? []), ...(incoming.edges ?? [])]),
  };
}
