import type { LeagueChrome } from "./shell/leagueChrome";
import { LeagueAvatar } from "./LeagueAvatar";
import { leagueMetaLine } from "./leagueIdentity";

export function LeagueChromeHeader({ league }: { league: LeagueChrome }) {
  const meta = leagueMetaLine(league);

  return (
    <div className="flex min-w-0 flex-1 items-center gap-2.5">
      <LeagueAvatar name={league.name} url={league.avatarUrl} size={30} />
      <div className="min-w-0">
        <h1 className="truncate text-[15px] leading-tight font-extrabold text-(--text-primary)">
          {league.name}
        </h1>
        {meta ? (
          <p className="truncate text-[11px] leading-tight text-(--text-secondary)">
            {meta}
          </p>
        ) : null}
      </div>
    </div>
  );
}
