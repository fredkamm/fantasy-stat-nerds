import { useState } from "react";
import { NavLink } from "react-router";
import { Menu } from "lucide-react";
import { cn } from "../../lib/cn";
import { useLeagueSummary } from "../../lib/league/useLeagueSummary";
import { IconButton } from "../ui/IconButton";
import { MobileDrawer } from "../ui/MobileDrawer";
import { getLeagueNavLinks } from "./leagueNavLinks";

type MobileLeagueNavProps = {
  leagueId: string;
};

export function MobileLeagueNav({ leagueId }: MobileLeagueNavProps) {
  const [open, setOpen] = useState(false);
  const { league } = useLeagueSummary();
  const base = `/leagues/${leagueId}`;
  const links = getLeagueNavLinks(league.season);

  return (
    <div className="mb-4 md:hidden">
      <IconButton label="Open league navigation" onClick={() => setOpen(true)}>
        <Menu className="size-5" aria-hidden />
      </IconButton>
      <MobileDrawer open={open} title="League pages" onClose={() => setOpen(false)}>
        <ul className="space-y-1">
          {links.map((link) => (
            <li key={link.to}>
              <NavLink
                to={link.to === "." ? base : `${base}/${link.to}`}
                end={link.end}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  cn(
                    "min-h-touch flex items-center rounded-md px-3 text-sm font-medium",
                    isActive
                      ? "bg-(--accent-soft) text-(--accent)"
                      : "text-(--text-primary) hover:bg-(--surface-elevated)",
                  )
                }
              >
                {link.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </MobileDrawer>
    </div>
  );
}
