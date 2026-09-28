import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { LeagueAvatar } from "./LeagueAvatar";

afterEach(() => {
  cleanup();
});

describe("LeagueAvatar", () => {
  it("renders initials when the image URL fails", () => {
    const { container } = render(
      <LeagueAvatar
        name="The Big League"
        url="https://example.invalid/a.png"
        size={30}
      />,
    );
    const image = container.querySelector("img");
    expect(image).not.toBeNull();
    fireEvent.error(image!);
    expect(screen.getByText("TB")).toBeInTheDocument();
    expect(container.querySelector("img")).toBeNull();
  });
});
