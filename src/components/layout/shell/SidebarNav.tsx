import { NavLink, useLocation } from "react-router";
import { cn } from "../../../lib/cn";
import { countLabel } from "../../../lib/format/count";
import {
  getLeagueNavLinks,
  isLeagueNavPathActive,
  isLeagueNavPathRelated,
  leagueNavHref,
} from "../leagueNavLinks";
import { useLeagueChrome } from "./leagueChrome";
import { isHomeNavActive, isToolsNavActive } from "./shellPageTitle";

const SOON_TOOLS = [
  { id: "injuries", label: "Injuries" },
  { id: "scores", label: "Scores" },
  { id: "gameday", label: "Gameday" },
  { id: "waivers", label: "Waivers" },
] as const;

type SidebarNavProps = {
  onNavigate?: () => void;
};

export function SidebarNav({ onNavigate }: SidebarNavProps) {
  const { pathname } = useLocation();
  const league = useLeagueChrome();
  const onTools = isToolsNavActive(pathname);
  const onLeague = pathname.startsWith("/leagues/");
  const leagueMatchesRoute = league && pathname.startsWith(`/leagues/${league.leagueId}`);

  return (
    <div className="flex h-full min-h-0 flex-col bg-(--surface)">
      <div className="px-3 pt-4 pb-2">
        <NavLink
          to="/"
          end
          onClick={onNavigate}
          className="min-h-touch flex items-center gap-2.5 text-(--text-primary)"
        >
          <span aria-hidden className="size-7 shrink-0 rounded-md bg-(--accent)" />
          <span className="font-display text-sm font-semibold tracking-tight">
            Fantasy Stat Nerds
          </span>
        </NavLink>
      </div>

      <nav aria-label="Primary" className="flex flex-col gap-1 px-3">
        <SidebarLink to="/" end active={isHomeNavActive(pathname)} onClick={onNavigate}>
          Home
        </SidebarLink>
        <SidebarLink to="/tools" active={onTools} onClick={onNavigate}>
          Tools
        </SidebarLink>
      </nav>

      <div className="mt-4 min-h-0 flex-1 overflow-y-auto px-3">
        {onTools ? (
          <ToolsSubnav onNavigate={onNavigate} pathname={pathname} />
        ) : leagueMatchesRoute && league ? (
          <LeagueBlock league={league} pathname={pathname} onNavigate={onNavigate} />
        ) : onLeague ? (
          <p className="rounded-lg border border-dashed border-(--border) px-3 py-3 text-sm text-(--text-secondary)">
            Loading league…
          </p>
        ) : (
          <p className="rounded-lg border border-dashed border-(--border) px-3 py-3 text-sm leading-relaxed text-(--text-secondary)">
            My leagues and league pages show up after you look someone up or sign in.
          </p>
        )}
      </div>

      <div className="mt-auto p-3">
        <div className="rounded-lg border border-(--border) bg-(--background) p-3">
          <p className="text-sm font-semibold text-(--text-primary)">Not signed in</p>
          <p className="mt-1 text-sm leading-snug text-(--text-secondary)">
            History search stays free. Pro tools need an account.
          </p>
          <NavLink
            to="/sign-in"
            onClick={onNavigate}
            className="min-h-touch mt-3 inline-flex w-full items-center justify-center rounded-md bg-(--accent) text-sm font-semibold text-(--accent-contrast)"
          >
            Sign in
          </NavLink>
        </div>
      </div>
    </div>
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

function ToolsSubnav({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}) {
  const lineupActive =
    pathname === "/tools/lineup" || pathname.startsWith("/tools/lineup/");

  return (
    <nav aria-label="Tools" className="flex flex-col gap-1">
      <NavLink
        to="/tools/lineup"
        onClick={onNavigate}
        className={cn(
          "min-h-touch flex items-center rounded-md px-3 text-sm font-medium",
          lineupActive
            ? "bg-(--accent-soft) text-(--accent)"
            : "text-(--text-primary) hover:bg-(--surface-elevated)",
        )}
      >
        Lineup
      </NavLink>
      {SOON_TOOLS.map((tool) => (
        <button
          key={tool.id}
          type="button"
          disabled
          className="min-h-touch flex items-center justify-between rounded-md px-3 text-left text-sm text-(--text-secondary)"
        >
          {tool.label}
          <span className="text-[0.65rem] font-semibold tracking-wide text-(--text-secondary)">
            SOON
          </span>
        </button>
      ))}
    </nav>
  );
}

function LeagueBlock({
  league,
  pathname,
  onNavigate,
}: {
  league: NonNullable<ReturnType<typeof useLeagueChrome>>;
  pathname: string;
  onNavigate?: () => void;
}) {
  const base = `/leagues/${league.leagueId}`;
  const meta = [
    league.leagueType,
    league.totalRosters != null ? countLabel(league.totalRosters, "team") : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="space-y-2">
      <div className="rounded-lg border border-(--border) px-3 py-2.5">
        <p className="text-sm font-semibold text-(--text-primary)">{league.name}</p>
        {meta ? <p className="mt-0.5 text-xs text-(--text-secondary)">{meta}</p> : null}
      </div>
      <nav aria-label="League sections" className="flex flex-col gap-0.5">
        {getLeagueNavLinks().map((link) => {
          const href = leagueNavHref(base, link);
          const selected = isLeagueNavPathActive(pathname, href, link.end);
          const related = isLeagueNavPathRelated(pathname, base, link);
          return (
            <NavLink
              key={link.to}
              to={href}
              end={link.end}
              onClick={onNavigate}
              className={cn(
                "min-h-touch flex items-center rounded-md px-3 text-sm",
                selected
                  ? "bg-(--accent-soft) font-medium text-(--accent)"
                  : related
                    ? "text-(--accent)"
                    : "text-(--text-primary) hover:bg-(--surface-elevated)",
              )}
              aria-current={selected ? "page" : undefined}
            >
              {link.label}
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
