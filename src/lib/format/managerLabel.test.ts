import { describe, expect, it } from "vitest";
import { initials, managerLabel } from "./managerLabel";

describe("managerLabel", () => {
  it("prefers display name, then username", () => {
    expect(managerLabel({ displayName: "Mike", username: "mike", managerId: "1" })).toBe(
      "Mike",
    );
    expect(managerLabel({ displayName: null, username: "mike", managerId: "1" })).toBe(
      "mike",
    );
  });

  it("uses an em dash when nothing is known", () => {
    expect(managerLabel(null)).toBe("—");
    expect(managerLabel(undefined)).toBe("—");
  });
});

describe("initials", () => {
  it("uses first letters of two names", () => {
    expect(initials("Fred Kamm", "fredkamm")).toBe("FK");
  });

  it("falls back to the first two characters", () => {
    expect(initials("Mike", "mike")).toBe("MI");
    expect(initials(null, "ab")).toBe("AB");
    expect(initials(null, null)).toBe("?");
  });
});
