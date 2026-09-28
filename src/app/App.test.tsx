import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { App } from "./App";

afterEach(() => {
  cleanup();
});

describe("application shell", () => {
  it("mounts the home page with brand and username entry", () => {
    render(<App />);

    expect(
      screen.getByRole("heading", { name: "Fantasy Stat Nerds" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Fantasy Stat Nerds" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Sleeper username" })).toBeInTheDocument();
    expect(screen.getByText("Not affiliated with Sleeper")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Tools" })).toBeInTheDocument();
  });

  it("opens the mobile menu as a dialog and wraps tab from the last link", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Menu" }));

    const dialog = screen.getByRole("dialog", { name: "Menu" });
    expect(dialog).toHaveAttribute("aria-modal", "true");

    const links = within(dialog).getAllByRole("link");
    const first = links[0];
    const last = links[links.length - 1];
    expect(first).toBeDefined();
    expect(last).toBeDefined();
    last?.focus();
    await user.tab();

    expect(document.activeElement).toBe(first);
  });
});
