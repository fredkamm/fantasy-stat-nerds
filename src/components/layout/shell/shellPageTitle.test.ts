import { describe, expect, it } from "vitest";
import { shellPageTitle } from "./shellPageTitle";

describe("shellPageTitle", () => {
  it("names non-league pages", () => {
    expect(shellPageTitle("/")).toBe("Home");
    expect(shellPageTitle("/tools")).toBe("Tools");
    expect(shellPageTitle("/tools/lineup")).toBe("Lineup");
    expect(shellPageTitle("/sign-in")).toBe("Sign in");
    expect(shellPageTitle("/sign-in/check-email")).toBe("Sign in");
    expect(shellPageTitle("/sign-in/verify")).toBe("Sign in");
    expect(shellPageTitle("/sign-in/expired")).toBe("Sign in");
    expect(shellPageTitle("/link-sleeper")).toBe("Link Sleeper");
    expect(shellPageTitle("/my-leagues")).toBe("My leagues");
    expect(shellPageTitle("/account")).toBe("Account");
    expect(shellPageTitle("/billing/success")).toBe("Pro");
    expect(shellPageTitle("/users/123")).toBe("Leagues");
    expect(shellPageTitle("/technical-status")).toBe("Status");
    expect(shellPageTitle("/technical-status/details")).toBe("Status");
    expect(shellPageTitle("/technical-status-extra")).toBe("Fantasy Stat Nerds");
  });

  it("leaves league routes untitled so the league header is the only label", () => {
    expect(shellPageTitle("/leagues/100")).toBeNull();
    expect(shellPageTitle("/leagues/100/seasons/2024")).toBeNull();
  });
});
