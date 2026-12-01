import { useId, useRef, useState, useSyncExternalStore } from "react";
import { Link, Outlet, useLocation } from "react-router";
import { Menu } from "lucide-react";
import { InstallPromptBanner } from "../pwa/InstallPromptBanner";
import { LeagueChromeHeader } from "./LeagueChromeHeader";
import { useLeagueChrome, useLeagueChromePhase } from "./shell/leagueChrome";
import { Skeleton } from "../ui/Skeleton";
import { useFocusTrap } from "../ui/useFocusTrap";
import { LeagueChromeProvider } from "./shell/LeagueChromeProvider";
import { AuthProvider } from "../../lib/auth/AuthProvider";
import { MyLeaguesProvider } from "../../lib/auth/MyLeaguesProvider";
import { leagueChromeForPath } from "./shell/leagueChromePath";
import { shellPageTitle } from "./shell/shellPageTitle";
import { SidebarNav } from "./shell/SidebarNav";
import { PageLoadOverlay } from "../ui/PageLoadOverlay";
import { pageOverlayCovering, subscribePageOverlayCover } from "../../lib/pageLoad";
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
  const cover = useSyncExternalStore(
    subscribePageOverlayCover,
    pageOverlayCovering,
    () => false,
  );

  const league = useLeagueChrome();
  const leaguePhase = useLeagueChromePhase();
  const title = shellPageTitle(pathname);
  const leagueChrome = leagueChromeForPath(pathname, league);
  const [drawerPath, setDrawerPath] = useState<string | null>(null);
  const drawerOpen = drawerPath === pathname;
  const drawerRef = useRef<HTMLElement>(null);
  const drawerId = useId();

  useFocusTrap(drawerOpen, drawerRef, () => setDrawerPath(null));

  return (
    <>
      <div
        className="flex min-h-dvh overflow-x-clip pb-[env(safe-area-inset-bottom)]"
        inert={cover ? true : undefined}
      >
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-(--surface-elevated) focus:px-3 focus:py-2 focus:text-(--text-primary)"
        >
          Skip to content
        </a>

        {drawerOpen ? (
          <div className="fixed inset-0 z-40">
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
              className="shadow-soft relative z-10 flex h-full min-h-0 w-[min(18rem,88vw)] flex-col overflow-y-auto border-r border-(--border) pt-[calc(env(safe-area-inset-top)+14px)] pr-[max(10px,env(safe-area-inset-right))] pb-[calc(env(safe-area-inset-bottom)+12px)] pl-[max(10px,env(safe-area-inset-left))]"
            >
              <SidebarNav onNavigate={() => setDrawerPath(null)} />
            </aside>
          </div>
        ) : null}

        <div className="flex min-w-0 flex-1 flex-col">
          <header
            className={cn(
              "flex items-end gap-2.5 border-b border-(--border) px-3 pt-[calc(env(safe-area-inset-top)+10px)] pb-3 md:px-4",
            )}
          >
            <button
              type="button"
              className="inline-flex h-8.5 shrink-0 items-center gap-1.5 rounded-[8px] border border-(--border) bg-(--surface) px-2.5 text-[13px] font-bold text-(--text-primary)"
              aria-expanded={drawerOpen}
              aria-controls={drawerId}
              onClick={() => setDrawerPath(pathname)}
            >
              <Menu aria-hidden className="size-4" />
              Menu
            </button>
            <Link to="/" aria-label="Fantasy Stat Nerds" className="inline-flex shrink-0">
              <img
                src="/brand/logo96.png"
                alt=""
                width={32}
                height={32}
                className="size-8 drop-shadow-[0_0_10px_#45c7b866]"
              />
            </Link>
            {leagueChrome ? (
              <LeagueChromeHeader key={leagueChrome.leagueId} league={leagueChrome} />
            ) : pathname.startsWith("/leagues/") && leaguePhase === "error" ? (
              <p className="font-display text-base font-semibold tracking-tight">
                League
              </p>
            ) : pathname.startsWith("/leagues/") ? (
              <div aria-hidden className="flex min-w-0 flex-1 items-center gap-2.5">
                <Skeleton className="size-7.5 shrink-0 rounded-[8px]" />
                <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <Skeleton className="h-3.5 w-32" />
                  <Skeleton className="h-2.5 w-20" />
                </span>
              </div>
            ) : title ? (
              <p className="font-display text-base font-semibold tracking-tight">
                {title}
              </p>
            ) : null}
          </header>
          <main id="main-content" className="flex-1">
            <Outlet />
          </main>
          <InstallPromptBanner />
        </div>
      </div>
      <PageLoadOverlay />
    </>
  );
}
