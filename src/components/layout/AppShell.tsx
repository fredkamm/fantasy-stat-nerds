import { useEffect, useId, useRef, useState } from "react";
import { Outlet, useLocation } from "react-router";
import { Menu } from "lucide-react";
import { InstallPromptBanner } from "../pwa/InstallPromptBanner";
import { SiteFooter } from "./SiteFooter";
import { useLeagueChrome } from "./shell/leagueChrome";
import { LeagueChromeProvider } from "./shell/LeagueChromeProvider";
import { shellPageTitle } from "./shell/shellPageTitle";
import { SidebarNav } from "./shell/SidebarNav";

export function AppShell() {
  return (
    <LeagueChromeProvider>
      <AppShellFrame />
    </LeagueChromeProvider>
  );
}

function AppShellFrame() {
  const { pathname } = useLocation();
  const league = useLeagueChrome();
  const title = shellPageTitle(
    pathname,
    league && pathname.startsWith(`/leagues/${league.leagueId}`) ? league.name : null,
  );
  const [drawerPath, setDrawerPath] = useState<string | null>(null);
  const drawerOpen = drawerPath === pathname;
  const drawerRef = useRef<HTMLElement>(null);
  const drawerTitleId = useId();

  useEffect(() => {
    if (!drawerOpen) return;

    const previouslyFocused = document.activeElement;
    drawerRef.current?.querySelector<HTMLElement>("a, button")?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setDrawerPath(null);
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus();
    };
  }, [drawerOpen]);

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const media = window.matchMedia("(min-width: 768px)");
    function onChange() {
      if (media.matches) setDrawerPath(null);
    }
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  return (
    <div className="flex min-h-dvh overflow-x-clip pb-[env(safe-area-inset-bottom)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-(--surface-elevated) focus:px-3 focus:py-2 focus:text-(--text-primary)"
      >
        Skip to content
      </a>

      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 border-r border-(--border) md:block">
        <SidebarNav />
      </aside>

      {drawerOpen ? (
        <div className="fixed inset-0 z-40 md:hidden">
          <button
            type="button"
            aria-label="Close menu"
            className="absolute inset-0 bg-black/60"
            onClick={() => setDrawerPath(null)}
          />
          <aside
            ref={drawerRef}
            id={drawerTitleId}
            className="shadow-soft relative z-10 h-full w-[min(18rem,88vw)] border-r border-(--border)"
          >
            <SidebarNav onNavigate={() => setDrawerPath(null)} />
          </aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="min-h-touch flex items-center gap-2 border-b border-(--border) px-3 pt-[env(safe-area-inset-top)] md:px-6">
          <button
            type="button"
            className="inline-flex size-10 items-center justify-center rounded-md text-(--text-primary) md:hidden"
            aria-expanded={drawerOpen}
            aria-controls={drawerTitleId}
            onClick={() => setDrawerPath(pathname)}
          >
            <Menu aria-hidden className="size-5" />
            <span className="sr-only">Open menu</span>
          </button>
          <p className="font-display text-base font-semibold tracking-tight">{title}</p>
        </header>
        <main id="main-content" className="flex-1">
          <Outlet />
        </main>
        <SiteFooter />
        <InstallPromptBanner />
      </div>
    </div>
  );
}
