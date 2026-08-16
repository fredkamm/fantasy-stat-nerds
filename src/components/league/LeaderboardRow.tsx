import { cn } from "../../lib/cn";
import { ManagerName } from "./ManagerName";

export function LeaderboardRow({
  rank,
  leagueId,
  managerId,
  displayName,
  username,
  value,
  display,
  valueClass,
  valueLabel,
  detail,
}: {
  rank: number;
  leagueId: string;
  managerId: string;
  displayName: string | null;
  username: string | null;
  value: number;
  display?: string;
  valueClass: string;
  valueLabel?: string;
  detail?: string;
}) {
  return (
    <li className="flex items-start gap-3 py-3">
      <span className="w-5 shrink-0 pt-0.5 text-right font-stat text-xs text-(--text-secondary)">
        {rank}
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-medium wrap-break-word text-(--text-primary)">
          <ManagerName
            leagueId={leagueId}
            managerId={managerId}
            displayName={displayName}
            username={username}
          />
        </p>
        {detail ? <p className="mt-0.5 text-xs text-(--text-secondary)">{detail}</p> : null}
      </div>
      <div className="shrink-0 pt-0.5 text-right">
        <p className={cn("font-display text-xl font-semibold tabular-nums leading-none", valueClass)}>
          {display ?? value}
        </p>
        {valueLabel ? (
          <p className="mt-1 text-xs text-(--text-secondary)">{valueLabel}</p>
        ) : null}
      </div>
    </li>
  );
}
