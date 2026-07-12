import { scaleSqrt } from "d3-scale";

const COLORS = {
  Game: "#e6550d",
  Studio: "#3182bd",
  Publisher: "#756bb1",
  Engine: "#31a354",
  Developer: "#e6194b",
  Franchise: "#d4b106",
  Genre: "#636363",
};

export function nodeColor(type) {
  return COLORS[type] ?? "#999999";
}

/** Human-readable edge label: "HAS_GENRE" -> "has genre". */
export function edgeLabel(type) {
  return (type ?? "").toLowerCase().replace(/_/g, " ");
}

export function toElements(graph) {
  const nodes = graph.nodes ?? [];
  const edges = graph.edges ?? [];

  const degree = new Map(nodes.map((n) => [n.id, 0]));
  for (const edge of edges) {
    if (degree.has(edge.source)) degree.set(edge.source, degree.get(edge.source) + 1);
    if (degree.has(edge.target)) degree.set(edge.target, degree.get(edge.target) + 1);
  }

  const maxDegree = Math.max(1, ...degree.values());
  const size = scaleSqrt().domain([0, maxDegree]).range([44, 96]);

  const nodeEls = nodes.map((n) => ({
    data: {
      id: n.id,
      label: n.label,
      type: n.type,
      color: nodeColor(n.type),
      size: size(degree.get(n.id) ?? 0),
    },
  }));

  const edgeEls = edges.map((e) => ({
    data: {
      id: e.id,
      source: e.source,
      target: e.target,
      type: e.type,
      label: edgeLabel(e.type),
    },
  }));

  return [...nodeEls, ...edgeEls];
}
