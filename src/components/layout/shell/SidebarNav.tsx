import { NavLink, useLocation } from "react-router";
import { cn } from "../../../lib/cn";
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
  const onTools = isToolsNavActive(pathname);
  const lineupActive =
    pathname === "/tools/lineup" || pathname.startsWith("/tools/lineup/");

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

      <nav
        aria-label="Tools"
        className="mt-2 flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto px-3"
      >
        <NavLink
          to="/tools/lineup"
          onClick={onNavigate}
          className="min-h-touch flex items-center justify-between rounded-md px-3 text-sm"
        >
          <span
            className={
              lineupActive ? "font-medium text-(--accent)" : "text-(--text-primary)"
            }
          >
            Lineup
          </span>
          <span className="text-[0.65rem] font-semibold tracking-wide text-(--warning)">
            PRO
          </span>
        </NavLink>
        {SOON_TOOLS.map((tool) => (
          <button
            key={tool.id}
            type="button"
            disabled
            className="min-h-touch flex items-center justify-between rounded-md px-3 text-left text-sm text-(--text-secondary)"
          >
            {tool.label}
            <span className="text-[0.65rem] font-semibold tracking-wide">SOON</span>
          </button>
        ))}
      </nav>

      <div className="mt-auto p-3">
        <div className="rounded-lg border border-(--border) bg-(--background) p-3">
          <p className="text-sm font-semibold text-(--text-primary)">Not signed in</p>
          <p className="mt-1 text-sm leading-snug text-(--text-secondary)">
            Sign in to save leagues and unlock Pro tools.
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
