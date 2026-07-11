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

  it("prefers the Wikipedia extract and shows the image + source link", () => {
    const enrichment = {
      found: true,
      extract: "A longer summary pulled live from Wikipedia.",
      thumbnail: "https://upload.wikimedia.org/half-life.jpg",
      url: "https://en.wikipedia.org/wiki/Half-Life_(video_game)",
    };
    render(<DetailPanel node={node} enrichment={enrichment} />);

    expect(screen.getByText("A longer summary pulled live from Wikipedia.")).toBeInTheDocument();
    expect(screen.queryByText("Valve's landmark 1998 FPS.")).not.toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Half-Life" })).toHaveAttribute(
      "src",
      enrichment.thumbnail,
    );
    expect(screen.getByRole("link", { name: /Wikipedia/ })).toHaveAttribute("href", enrichment.url);
  });

  it("falls back to the local description while loading", () => {
    render(<DetailPanel node={node} loading enrichment={null} />);
    expect(screen.getByText("Valve's landmark 1998 FPS.")).toBeInTheDocument();
    expect(screen.getByText(/Enriching from Wikipedia/)).toBeInTheDocument();
  });

  it("calls onClose when the close button is clicked", () => {
    const onClose = vi.fn();
    render(<DetailPanel node={node} onClose={onClose} />);
    fireEvent.click(screen.getByLabelText("Close details"));
    expect(onClose).toHaveBeenCalled();
  });

  it("shows the expand button and calls onExpand", () => {
    const onExpand = vi.fn();
    render(<DetailPanel node={node} onExpand={onExpand} expandNote="Added 3 connections from Wikidata." />);
    fireEvent.click(screen.getByRole("button", { name: /Expand from Wikidata/ }));
    expect(onExpand).toHaveBeenCalled();
    expect(screen.getByText("Added 3 connections from Wikidata.")).toBeInTheDocument();
  });

  it("hides the expand button when no handler is given", () => {
    render(<DetailPanel node={node} />);
    expect(screen.queryByRole("button", { name: /Expand from Wikidata/ })).not.toBeInTheDocument();
  });
});
