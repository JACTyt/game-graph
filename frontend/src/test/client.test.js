import { afterEach, describe, expect, it, vi } from "vitest";
import {
  fetchNode,
  fetchNodeImages,
  fetchSeed,
  naturalQuery,
  searchNodes,
  searchWikidata,
} from "../api/client.js";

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

  it("searchWikidata returns the ranked candidate list", async () => {
    mockFetch(200, [{ id: "wd:Q17452", type: "Game", label: "Grand Theft Auto V" }]);
    const result = await searchWikidata("gta 5");
    expect(result[0].id).toBe("wd:Q17452");
    expect(global.fetch).toHaveBeenCalledWith(
      "http://localhost:8000/api/search/wikidata?q=gta%205",
    );
  });

  it("fetchNodeImages posts ids and returns the map", async () => {
    mockFetch(200, { "game:doom": "https://img/doom.png" });
    const map = await fetchNodeImages(["game:doom", "studio:valve"]);
    expect(map).toEqual({ "game:doom": "https://img/doom.png" });
    expect(global.fetch).toHaveBeenCalledWith(
      "http://localhost:8000/api/enrich/images",
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("fetchNodeImages short-circuits on an empty list", async () => {
    global.fetch = vi.fn();
    const map = await fetchNodeImages([]);
    expect(map).toEqual({});
    expect(global.fetch).not.toHaveBeenCalled();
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
