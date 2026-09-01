import { Outlet } from "react-router";
import { isStandaloneDisplay } from "../../lib/pwa/installPrompt";
import { InstallPromptBanner } from "../pwa/InstallPromptBanner";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

export function AppShell() {
  const showSiteFooter = !isStandaloneDisplay();

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip pb-[env(safe-area-inset-bottom)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-(--surface-elevated) focus:px-3 focus:py-2 focus:text-(--text-primary)"
      >
        Skip to content
      </a>
      <SiteHeader />
      <main id="main-content" className="flex-1">
        <Outlet />
      </main>
      {showSiteFooter ? <SiteFooter /> : null}
      <InstallPromptBanner />
    </div>
  );
}
