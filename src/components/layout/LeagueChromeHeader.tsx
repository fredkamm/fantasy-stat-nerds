import { useState } from "react";
import type { LeagueChrome } from "./shell/leagueChrome";
import { leagueInitials, leagueMetaLine } from "./leagueIdentity";

export function LeagueChromeHeader({ league }: { league: LeagueChrome }) {
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = Boolean(league.avatarUrl) && !imageFailed;
  const meta = leagueMetaLine(league);

  return (
    <div className="flex min-w-0 flex-1 items-center gap-2.5">
      {showImage ? (
        <img
          src={league.avatarUrl ?? undefined}
          alt=""
          width={30}
          height={30}
          className="size-[30px] shrink-0 rounded-[8px] object-cover"
          onError={() => setImageFailed(true)}
        />
      ) : (
        <span
          aria-hidden
          className="inline-flex size-[30px] shrink-0 items-center justify-center rounded-[8px] bg-(--surface-elevated) text-[11px] font-bold text-(--text-secondary)"
        >
          {leagueInitials(league.name)}
        </span>
      )}
      <div className="min-w-0">
        <p className="truncate text-[15px] leading-tight font-extrabold text-(--text-primary)">
          {league.name}
        </p>
        {meta ? (
          <p className="truncate text-[11px] leading-tight text-(--text-secondary)">
            {meta}
          </p>
        ) : null}
      </div>
    </div>
  );
}
