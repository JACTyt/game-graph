import { describe, expect, it } from "vitest";
import { neighborIds, removeNodes, subNodeIds } from "../graph/prune.js";

// sierra -> gameA (only sierra), sierra -> gameB (also -> genre)
const graph = {
  nodes: [
    { id: "sierra" },
    { id: "gameA" },
    { id: "gameB" },
    { id: "genre" },
  ],
  edges: [
    { id: "e1", source: "gameA", target: "sierra" },
    { id: "e2", source: "gameB", target: "sierra" },
    { id: "e3", source: "gameB", target: "genre" },
  ],
};

describe("neighborIds", () => {
  it("collects both directions", () => {
    expect(neighborIds(graph, "sierra")).toEqual(new Set(["gameA", "gameB"]));
  });
});

describe("subNodeIds", () => {
  it("returns only neighbors connected exclusively to the node", () => {
    // gameA only connects to sierra; gameB also connects to genre -> excluded
    expect(subNodeIds(graph, "sierra")).toEqual(["gameA"]);
  });
});

describe("removeNodes", () => {
  it("drops the nodes and any edge touching them", () => {
    const result = removeNodes(graph, ["sierra", "gameA"]);
    expect(result.nodes.map((n) => n.id).sort()).toEqual(["gameB", "genre"]);
    expect(result.edges.map((e) => e.id)).toEqual(["e3"]); // e1, e2 removed
  });

  it("returns a new object without mutating the input", () => {
    const before = graph.nodes.length;
    removeNodes(graph, ["sierra"]);
    expect(graph.nodes.length).toBe(before);
  });
});
