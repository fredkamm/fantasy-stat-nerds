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
  valueLabel,
  detail,
  lead = false,
}: {
  rank: number;
  leagueId: string;
  managerId: string;
  displayName: string | null;
  username: string | null;
  value: number;
  display?: string;
  valueLabel?: string;
  detail?: string;
  lead?: boolean;
}) {
  return (
    <li className="flex items-center gap-4 border-t border-[#1c2633] py-4">
      <span
        className={cn(
          "font-display w-[30px] shrink-0 text-right text-[34px] leading-none font-semibold",
          lead ? "text-(--accent)" : "text-[#4a5a6d]",
        )}
      >
        {rank}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[17px] font-semibold text-(--text-primary)">
          <ManagerName
            leagueId={leagueId}
            managerId={managerId}
            displayName={displayName}
            username={username}
          />
        </span>
        {detail ? (
          <span className="mt-[3px] block text-[13px] text-[#76879b]">{detail}</span>
        ) : null}
      </span>
      <span
        className={cn(
          "font-display text-right text-[26px] leading-none font-bold",
          lead ? "text-(--accent)" : "text-(--text-primary)",
        )}
      >
        {display ?? value}
        {valueLabel ? (
          <span className="mt-1 block font-sans text-xs font-medium text-[#76879b]">
            {valueLabel}
          </span>
        ) : null}
      </span>
    </li>
  );
}
