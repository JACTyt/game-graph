import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const cyInstance = {
  on: vi.fn(),
  json: vi.fn(),
  layout: vi.fn(() => ({ run: vi.fn() })),
  destroy: vi.fn(),
};
const cytoscapeMock = vi.fn(() => cyInstance);

vi.mock("cytoscape", () => ({ default: cytoscapeMock }));

const { GraphCanvas } = await import("../components/GraphCanvas.jsx");

describe("GraphCanvas", () => {
  it("renders a container and initializes cytoscape", () => {
    render(<GraphCanvas elements={[]} onNodeClick={() => {}} />);

    expect(screen.getByTestId("graph-canvas")).toBeInTheDocument();
    expect(cytoscapeMock).toHaveBeenCalled();
  });

  it("registers a node tap handler", () => {
    render(<GraphCanvas elements={[]} onNodeClick={() => {}} />);
    expect(cyInstance.on).toHaveBeenCalledWith("tap", "node", expect.any(Function));
  });
});
