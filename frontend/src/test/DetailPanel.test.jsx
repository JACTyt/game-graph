import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DetailPanel } from "../components/DetailPanel.jsx";

const node = {
  id: "game:half-life",
  type: "Game",
  label: "Half-Life",
  properties: { description: "Valve's landmark 1998 FPS.", release_year: 1998 },
};

describe("DetailPanel", () => {
  it("renders nothing when no node is selected", () => {
    const { container } = render(<DetailPanel node={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows the label, type, description and extra properties", () => {
    render(<DetailPanel node={node} relationshipCount={3} />);
    expect(screen.getByText("Half-Life")).toBeInTheDocument();
    expect(screen.getByText("Game")).toBeInTheDocument();
    expect(screen.getByText("Valve's landmark 1998 FPS.")).toBeInTheDocument();
    expect(screen.getByText("Release Year")).toBeInTheDocument();
    expect(screen.getByText("1998")).toBeInTheDocument();
    expect(screen.getByText(/3 relationships in view/)).toBeInTheDocument();
  });

  it("falls back when a description is missing", () => {
    render(<DetailPanel node={{ ...node, properties: {} }} />);
    expect(screen.getByText(/No description available/)).toBeInTheDocument();
  });

  it("calls onClose when the close button is clicked", () => {
    const onClose = vi.fn();
    render(<DetailPanel node={node} onClose={onClose} />);
    fireEvent.click(screen.getByLabelText("Close details"));
    expect(onClose).toHaveBeenCalled();
  });
});
