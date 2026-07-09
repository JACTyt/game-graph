function dedupeById(items) {
  const byId = new Map();
  for (const item of items) {
    byId.set(item.id, item);
  }
  return [...byId.values()];
}

export function mergeGraph(existing, incoming) {
  const existingNodes = existing.nodes ?? [];
  const existingEdges = existing.edges ?? [];
  const nodes = dedupeById([...existingNodes, ...(incoming.nodes ?? [])]);
  const edges = dedupeById([...existingEdges, ...(incoming.edges ?? [])]);

  // Nothing new was added — return the existing reference so React skips the
  // re-render (and the graph does not re-layout when re-selecting a known node).
  if (nodes.length === existingNodes.length && edges.length === existingEdges.length) {
    return existing;
  }
  return { nodes, edges };
}
