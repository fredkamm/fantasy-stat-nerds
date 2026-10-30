import { cn } from "../../lib/cn";
import { ManagerAvatar } from "./ManagerAvatar";
import { ManagerName } from "./ManagerName";

export function LeaderboardRow({
  rank,
  leagueId,
  managerId,
  displayName,
  username,
  avatarUrl,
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
  avatarUrl?: string | null;
  value: number;
  display?: string;
  valueClass: string;
  valueLabel?: string;
  detail?: string;
  dense?: boolean;
}) {
  return (
    <li className={cn("flex items-center gap-3", dense ? "py-2" : "py-3")}>
      <span className="font-stat w-5 shrink-0 text-right text-xs text-(--text-secondary)">
        {rank}
      </span>
      <ManagerAvatar
        url={avatarUrl}
        displayName={displayName}
        username={username}
        size={dense ? "xs" : "sm"}
      />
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
      <div className="shrink-0 text-right">
        <p
          className={cn(
            "font-display leading-none font-semibold tabular-nums",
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
