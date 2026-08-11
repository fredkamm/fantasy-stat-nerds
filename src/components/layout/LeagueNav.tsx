import { NavLink } from "react-router";
import { cn } from "../../lib/cn";
import { useLeagueSummary } from "../../lib/league/useLeagueSummary";
import { getLeagueNavLinks } from "./leagueNavLinks";

type LeagueNavProps = {
  leagueId: string;
};

export function LeagueNav({ leagueId }: LeagueNavProps) {
  const { league } = useLeagueSummary();
  const base = `/leagues/${leagueId}`;
  const links = getLeagueNavLinks(league.season);

  return (
    <nav aria-label="League sections" className="mb-6 hidden md:block">
      <ul className="flex flex-wrap gap-1 border-b border-(--border)">
        {links.map((link) => (
          <li key={link.to}>
            <NavLink
              to={link.to === "." ? base : `${base}/${link.to}`}
              end={link.end}
              className={({ isActive }) =>
                cn(
                  "min-h-touch inline-flex items-center px-3 text-sm font-medium",
                  isActive
                    ? "border-b-2 border-(--accent) text-(--text-primary)"
                    : "text-(--text-secondary) hover:text-(--text-primary)",
                )
              }
            >
              {link.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
