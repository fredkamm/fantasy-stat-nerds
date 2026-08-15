import type { LucideIcon } from "lucide-react";
import type { FinishLeaderboardEntry } from "../../../shared/api/overview";
import { cn } from "../../lib/cn";
import { Card } from "../ui/Card";
import { IconWell, type IconTone } from "./IconWell";
import { LeaderboardEmpty } from "./LeaderboardEmpty";
import { ManagerName } from "./ManagerName";

export function FinishLeaderboard({
  title,
  icon,
  iconTone,
  valueTone,
  entries,
  empty,
  leagueId,
  valueNoun,
  valueNounPlural,
}: {
  title: string;
  icon: LucideIcon;
  iconTone: IconTone;
  valueTone: IconTone;
  entries: FinishLeaderboardEntry[];
  empty: string;
  leagueId: string;
  valueNoun: string;
  valueNounPlural?: string;
}) {
  const ranked = entries.filter((entry) => entry.value > 0);
  const valueClass: Record<IconTone, string> = {
    accent: "text-(--accent)",
    warning: "text-(--warning)",
    neutral: "text-(--text-primary)",
    info: "text-(--info)",
  };

  return (
    <Card className="flex h-leaderboard flex-col gap-4 sm:p-5">
      <div className="flex shrink-0 items-center gap-3">
        <IconWell icon={icon} tone={iconTone} />
        <h3 className="font-display text-lg font-semibold text-(--text-primary)">{title}</h3>
      </div>
      {ranked.length === 0 ? (
        <LeaderboardEmpty title={empty} />
      ) : (
        <ol className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain pr-1">
          {ranked.map((entry, index) => (
            <li
              key={entry.managerId}
              className="flex items-center justify-between gap-3 rounded-md bg-(--surface-elevated) px-3 py-2.5"
            >
              <p className="min-w-0 truncate font-medium text-(--text-primary)">
                <span className="mr-2 font-mono text-xs text-(--text-secondary)">
                  {index + 1}.
                </span>
                <ManagerName
                  leagueId={leagueId}
                  managerId={entry.managerId}
                  displayName={entry.displayName}
                  username={entry.username}
                />
              </p>
              <div className="shrink-0 text-right">
                <p
                  className={cn(
                    "font-display text-xl font-semibold tabular-nums",
                    valueClass[valueTone],
                  )}
                >
                  {entry.value}
                  <span className="ml-1 text-xs font-medium tracking-wide uppercase opacity-80">
                    {entry.value === 1 ? valueNoun : (valueNounPlural ?? `${valueNoun}s`)}
                  </span>
                </p>
                {entry.seasons.length > 0 ? (
                  <p className="text-xs text-(--text-secondary)">{entry.seasons.join(", ")}</p>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}
