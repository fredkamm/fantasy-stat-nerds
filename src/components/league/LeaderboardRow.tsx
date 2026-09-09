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
  dense = false,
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
  dense?: boolean;
}) {
  return (
    <li className={cn("flex items-start gap-3", dense ? "py-2" : "py-3")}>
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
        {detail && !dense ? (
          <p className="mt-0.5 text-xs text-(--text-secondary)">{detail}</p>
        ) : null}
      </div>
      <div className="shrink-0 pt-0.5 text-right">
        <p
          className={cn(
            "font-display font-semibold tabular-nums leading-none",
            dense ? "text-base" : "text-xl",
            valueClass,
          )}
        >
          {display ?? value}
        </p>
        {valueLabel && !dense ? (
          <p className="mt-1 text-xs text-(--text-secondary)">{valueLabel}</p>
        ) : null}
      </div>
    </li>
  );
}
