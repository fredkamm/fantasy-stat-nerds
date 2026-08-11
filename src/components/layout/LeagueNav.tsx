import { NavLink } from "react-router";
import { cn } from "../../lib/cn";
import { leagueNavLinks } from "./leagueNavLinks";

type LeagueNavProps = {
  leagueId: string;
};

export function LeagueNav({ leagueId }: LeagueNavProps) {
  const base = `/leagues/${leagueId}`;

  return (
    <nav aria-label="League sections" className="mb-6 hidden md:block">
      <ul className="flex flex-wrap gap-1 border-b border-(--border)">
        {leagueNavLinks.map((link) => (
          <li key={link.to}>
            <NavLink
              to={link.to === "." ? base : `${base}/${link.to}`}
              end={link.end}
              className={({ isActive }) =>
                cn(
                  "inline-flex min-h-touch items-center px-3 text-sm font-medium",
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
