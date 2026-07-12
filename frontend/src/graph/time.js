/** A node's own year: release (games) / founded (studios) / first version
 *  (engines) / a generic `year` (Wikidata-discovered). null if undated. */
export function nodeYear(node) {
  const p = node.properties ?? {};
  const y = p.release_year ?? p.founded ?? p.first_year ?? p.year;
  return typeof y === "number" ? y : null;
}

/**
 * Effective year per node id: its own year, or — for undated nodes like genres
 * and franchises — the earliest year among its dated direct neighbors (so a
 * franchise "appears" with its first game). null if it has no year at all.
 */
export function deriveEffectiveYears(graph) {
  const own = new Map(graph.nodes.map((n) => [n.id, nodeYear(n)]));

  const adjacency = new Map(graph.nodes.map((n) => [n.id, []]));
  for (const edge of graph.edges) {
    adjacency.get(edge.source)?.push(edge.target);
    adjacency.get(edge.target)?.push(edge.source);
  }

  const effective = new Map();
  for (const node of graph.nodes) {
    let year = own.get(node.id);
    if (year == null) {
      let earliest = null;
      for (const neighbor of adjacency.get(node.id) ?? []) {
        const ny = own.get(neighbor);
        if (ny != null && (earliest == null || ny < earliest)) earliest = ny;
      }
      year = earliest;
    }
    effective.set(node.id, year);
  }
  return effective;
}

/** [minYear, maxYear] over the effective years, or [null, null] if none. */
export function yearExtent(effectiveYears) {
  let min = null;
  let max = null;
  for (const y of effectiveYears.values()) {
    if (y == null) continue;
    if (min == null || y < min) min = y;
    if (max == null || y > max) max = y;
  }
  return [min, max];
}
