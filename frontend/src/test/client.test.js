import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchNode, fetchSeed, naturalQuery, searchNodes } from "../api/client.js";

function mockFetch(status, body) {
  global.fetch = vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("api client", () => {
  it("fetchSeed returns the graph", async () => {
    mockFetch(200, { nodes: [{ id: "game:doom" }], edges: [] });
    const graph = await fetchSeed();
    expect(graph.nodes[0].id).toBe("game:doom");
    expect(global.fetch).toHaveBeenCalledWith("http://localhost:8000/api/graph/seed");
  });

  it("fetchNode encodes the id in the path", async () => {
    mockFetch(200, { nodes: [], edges: [] });
    await fetchNode("game:half-life");
    expect(global.fetch).toHaveBeenCalledWith(
      "http://localhost:8000/api/graph/node/game%3Ahalf-life",
    );
  });

  it("searchNodes passes the query param", async () => {
    mockFetch(200, { nodes: [], edges: [] });
    await searchNodes("doom");
    expect(global.fetch).toHaveBeenCalledWith(
      "http://localhost:8000/api/graph/search?q=doom",
    );
  });

  it("naturalQuery returns ok:true with the graph on 200", async () => {
    mockFetch(200, { nodes: [{ id: "game:doom" }], edges: [] });
    const result = await naturalQuery("connected to DOOM?");
    expect(result).toEqual({ ok: true, graph: { nodes: [{ id: "game:doom" }], edges: [] } });
  });

  it("naturalQuery returns ok:false with the message on 422", async () => {
    mockFetch(422, { error: { type: "unsupported_query", message: "try rephrasing" } });
    const result = await naturalQuery("tell me a joke");
    expect(result).toEqual({
      ok: false,
      errorType: "unsupported_query",
      message: "try rephrasing",
    });
  });
});
