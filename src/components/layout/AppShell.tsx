import { useEffect, useId, useRef, useState } from "react";
import { Outlet, useLocation } from "react-router";
import { Menu } from "lucide-react";
import { InstallPromptBanner } from "../pwa/InstallPromptBanner";
import { SiteFooter } from "./SiteFooter";
import { LeagueChromeHeader } from "./LeagueChromeHeader";
import { useLeagueChrome, useLeagueChromePhase } from "./shell/leagueChrome";
import { Skeleton } from "../ui/Skeleton";
import { LeagueChromeProvider } from "./shell/LeagueChromeProvider";
import { AuthProvider } from "../../lib/auth/AuthProvider";
import { MyLeaguesProvider } from "../../lib/auth/MyLeaguesProvider";
import { leagueChromeForPath } from "./shell/leagueChromePath";
import { shellPageTitle } from "./shell/shellPageTitle";
import { SidebarNav } from "./shell/SidebarNav";
import { cn } from "../../lib/cn";

export function AppShell() {
  return (
    <LeagueChromeProvider>
      <AuthProvider>
        <MyLeaguesProvider>
          <AppShellFrame />
        </MyLeaguesProvider>
      </AuthProvider>
    </LeagueChromeProvider>
  );
}

function AppShellFrame() {
  const { pathname } = useLocation();
  const league = useLeagueChrome();
  const leaguePhase = useLeagueChromePhase();
  const title = shellPageTitle(pathname);
  const leagueChrome = leagueChromeForPath(pathname, league);
  const [drawerPath, setDrawerPath] = useState<string | null>(null);
  const drawerOpen = drawerPath === pathname;
  const drawerRef = useRef<HTMLElement>(null);
  const drawerId = useId();

  useEffect(() => {
    if (!drawerOpen) return;

    const previouslyFocused = document.activeElement;
    drawerRef.current?.querySelector<HTMLElement>("a, button")?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setDrawerPath(null);
        return;
      }
      if (event.key !== "Tab") return;
      const drawer = drawerRef.current;
      if (!drawer) return;
      const items = drawerFocusable(drawer);
      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) return;
      const active = document.activeElement;
      const inside = active instanceof Node && drawer.contains(active);
      if (event.shiftKey ? !inside || active === first : !inside || active === last) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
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
            id={drawerId}
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            className="shadow-soft relative z-10 h-full w-[min(18rem,88vw)] border-r border-(--border)"
          >
            <SidebarNav onNavigate={() => setDrawerPath(null)} />
          </aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header
          className={cn(
            "flex min-h-13 items-center gap-2.5 px-3 pt-[env(safe-area-inset-top)] md:px-4",
            leagueChrome ? "" : "border-b border-(--border)",
          )}
        >
          <button
            type="button"
            className="inline-flex h-8.5 shrink-0 items-center gap-1.5 rounded-[8px] border border-(--border) bg-(--surface) px-2.5 text-[13px] font-bold text-(--text-primary) md:hidden"
            aria-expanded={drawerOpen}
            aria-controls={drawerId}
            onClick={() => setDrawerPath(pathname)}
          >
            <Menu aria-hidden className="size-4" />
            Menu
          </button>
          {leagueChrome ? (
            <LeagueChromeHeader key={leagueChrome.leagueId} league={leagueChrome} />
          ) : pathname.startsWith("/leagues/") && leaguePhase === "error" ? (
            <p className="font-display text-base font-semibold tracking-tight">League</p>
          ) : pathname.startsWith("/leagues/") ? (
            <div aria-hidden className="flex min-w-0 flex-1 items-center gap-2.5">
              <Skeleton className="size-[30px] shrink-0 rounded-[8px]" />
              <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                <Skeleton className="h-3.5 w-32" />
                <Skeleton className="h-2.5 w-20" />
              </span>
            </div>
          ) : title ? (
            <p className="font-display text-base font-semibold tracking-tight">{title}</p>
          ) : null}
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

const DRAWER_FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function drawerFocusable(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(DRAWER_FOCUSABLE)];
}
