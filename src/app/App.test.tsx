import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { App } from "./App";

afterEach(() => {
  cleanup();
});

describe("application shell", () => {
  it("mounts the app and renders the home route", () => {
    render(<App />);

    expect(screen.getByText("Fantasy Stat Nerds")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Technical app shell" }),
    ).toBeInTheDocument();
  });
});
