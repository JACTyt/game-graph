import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { GraphControls } from "../components/GraphControls.jsx";

function setup() {
  const onNew = vi.fn();
  const onImportFile = vi.fn();
  const onExport = vi.fn();
  render(<GraphControls onNew={onNew} onImportFile={onImportFile} onExport={onExport} />);
  return { onNew, onImportFile, onExport };
}

describe("GraphControls", () => {
  it("renders New / Import / Export", () => {
    setup();
    expect(screen.getByRole("button", { name: /start from scratch/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /import graph/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /export graph/i })).toBeInTheDocument();
  });

  it("fires new and export handlers", () => {
    const { onNew, onExport } = setup();
    fireEvent.click(screen.getByRole("button", { name: /start from scratch/i }));
    fireEvent.click(screen.getByRole("button", { name: /export graph/i }));
    expect(onNew).toHaveBeenCalled();
    expect(onExport).toHaveBeenCalled();
  });

  it("passes a chosen file to onImportFile", () => {
    const { onImportFile } = setup();
    const file = new File(['{"nodes":[],"edges":[]}'], "graph.json", {
      type: "application/json",
    });
    fireEvent.change(screen.getByTestId("import-input"), { target: { files: [file] } });
    expect(onImportFile).toHaveBeenCalledWith(file);
  });
});
