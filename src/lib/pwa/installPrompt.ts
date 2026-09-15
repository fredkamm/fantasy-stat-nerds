export const INSTALL_PROMPT_DISMISS_KEY = "fsn:pwa-install-dismissed";
export const MOBILE_MEDIA_QUERY = "(max-width: 48rem)";

export type MobilePlatform = "ios" | "android" | "other";

function hasMatchMedia(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function";
}

export function isMobileViewport(): boolean {
  if (!hasMatchMedia()) {
    return false;
  }

  return window.matchMedia(MOBILE_MEDIA_QUERY).matches;
}

export function isStandaloneDisplay(): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  const navigatorWithStandalone = window.navigator as Navigator & {
    standalone?: boolean;
  };

  if (hasMatchMedia() && window.matchMedia("(display-mode: standalone)").matches) {
    return true;
  }

  return navigatorWithStandalone.standalone === true;
}

export function isInstallPromptDismissed(): boolean {
  try {
    return localStorage.getItem(INSTALL_PROMPT_DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}

export function dismissInstallPrompt(): void {
  try {
    localStorage.setItem(INSTALL_PROMPT_DISMISS_KEY, "1");
  } catch {
    // Storage may be unavailable in private browsing.
  }
}

export function detectMobilePlatform(): MobilePlatform {
  if (typeof navigator === "undefined") {
    return "other";
  }

  const { userAgent } = navigator;

  if (/iPhone|iPad|iPod/i.test(userAgent)) {
    return "ios";
  }

  if (/Android/i.test(userAgent)) {
    return "android";
  }

  return "other";
}

export function shouldShowInstallPrompt(options: {
  isStandalone: boolean;
  isDismissed: boolean;
  isMobileViewport: boolean;
  platform: MobilePlatform;
}): boolean {
  if (options.isStandalone || options.isDismissed || !options.isMobileViewport) {
    return false;
  }

  return options.platform === "ios" || options.platform === "android";
}

export type InstallPromptStep = {
  text: string;
};

export function getInstallPromptSteps(platform: MobilePlatform): InstallPromptStep[] {
  if (platform === "ios") {
    return [
      {
        text: "Tap the three dots (⋯) in the Safari toolbar at the bottom of the screen.",
      },
      {
        text: "Tap Share in the menu.",
      },
      {
        text: "Scroll the share sheet and tap Add to Home Screen.",
      },
      {
        text: "Tap Add in the top-right corner.",
      },
    ];
  }

  if (platform === "android") {
    return [
      {
        text: "Tap the menu (⋮) in the top-right corner of Chrome.",
      },
      {
        text: "Tap Install app or Add to Home screen.",
      },
      {
        text: "Confirm when your browser asks.",
      },
    ];
  }

  return [
    {
      text: "Use your browser menu to add this site to your Home Screen.",
    },
  ];
}
