import { Link } from "react-router";
import type { SeasonListItem } from "../../../../shared/api/seasons";
import { formatLeagueStatus } from "../../../../shared/sleeper/display";
import { cn } from "../../../lib/cn";
import { monoWide } from "./seasonChrome";

export function SeasonHero({
  leagueId,
  season,
}: {
  leagueId: string;
  season: SeasonListItem;
}) {
  const year = season.season ?? season.leagueSeasonId;
  const live = season.status === "in_season";
  const status = formatLeagueStatus(season.status);
  const counts = [
    season.leagueSize != null ? `${season.leagueSize} teams` : null,
    season.playoffSize != null ? `${season.playoffSize} playoff teams` : null,
  ]
    .filter((part): part is string => Boolean(part))
    .join(" · ");

  return (
    <header>
      <Link
        to={`/leagues/${leagueId}/seasons`}
        className="text-sm font-medium text-(--accent)"
      >
        ← All seasons
      </Link>
      <div className="mt-4.5 grid grid-cols-[84px_minmax(0,1fr)] items-center gap-x-4 min-[900px]:grid-cols-[96px_minmax(0,1fr)] min-[900px]:gap-x-6">
        <h2
          className={cn(
            "font-display text-[30px] leading-none font-bold tracking-[-0.04em] tabular-nums min-[900px]:text-[34px]",
            live ? "text-(--accent)" : "text-(--text-primary)",
          )}
        >
          {year}
        </h2>
        <div className="flex min-w-0 flex-col gap-1.5">
          {status ? (
            <p
              className={cn(
                monoWide,
                live ? "text-(--accent)" : "text-(--text-secondary)",
              )}
            >
              {status}
            </p>
          ) : null}
          {counts ? <p className="text-sm text-(--text-secondary)">{counts}</p> : null}
        </div>
      </div>
    </header>
  );
}
