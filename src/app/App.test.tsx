import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router";
import { App } from "./App";
import { Button } from "../components/ui/Button";

afterEach(() => {
  cleanup();
});

describe("application shell", () => {
  it("mounts the home page with brand and username entry", () => {
    render(<App />);

    expect(
      screen.getByRole("heading", { name: "Fantasy Stat Nerds" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Sleeper username" })).toBeInTheDocument();
  });
});

describe("Button", () => {
  it("renders an accessible button", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <MemoryRouter>
        <Button onClick={onClick}>Save</Button>
      </MemoryRouter>,
    );

    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(onClick).toHaveBeenCalledOnce();
  });
});
