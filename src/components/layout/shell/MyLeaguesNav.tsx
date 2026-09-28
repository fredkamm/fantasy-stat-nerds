import { NavLink } from "react-router";
import type { DiscoveryLeagueCard } from "../../../../shared/api/discovery";
import { cn } from "../../../lib/cn";
import { leagueInitials } from "../leagueIdentity";
import { pickSidebarLeagues } from "./myLeaguesNavItems";

export function MyLeaguesNav({
  leagues,
  currentLeagueId,
  onNavigate,
}: {
  leagues: DiscoveryLeagueCard[];
  currentLeagueId: string | null;
  onNavigate?: () => void;
}) {
  const { shown, moreCount } = pickSidebarLeagues(leagues, currentLeagueId);

  return (
    <div className="flex flex-col">
      {shown.map((league) => {
        const name = league.name?.trim() || "League";
        return (
          <NavLink
            key={league.leagueSeasonId}
            to={`/leagues/${league.leagueSeasonId}`}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                "min-h-touch flex items-center gap-2 rounded-md pr-3 pl-8 text-[12.5px] font-semibold",
                isActive
                  ? "bg-(--surface) text-(--text-primary)"
                  : "text-(--text-secondary) hover:bg-(--surface-elevated)",
              )
            }
          >
            {league.avatarUrl ? (
              <img
                src={league.avatarUrl}
                alt=""
                className="size-5 shrink-0 rounded-sm object-cover"
              />
            ) : (
              <span
                aria-hidden
                className="flex size-5 shrink-0 items-center justify-center rounded-sm bg-(--surface-elevated) text-[9px] font-bold text-(--text-secondary)"
              >
                {leagueInitials(name)}
              </span>
            )}
            <span className="truncate">{name}</span>
          </NavLink>
        );
      })}
      {moreCount > 0 ? (
        <NavLink
          to="/my-leagues"
          onClick={onNavigate}
          className="min-h-touch flex items-center pr-3 pl-8 text-xs text-(--text-secondary)"
        >
          +{moreCount} more
        </NavLink>
      ) : null}
    </div>
  );
}
