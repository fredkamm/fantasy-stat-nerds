import { NavLink, useLocation } from "react-router";
import { cn } from "../../../lib/cn";
import { useAuth } from "../../../lib/auth/useAuth";
import { useMyLeagues } from "../../../lib/auth/useMyLeagues";
import { useLeagueChrome } from "./leagueChrome";
import { isHomeNavActive, isToolsNavActive } from "./shellPageTitle";
import { AccountCard } from "./AccountCard";
import { MyLeaguesNav } from "./MyLeaguesNav";
import { SignedOutCard } from "./SignedOutCard";

type SidebarNavProps = {
  onNavigate?: () => void;
};

export function SidebarNav({ onNavigate }: SidebarNavProps) {
  const { pathname } = useLocation();
  const { status, me } = useAuth();
  const myLeagues = useMyLeagues();
  const league = useLeagueChrome();
  const onTools = isToolsNavActive(pathname);
  const lineupActive =
    pathname === "/tools/lineup" || pathname.startsWith("/tools/lineup/");
  const signedIn = status === "signedIn" && me;

  return (
    <div className="flex h-full min-h-0 flex-col bg-(--surface)">
      <div className="px-3 pt-4 pb-2">
        <NavLink
          to="/"
          end
          onClick={onNavigate}
          className="min-h-touch flex items-center gap-2.5 text-(--text-primary)"
        >
          <img
            src="/brand/FSNlogo.png"
            alt=""
            width={28}
            height={28}
            className="size-7 shrink-0 rounded-md"
          />
          <span className="font-display text-sm font-semibold tracking-tight">
            Fantasy Stat Nerds
          </span>
        </NavLink>
      </div>

      <nav
        aria-label="Primary"
        className="flex min-h-0 flex-1 flex-col overflow-y-auto px-3"
      >
        <SidebarLink to="/" end active={isHomeNavActive(pathname)} onClick={onNavigate}>
          Home
        </SidebarLink>
        {signedIn ? (
          <>
            <SidebarLink
              to="/my-leagues"
              active={pathname === "/my-leagues"}
              onClick={onNavigate}
            >
              My leagues
            </SidebarLink>
            {me.sleeper && myLeagues.status === "ready" ? (
              <MyLeaguesNav
                leagues={myLeagues.leagues}
                currentLeagueId={league?.leagueId ?? null}
                onNavigate={onNavigate}
              />
            ) : null}
          </>
        ) : (
          <SignedOutNavItem
            to="/my-leagues"
            label="My leagues"
            active={pathname === "/my-leagues"}
            pending={status === "loading"}
            onClick={onNavigate}
          />
        )}
        {signedIn ? (
          <SidebarLink
            to="/portfolio"
            active={pathname === "/portfolio"}
            onClick={onNavigate}
          >
            Portfolio
          </SidebarLink>
        ) : (
          <SignedOutNavItem
            to="/portfolio"
            label="Portfolio"
            active={pathname === "/portfolio"}
            pending={status === "loading"}
            onClick={onNavigate}
          />
        )}
        <div className="mt-3">
          <SidebarLink to="/tools/lineup" active={onTools} onClick={onNavigate}>
            Tools
          </SidebarLink>
        </div>
        <div className="flex flex-col" role="group" aria-label="Tools">
          <NavLink
            to="/tools/lineup"
            onClick={onNavigate}
            className="min-h-touch flex items-center justify-between rounded-md pr-3 pl-8 text-sm"
          >
            <span
              className={
                lineupActive ? "font-medium text-(--accent)" : "text-(--text-primary)"
              }
            >
              Lineup
            </span>
            <span className="text-[0.65rem] font-semibold tracking-wide text-(--pro)">
              PRO
            </span>
          </NavLink>
          <NavLink
            to="/tools/injuries"
            onClick={onNavigate}
            className="min-h-touch flex items-center justify-between rounded-md pr-3 pl-8 text-sm"
          >
            {({ isActive }) => (
              <>
                <span
                  className={
                    isActive ? "font-medium text-(--accent)" : "text-(--text-primary)"
                  }
                >
                  Injuries
                </span>
                <span className="text-[0.65rem] font-semibold tracking-wide text-(--pro)">
                  PRO
                </span>
              </>
            )}
          </NavLink>
          <NavLink
            to="/tools/waivers"
            onClick={onNavigate}
            className="min-h-touch flex items-center justify-between rounded-md pr-3 pl-8 text-sm"
          >
            {({ isActive }) => (
              <>
                <span
                  className={
                    isActive ? "font-medium text-(--accent)" : "text-(--text-primary)"
                  }
                >
                  Waivers
                </span>
                <span className="text-[0.65rem] font-semibold tracking-wide text-(--pro)">
                  PRO
                </span>
              </>
            )}
          </NavLink>
          <NavLink
            to="/tools/gameday"
            onClick={onNavigate}
            className="min-h-touch flex items-center justify-between rounded-md pr-3 pl-8 text-sm"
          >
            {({ isActive }) => (
              <>
                <span
                  className={
                    isActive ? "font-medium text-(--accent)" : "text-(--text-primary)"
                  }
                >
                  Gameday
                </span>
                <span className="text-[0.65rem] font-semibold tracking-wide text-(--pro)">
                  PRO
                </span>
              </>
            )}
          </NavLink>
          <NavLink
            to="/tools/playoff-machine"
            onClick={onNavigate}
            className="min-h-touch flex items-center justify-between rounded-md pr-3 pl-8 text-sm"
          >
            {({ isActive }) => (
              <>
                <span
                  className={
                    isActive ? "font-medium text-(--accent)" : "text-(--text-primary)"
                  }
                >
                  Playoff Machine
                </span>
                <span className="text-[0.65rem] font-semibold tracking-wide text-(--pro)">
                  PRO
                </span>
              </>
            )}
          </NavLink>
        </div>
      </nav>

      <div className="mt-auto p-3">
        {status === "loading" ? null : signedIn ? (
          <AccountCard me={me} onNavigate={onNavigate} />
        ) : (
          <SignedOutCard onNavigate={onNavigate} />
        )}
      </div>
    </div>
  );
}

function SignedOutNavItem({
  to,
  label,
  active,
  pending,
  onClick,
}: {
  to: string;
  label: string;
  active: boolean;
  pending: boolean;
  onClick?: () => void;
}) {
  if (pending) {
    return (
      <NavLink
        to={to}
        onClick={onClick}
        className="min-h-touch flex items-center rounded-md px-3 text-sm font-medium text-(--text-secondary)"
      >
        {label}
      </NavLink>
    );
  }
  return (
    <NavLink
      to={to}
      onClick={onClick}
      className={cn(
        "min-h-touch flex items-center justify-between rounded-md px-3 text-sm font-medium",
        active
          ? "bg-(--accent-soft) text-(--accent)"
          : "text-(--text-secondary) hover:bg-(--surface-elevated)",
      )}
      aria-current={active ? "page" : undefined}
    >
      {label}
      <span className="text-[0.65rem] font-semibold tracking-wide">SIGN IN</span>
    </NavLink>
  );
}

function SidebarLink({
  to,
  end,
  active,
  onClick,
  children,
}: {
  to: string;
  end?: boolean;
  active: boolean;
  onClick?: () => void;
  children: string;
}) {
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onClick}
      className={cn(
        "min-h-touch flex items-center rounded-md px-3 text-sm font-medium",
        active
          ? "bg-(--accent-soft) text-(--accent)"
          : "text-(--text-primary) hover:bg-(--surface-elevated)",
      )}
      aria-current={active ? "page" : undefined}
    >
      {children}
    </NavLink>
  );
}
