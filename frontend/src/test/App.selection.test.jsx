import { act, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

let tapHandler;

vi.mock("../api/client.js", () => ({
  fetchSeed: vi.fn().mockResolvedValue({
    nodes: [
      {
        id: "game:doom",
        type: "Game",
        label: "DOOM",
        properties: { description: "The 1993 shooter that defined the FPS.", release_year: 1993 },
      },
      { id: "studio:id-software", type: "Studio", label: "id Software", properties: {} },
    ],
    edges: [{ id: "e1", type: "DEVELOPED_BY", source: "game:doom", target: "studio:id-software" }],
  }),
  fetchNode: vi.fn().mockResolvedValue({ nodes: [], edges: [] }),
  searchNodes: vi.fn().mockResolvedValue({ nodes: [], edges: [] }),
  naturalQuery: vi.fn().mockResolvedValue({ ok: true, graph: { nodes: [], edges: [] } }),
}));

vi.mock("cytoscape", () => ({
  default: vi.fn(() => ({
    on: vi.fn((evt, _sel, cb) => {
      if (evt === "tap") tapHandler = cb;
    }),
    json: vi.fn(),
    layout: vi.fn(() => ({ run: vi.fn() })),
    destroy: vi.fn(),
  })),
}));

const { default: App } = await import("../App.jsx");
const { fetchSeed } = await import("../api/client.js");

describe("App node selection", () => {
  it("shows the detail panel with the node description when a node is tapped", async () => {
    render(<App />);
    await waitFor(() => expect(fetchSeed).toHaveBeenCalled());

    expect(screen.queryByTestId("detail-panel")).not.toBeInTheDocument();

    await act(async () => {
      tapHandler({ target: { id: () => "game:doom" } });
    });

    await waitFor(() => expect(screen.getByTestId("detail-panel")).toBeInTheDocument());
    expect(screen.getByText("The 1993 shooter that defined the FPS.")).toBeInTheDocument();
    expect(screen.getByText(/1 relationship in view/)).toBeInTheDocument();
  });
});
