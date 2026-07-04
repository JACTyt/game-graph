import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { QueryBar } from "../components/QueryBar.jsx";

describe("QueryBar", () => {
  it("calls onSubmit with the question", async () => {
    const onSubmit = vi.fn().mockResolvedValue({ ok: true });
    render(<QueryBar onSubmit={onSubmit} />);

    await userEvent.type(screen.getByPlaceholderText(/ask/i), "connected to DOOM?");
    await userEvent.click(screen.getByRole("button", { name: /ask/i }));

    expect(onSubmit).toHaveBeenCalledWith("connected to DOOM?");
  });

  it("shows the error message when onSubmit returns ok:false", async () => {
    const onSubmit = vi.fn().mockResolvedValue({ ok: false, message: "try rephrasing" });
    render(<QueryBar onSubmit={onSubmit} />);

    await userEvent.type(screen.getByPlaceholderText(/ask/i), "tell me a joke");
    await userEvent.click(screen.getByRole("button", { name: /ask/i }));

    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("try rephrasing"));
  });
});
