import { describe, expect, it } from "vitest";
import { pinFocusManager } from "./focusUser";

describe("pinFocusManager", () => {
  it("moves the searched user to the front and leaves others in place", () => {
    const managers = [{ managerId: "mike" }, { managerId: "sam" }, { managerId: "pat" }];
    expect(pinFocusManager(managers, "sam").map((row) => row.managerId)).toEqual([
      "sam",
      "mike",
      "pat",
    ]);
  });
});
