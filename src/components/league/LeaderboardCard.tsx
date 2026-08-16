import type { LucideIcon } from "lucide-react";
import { managerLabel } from "../../lib/format/managerLabel";
import { CollapsibleCard } from "../ui/CollapsibleCard";
import type { IconTone } from "../ui/IconWell";
import { LeaderboardEmpty } from "./LeaderboardEmpty";
import { LeaderboardRow } from "./LeaderboardRow";

export type LeaderboardCardRow = {
  managerId: string;
  displayName: string | null;
  username: string | null;
  value: number;
  /** Shown instead of the raw rank value (e.g. H2H W-L-T). */
  display?: string;
  detail?: string;
};

export function LeaderboardCard({
  id,
  title,
  icon,
  iconTone = "neutral",
  open,
  onToggle,
  empty,
  rows,
  leagueId,
  valueClass,
  valueNoun,
  valueNounPlural,
}: {
  id: string;
  title: string;
  icon: LucideIcon;
  iconTone?: IconTone;
  open: boolean;
  onToggle: () => void;
  empty: string;
  rows: LeaderboardCardRow[];
  leagueId: string;
  valueClass: string;
  valueNoun?: string;
  valueNounPlural?: string;
}) {
  const leader = rows[0];
  const preview = leader
    ? `${managerLabel(leader)} · ${leader.display ?? `${leader.value}${nounSuffix(leader.value, valueNoun, valueNounPlural)}`}`
    : empty;

  return (
    <CollapsibleCard
      id={id}
      title={title}
      icon={icon}
      iconTone={iconTone}
      open={open}
      onToggle={onToggle}
      preview={preview}
    >
      {rows.length === 0 ? (
        <div className="pt-4">
          <LeaderboardEmpty title={empty} />
        </div>
      ) : (
        <ol className="divide-y divide-(--border)">
          {rows.map((row, index) => (
            <LeaderboardRow
              key={`${row.managerId}-${index}-${row.detail ?? ""}`}
              rank={index + 1}
              leagueId={leagueId}
              managerId={row.managerId}
              displayName={row.displayName}
              username={row.username}
              value={row.value}
              display={row.display}
              valueClass={valueClass}
              valueLabel={nounFor(row.value, valueNoun, valueNounPlural)}
              detail={row.detail}
            />
          ))}
        </ol>
      )}
    </CollapsibleCard>
  );
}

function nounFor(value: number, noun?: string, plural?: string): string | undefined {
  if (!noun) return undefined;
  return value === 1 ? noun : (plural ?? `${noun}s`);
}

function nounSuffix(value: number, noun?: string, plural?: string): string {
  const label = nounFor(value, noun, plural);
  return label ? ` ${label}` : "";
}
