import { useEffect, useState } from "react";
import { X } from "lucide-react";
import {
  detectMobilePlatform,
  dismissInstallPrompt,
  getInstallPromptSteps,
  isInstallPromptDismissed,
  isMobileViewport,
  isStandaloneDisplay,
  MOBILE_MEDIA_QUERY,
  shouldShowInstallPrompt,
} from "../../lib/pwa/installPrompt";

function readInstallPromptVisibility(): boolean {
  return shouldShowInstallPrompt({
    isStandalone: isStandaloneDisplay(),
    isDismissed: isInstallPromptDismissed(),
    isMobileViewport: isMobileViewport(),
    platform: detectMobilePlatform(),
  });
}

export function InstallPromptBanner() {
  const platform = detectMobilePlatform();
  const steps = getInstallPromptSteps(platform);
  const [visible, setVisible] = useState(readInstallPromptVisibility);

  useEffect(() => {
    if (typeof window.matchMedia !== "function") {
      return;
    }

    const mediaQuery = window.matchMedia(MOBILE_MEDIA_QUERY);
    const handleViewportChange = () => {
      setVisible(readInstallPromptVisibility());
    };

    mediaQuery.addEventListener("change", handleViewportChange);
    return () => mediaQuery.removeEventListener("change", handleViewportChange);
  }, []);

  if (!visible) {
    return null;
  }

  return (
    <aside
      className="shadow-soft fixed inset-x-0 bottom-0 z-50 border-t border-(--border) bg-(--surface-elevated)/95 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur"
      aria-label="Install FSN"
    >
      <div className="max-w-content mx-auto">
        <div className="flex items-start gap-3">
          <img
            src="/brand/FSNlogo.png"
            alt=""
            width={40}
            height={40}
            className="mt-0.5 size-10 shrink-0 rounded-lg"
          />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-(--text-primary)">Install FSN</p>
            <p className="mt-0.5 text-xs leading-snug text-(--text-secondary)">
              Add to your Home Screen for quick access.
            </p>
          </div>
          <button
            type="button"
            className="min-h-touch inline-flex shrink-0 items-center justify-center rounded-md px-2 text-(--text-secondary) hover:bg-(--surface) hover:text-(--text-primary)"
            aria-label="Dismiss install instructions"
            onClick={() => {
              dismissInstallPrompt();
              setVisible(false);
            }}
          >
            <X aria-hidden className="size-5" />
          </button>
        </div>

        <ol className="mt-3 space-y-2.5">
          {steps.map((step, index) => (
            <li key={step.text} className="flex items-start gap-2.5">
              <span
                aria-hidden
                className="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-(--accent-soft) text-xs font-semibold text-(--accent)"
              >
                {index + 1}
              </span>
              <span className="text-sm leading-snug text-(--text-secondary)">
                {step.text}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </aside>
  );
}
