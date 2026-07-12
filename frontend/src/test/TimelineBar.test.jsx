import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { TimelineBar } from "../components/TimelineBar.jsx";

const markers = [
  { id: "doom", label: "DOOM", year: 1993, color: "#e6550d" },
  { id: "gta5", label: "GTA V", year: 2013, color: "#e6550d" },
];

function setup(props = {}) {
  const onToggle = vi.fn();
  const onRestart = vi.fn();
  const onScrub = vi.fn();
  const onSelectMarker = vi.fn();
  const onToggleEnabled = vi.fn();
  render(
    <TimelineBar
      min={1993}
      max={2013}
      year={2013}
      playing={false}
      enabled
      onToggleEnabled={onToggleEnabled}
      onToggle={onToggle}
      onRestart={onRestart}
      onScrub={onScrub}
      onSelectMarker={onSelectMarker}
      markers={markers}
      {...props}
    />,
  );
  return { onToggle, onRestart, onScrub, onSelectMarker, onToggleEnabled };
}

describe("TimelineBar", () => {
  it("shows the current year and a play control", () => {
    setup({ year: 2004 });
    expect(screen.getByText("2004")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /play replay/i })).toBeInTheDocument();
  });

  it("shows a pause label while playing", () => {
    setup({ playing: true });
    expect(screen.getByRole("button", { name: /pause replay/i })).toBeInTheDocument();
  });

  it("toggles playback", () => {
    const { onToggle } = setup();
    fireEvent.click(screen.getByRole("button", { name: /play replay/i }));
    expect(onToggle).toHaveBeenCalled();
  });

  it("restarts from the beginning", () => {
    const { onRestart } = setup();
    fireEvent.click(screen.getByRole("button", { name: /restart from beginning/i }));
    expect(onRestart).toHaveBeenCalled();
  });

  it("toggles the timeline on/off", () => {
    const { onToggleEnabled } = setup({ enabled: true });
    fireEvent.click(screen.getByRole("button", { name: /turn timeline off/i }));
    expect(onToggleEnabled).toHaveBeenCalledWith(false);
  });

  it("disables play and scrubbing when the timeline is off", () => {
    const { onScrub } = setup({ enabled: false });
    expect(screen.getByRole("button", { name: /play replay/i })).toBeDisabled();
    fireEvent.keyDown(screen.getByRole("slider"), { key: "ArrowRight" });
    expect(onScrub).not.toHaveBeenCalled();
  });

  it("selects the node and jumps the playhead to its year on marker click", () => {
    const { onSelectMarker, onScrub } = setup();
    fireEvent.click(screen.getByRole("button", { name: /GTA V, 2013/ }));
    expect(onSelectMarker).toHaveBeenCalledWith("gta5");
    expect(onScrub).toHaveBeenCalledWith(2013);
  });

  it("keeps same-year markers individually clickable and shows a cluster count", () => {
    const { onSelectMarker } = setup({
      markers: [
        { id: "a", label: "GTA V", year: 2013, color: "#e6550d" },
        { id: "b", label: "Dota 2", year: 2013, color: "#31a354" },
      ],
    });
    // both markers exist and are clickable even though they share a year
    expect(screen.getByRole("button", { name: /GTA V, 2013/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Dota 2, 2013/ }));
    expect(onSelectMarker).toHaveBeenCalledWith("b");
    // a "2" count badge marks the crowded year
    expect(screen.getByText("2")).toBeInTheDocument();
  });

  it("disables play when the range is a single point", () => {
    setup({ min: 2013, max: 2013, year: 2013 });
    expect(screen.getByRole("button", { name: /play replay/i })).toBeDisabled();
  });

  it("renders decade tick labels within the range", () => {
    setup();
    expect(screen.getByText("2000")).toBeInTheDocument();
    expect(screen.getByText("2010")).toBeInTheDocument();
  });

  it("scrubs a year with arrow keys", () => {
    const { onScrub } = setup({ year: 2004 });
    fireEvent.keyDown(screen.getByRole("slider"), { key: "ArrowRight" });
    expect(onScrub).toHaveBeenCalledWith(2005);
    fireEvent.keyDown(screen.getByRole("slider"), { key: "ArrowLeft" });
    expect(onScrub).toHaveBeenCalledWith(2003);
  });
});
