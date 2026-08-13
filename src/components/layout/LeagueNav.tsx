import { NavLink } from "react-router";
import {
  segmentedTabListClassName,
  segmentedTabTriggerClassName,
} from "../ui/segmentedTabs";
import { getLeagueNavLinks } from "./leagueNavLinks";

type LeagueNavProps = {
  leagueId: string;
};

export function LeagueNav({ leagueId }: LeagueNavProps) {
  const base = `/leagues/${leagueId}`;
  const links = getLeagueNavLinks();

  return (
    <nav aria-label="League sections" className="mb-6 max-w-full overflow-x-auto">
      <ul className={segmentedTabListClassName}>
        {links.map((link) => (
          <li key={link.to} className="shrink-0">
            <NavLink
              to={link.to === "." ? base : `${base}/${link.to}`}
              end={link.end}
              className={({ isActive }) => segmentedTabTriggerClassName(isActive)}
            >
              {link.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
