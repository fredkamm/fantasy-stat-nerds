import { afterEach, describe, expect, it } from "vitest";
import { focusUserLeaguesPath, pinFocusManager, rememberFocusUserId } from "./focusUser";

afterEach(() => {
  sessionStorage.clear();
});

describe("pinFocusManager", () => {
  it("moves the searched user to the front and leaves others in place", () => {
    const managers = [
      { managerId: "mike" },
      { managerId: "sam" },
      { managerId: "pat" },
    ];
    expect(pinFocusManager(managers, "sam").map((row) => row.managerId)).toEqual([
      "sam",
      "mike",
      "pat",
    ]);
  });

  it("no-ops when the user is missing or already first", () => {
    const managers = [{ managerId: "mike" }, { managerId: "sam" }];
    expect(pinFocusManager(managers, null)).toEqual(managers);
    expect(pinFocusManager(managers, "mike")).toEqual(managers);
    expect(pinFocusManager(managers, "zzz")).toEqual(managers);
  });
});

describe("focusUserLeaguesPath", () => {
  it("returns the profile leagues path after a lookup", () => {
    rememberFocusUserId("12345");
    expect(focusUserLeaguesPath()).toBe("/users/12345");
  });

  it("is null when this tab has not looked up a user", () => {
    expect(focusUserLeaguesPath()).toBeNull();
  });
});
