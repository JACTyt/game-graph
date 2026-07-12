import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

// Mock the api client so no network happens.
vi.mock("../api/client.js", () => ({
  fetchSeed: vi.fn().mockResolvedValue({
    nodes: [{ id: "game:doom", type: "Game", label: "DOOM", properties: {} }],
    edges: [],
  }),
  fetchNode: vi.fn().mockResolvedValue({ nodes: [], edges: [] }),
  searchWikidata: vi.fn().mockResolvedValue([]),
  naturalQuery: vi.fn().mockResolvedValue({ ok: true, graph: { nodes: [], edges: [] } }),
  fetchEnrichment: vi.fn().mockResolvedValue({ found: false }),
  fetchNodeImages: vi.fn().mockResolvedValue({}),
  expandNode: vi.fn().mockResolvedValue({ nodes: [], edges: [] }),
  registerGraph: vi.fn().mockResolvedValue(undefined),
}));

// Mock cytoscape (jsdom has no canvas).
vi.mock("cytoscape", () => ({
  default: vi.fn(() => ({
    on: vi.fn(),
    json: vi.fn(),
    layout: vi.fn(() => ({ run: vi.fn() })),
    destroy: vi.fn(),
  })),
}));

const { default: App } = await import("../App.jsx");
const { fetchSeed } = await import("../api/client.js");

describe("App", () => {
  it("loads the seed graph on mount and renders the canvas + controls", async () => {
    render(<App />);

    await waitFor(() => expect(fetchSeed).toHaveBeenCalled());
    expect(screen.getByTestId("graph-canvas")).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/ask/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/search/i)).toBeInTheDocument();
  });
});
