/** Ids of nodes directly connected to nodeId. */
export function neighborIds(graph, nodeId) {
  const set = new Set();
  for (const edge of graph.edges) {
    if (edge.source === nodeId) set.add(edge.target);
    else if (edge.target === nodeId) set.add(edge.source);
  }
  return set;
}

/**
 * "Sub-nodes" of nodeId: neighbors that connect ONLY to nodeId (they have no
 * other edges), i.e. nodes that came in with it and link to nothing else.
 */
export function subNodeIds(graph, nodeId) {
  const result = [];
  for (const neighbor of neighborIds(graph, nodeId)) {
    const connectsElsewhere = graph.edges.some(
      (edge) =>
        (edge.source === neighbor && edge.target !== nodeId) ||
        (edge.target === neighbor && edge.source !== nodeId),
    );
    if (!connectsElsewhere) result.push(neighbor);
  }
  return result;
}

/** Return a new graph with the given node ids (and their edges) removed. */
export function removeNodes(graph, ids) {
  const remove = new Set(ids);
  return {
    nodes: graph.nodes.filter((n) => !remove.has(n.id)),
    edges: graph.edges.filter(
      (e) => !remove.has(e.source) && !remove.has(e.target),
    ),
  };
}
