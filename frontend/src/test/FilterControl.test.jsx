import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { FilterControl } from "../components/FilterControl.jsx";

describe("FilterControl", () => {
  it("renders a checkbox per type with the right checked state", () => {
    render(<FilterControl types={["Game", "Studio"]} active={["Game"]} onToggle={() => {}} />);

    expect(screen.getByRole("checkbox", { name: "Game" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Studio" })).not.toBeChecked();
  });

  it("calls onToggle with the type when clicked", async () => {
    const onToggle = vi.fn();
    render(<FilterControl types={["Game", "Studio"]} active={["Game"]} onToggle={onToggle} />);

    await userEvent.click(screen.getByRole("checkbox", { name: "Studio" }));

    expect(onToggle).toHaveBeenCalledWith("Studio");
  });
});
