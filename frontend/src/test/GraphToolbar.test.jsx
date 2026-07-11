import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { GraphToolbar } from "../components/GraphToolbar.jsx";

const node = { id: "studio:sierra", type: "Studio", label: "Sierra" };

function setup(props = {}) {
  const onRemove = vi.fn();
  const onLoadNeighbors = vi.fn();
  const onExpand = vi.fn();
  render(
    <GraphToolbar
      node={node}
      subCount={3}
      onRemove={onRemove}
      onLoadNeighbors={onLoadNeighbors}
      onExpand={onExpand}
      {...props}
    />,
  );
  return { onRemove, onLoadNeighbors, onExpand };
}

describe("GraphToolbar", () => {
  it("shows the node name and remove tools with the sub-node count", () => {
    setup();
    expect(screen.getByText("Sierra")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Sub-nodes \(3\)/ })).toBeInTheDocument();
  });

  it("calls onRemove with the chosen mode", () => {
    const { onRemove } = setup();
    fireEvent.click(screen.getByRole("button", { name: "This node" }));
    fireEvent.click(screen.getByRole("button", { name: /Sub-nodes/ }));
    fireEvent.click(screen.getByRole("button", { name: "Node + sub-nodes" }));
    expect(onRemove.mock.calls.map((c) => c[0])).toEqual(["node", "sub", "both"]);
  });

  it("disables the sub-nodes button when there are none", () => {
    setup({ subCount: 0 });
    expect(screen.getByRole("button", { name: /Sub-nodes/ })).toBeDisabled();
  });

  it("wires the grow actions", () => {
    const { onLoadNeighbors, onExpand } = setup();
    fireEvent.click(screen.getByRole("button", { name: "Neighbors" }));
    fireEvent.click(screen.getByRole("button", { name: "Wikidata" }));
    expect(onLoadNeighbors).toHaveBeenCalled();
    expect(onExpand).toHaveBeenCalled();
  });
});
