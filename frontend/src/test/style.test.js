import { describe, expect, it } from "vitest";
import { edgeLabel, nodeColor, toElements } from "../graph/style.js";

describe("nodeColor", () => {
  it("returns a distinct color per known type", () => {
    expect(nodeColor("Game")).toMatch(/^#[0-9a-fA-F]{6}$/);
    expect(nodeColor("Studio")).not.toBe(nodeColor("Game"));
  });

  it("falls back to gray for unknown types", () => {
    expect(nodeColor("Mystery")).toBe("#999999");
  });
});

describe("toElements", () => {
  const graph = {
    nodes: [
      { id: "game:doom", type: "Game", label: "DOOM", properties: {} },
      { id: "studio:id", type: "Studio", label: "id Software", properties: {} },
      { id: "engine:x", type: "Engine", label: "id Tech", properties: {} },
    ],
    edges: [
      { id: "e1", type: "DEVELOPED_BY", source: "game:doom", target: "studio:id" },
      { id: "e2", type: "USES_ENGINE", source: "game:doom", target: "engine:x" },
    ],
  };

  it("emits a node element with color and numeric size", () => {
    const els = toElements(graph);
    const doom = els.find((e) => e.data.id === "game:doom");
    expect(doom.data.label).toBe("DOOM");
    expect(doom.data.color).toBe(nodeColor("Game"));
    expect(typeof doom.data.size).toBe("number");
  });

  it("sizes higher-degree nodes larger", () => {
    const els = toElements(graph);
    const doom = els.find((e) => e.data.id === "game:doom"); // degree 2
    const engine = els.find((e) => e.data.id === "engine:x"); // degree 1
    expect(doom.data.size).toBeGreaterThan(engine.data.size);
  });

  it("emits edge elements with a readable label", () => {
    const els = toElements(graph);
    const edge = els.find((e) => e.data.id === "e1");
    expect(edge.data.source).toBe("game:doom");
    expect(edge.data.target).toBe("studio:id");
    expect(edge.data.label).toBe("developed by");
  });
});

describe("edgeLabel", () => {
  it("lowercases and de-underscores the type", () => {
    expect(edgeLabel("HAS_GENRE")).toBe("has genre");
    expect(edgeLabel("IN_FRANCHISE")).toBe("in franchise");
  });
});
