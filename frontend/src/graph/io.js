/** Serialize the graph to pretty JSON for download. */
export function serializeGraph(graph) {
  return JSON.stringify({ nodes: graph.nodes ?? [], edges: graph.edges ?? [] }, null, 2);
}

/** Parse and validate an imported graph file. Throws on bad input. */
export function parseGraph(text) {
  const data = JSON.parse(text);
  if (!data || !Array.isArray(data.nodes) || !Array.isArray(data.edges)) {
    throw new Error("Not a GameGraph file (expected { nodes: [], edges: [] }).");
  }
  return { nodes: data.nodes, edges: data.edges };
}
