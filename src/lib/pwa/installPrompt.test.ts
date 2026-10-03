import { describe, expect, it } from "vitest";
import { shouldShowInstallPrompt } from "./installPrompt";

describe("shouldShowInstallPrompt", () => {
  it("shows on mobile iOS when not standalone or dismissed", () => {
    expect(
      shouldShowInstallPrompt({
        isStandalone: false,
        isDismissed: false,
        isMobileViewport: true,
        platform: "ios",
      }),
    ).toBe(true);
  });

  it("hides when dismissed", () => {
    expect(
      shouldShowInstallPrompt({
        isStandalone: false,
        isDismissed: true,
        isMobileViewport: true,
        platform: "android",
      }),
    ).toBe(false);
  });
});
