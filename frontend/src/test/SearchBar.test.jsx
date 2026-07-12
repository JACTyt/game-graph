import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SearchBar } from "../components/SearchBar.jsx";

const candidates = [
  { id: "wd:Q1", type: "Game", label: "Elden Ring", description: "2022 game", year: 2022 },
  { id: "wd:Q2", type: "Game", label: "Elden Ring Nightreign", description: "2025 game", year: 2025 },
];

describe("SearchBar", () => {
  it("searches, shows a candidate dropdown, and picks one", async () => {
    const onSearch = vi.fn().mockResolvedValue(candidates);
    const onPick = vi.fn();
    render(<SearchBar onSearch={onSearch} onPick={onPick} />);

    await userEvent.type(screen.getByPlaceholderText(/search/i), "elden");
    await userEvent.click(screen.getByRole("button", { name: /search/i }));

    expect(onSearch).toHaveBeenCalledWith("elden");
    expect(await screen.findByText("Elden Ring")).toBeInTheDocument();
    expect(screen.getByText("Elden Ring Nightreign")).toBeInTheDocument();

    await userEvent.click(screen.getByText("Elden Ring"));
    expect(onPick).toHaveBeenCalledWith(candidates[0]);
  });

  it("shows 'No matches' when nothing is found", async () => {
    const onSearch = vi.fn().mockResolvedValue([]);
    render(<SearchBar onSearch={onSearch} onPick={vi.fn()} />);

    await userEvent.type(screen.getByPlaceholderText(/search/i), "zzz");
    await userEvent.click(screen.getByRole("button", { name: /search/i }));

    expect(await screen.findByText(/No matches/)).toBeInTheDocument();
  });
});
