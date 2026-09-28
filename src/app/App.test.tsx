import { cleanup, render, screen } from "@testing-library/react";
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
});
