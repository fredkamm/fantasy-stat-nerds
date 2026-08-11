import { describe, expect, it } from "vitest";
import { createHealthResponse } from "../../worker/routes/health";

describe("createHealthResponse", () => {
  it("returns the expected health structure", () => {
    const fixed = new Date("2026-08-11T17:00:00.000Z");
    const result = createHealthResponse("Fantasy Stat Nerds", fixed);

    expect(result).toEqual({
      status: "ok",
      service: "Fantasy Stat Nerds",
      timestamp: "2026-08-11T17:00:00.000Z",
    });
  });
});
