import { describe, expect, it } from "vitest";
import { mergeGraph } from "../graph/merge.js";

describe("mergeGraph", () => {
  it("unions nodes and edges", () => {
    const existing = {
      nodes: [{ id: "game:doom", type: "Game", label: "DOOM", properties: {} }],
      edges: [],
    };
    const incoming = {
      nodes: [{ id: "studio:id", type: "Studio", label: "id Software", properties: {} }],
      edges: [{ id: "e1", type: "DEVELOPED_BY", source: "game:doom", target: "studio:id" }],
    };

    const merged = mergeGraph(existing, incoming);

    expect(merged.nodes.map((n) => n.id).sort()).toEqual(["game:doom", "studio:id"]);
    expect(merged.edges).toHaveLength(1);
  });

  it("dedupes nodes and edges by id", () => {
    const g = {
      nodes: [{ id: "game:doom", type: "Game", label: "DOOM", properties: {} }],
      edges: [{ id: "e1", type: "USES_ENGINE", source: "game:doom", target: "engine:x" }],
    };

    const merged = mergeGraph(g, g);

    expect(merged.nodes).toHaveLength(1);
    expect(merged.edges).toHaveLength(1);
  });

  it("treats missing nodes/edges arrays as empty", () => {
    const merged = mergeGraph({ nodes: [], edges: [] }, { nodes: [{ id: "a" }] });
    expect(merged.nodes).toHaveLength(1);
    expect(merged.edges).toEqual([]);
  });
});
