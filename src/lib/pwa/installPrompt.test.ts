import { describe, expect, it } from "vitest";
import {
  detectMobilePlatform,
  getInstallPromptSteps,
  shouldShowInstallPrompt,
} from "./installPrompt";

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

  it("hides when already installed", () => {
    expect(
      shouldShowInstallPrompt({
        isStandalone: true,
        isDismissed: false,
        isMobileViewport: true,
        platform: "ios",
      }),
    ).toBe(false);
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

  it("hides on desktop viewport", () => {
    expect(
      shouldShowInstallPrompt({
        isStandalone: false,
        isDismissed: false,
        isMobileViewport: false,
        platform: "ios",
      }),
    ).toBe(false);
  });

  it("hides on unknown mobile platforms", () => {
    expect(
      shouldShowInstallPrompt({
        isStandalone: false,
        isDismissed: false,
        isMobileViewport: true,
        platform: "other",
      }),
    ).toBe(false);
  });
});

describe("getInstallPromptSteps", () => {
  it("returns numbered iOS instructions through the Share menu", () => {
    const steps = getInstallPromptSteps("ios");
    expect(steps).toHaveLength(4);
    expect(steps[0]?.text).toContain("three dots");
    expect(steps[1]?.text).toContain("Share");
    expect(steps[2]?.text).toContain("Add to Home Screen");
    expect(steps[3]?.text).toContain("Add");
  });

  it("returns numbered Android instructions that mention the browser menu", () => {
    const steps = getInstallPromptSteps("android");
    expect(steps).toHaveLength(3);
    expect(steps[0]?.text).toContain("top-right");
    expect(steps[1]?.text).toContain("Install app");
  });
});

describe("detectMobilePlatform", () => {
  it("detects iOS user agents", () => {
    const original = navigator.userAgent;
    Object.defineProperty(navigator, "userAgent", {
      configurable: true,
      value: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)",
    });
    expect(detectMobilePlatform()).toBe("ios");
    Object.defineProperty(navigator, "userAgent", {
      configurable: true,
      value: original,
    });
  });
});
