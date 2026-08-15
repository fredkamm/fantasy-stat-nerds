import type { LucideIcon } from "lucide-react";
import type { WinsLeaderboardEntry } from "../../../shared/api/overview";
import { cn } from "../../lib/cn";
import { Card } from "../ui/Card";
import { LeaderboardEmpty } from "./LeaderboardEmpty";
import { ManagerName } from "./ManagerName";

export function StatLeaderboard({
  title,
  entries,
  empty,
  emptyDescription,
  emptyIcon,
  leagueId,
  detail,
  valueClass,
}: {
  title: string;
  entries: WinsLeaderboardEntry[];
  empty: string;
  emptyDescription?: string;
  emptyIcon?: LucideIcon;
  leagueId: string;
  detail: (entry: WinsLeaderboardEntry) => string;
  valueClass: string;
}) {
  return (
    <Card className="flex h-leaderboard flex-col gap-4 sm:p-5">
      <h3 className="font-display shrink-0 text-lg font-semibold text-(--text-primary)">
        {title}
      </h3>
      {entries.length === 0 ? (
        <LeaderboardEmpty
          title={empty}
          description={emptyDescription}
          icon={emptyIcon}
        />
      ) : (
        <ol className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain pr-1">
          {entries.map((entry, index) => (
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
                <p className={cn("font-display text-lg font-semibold tabular-nums", valueClass)}>
                  {entry.value}
                </p>
                <p className="text-xs text-(--text-secondary)">{detail(entry)}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}
