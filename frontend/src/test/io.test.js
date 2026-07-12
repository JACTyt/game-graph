import { describe, expect, it } from "vitest";
import { parseGraph, serializeGraph } from "../graph/io.js";

describe("serializeGraph / parseGraph", () => {
  it("round-trips a graph", () => {
    const graph = {
      nodes: [{ id: "a", type: "Game", label: "A", properties: {} }],
      edges: [{ id: "e", type: "X", source: "a", target: "a" }],
    };
    expect(parseGraph(serializeGraph(graph))).toEqual(graph);
  });

  it("throws on malformed JSON", () => {
    expect(() => parseGraph("{not json")).toThrow();
  });

  it("throws when nodes/edges are missing", () => {
    expect(() => parseGraph(JSON.stringify({ foo: 1 }))).toThrow(/GameGraph file/);
  });
});
