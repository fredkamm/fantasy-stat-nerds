import { ChevronDown, type LucideIcon } from "lucide-react";
import { cn } from "../../lib/cn";
import { managerLabel } from "../../lib/format/managerLabel";
import { Card } from "../ui/Card";
import { IconWell, type IconTone } from "./IconWell";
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
  const panelId = `${id}-panel`;
  const leader = rows[0];
  const preview = leader
    ? `${managerLabel(leader)} · ${leader.display ?? `${leader.value}${nounSuffix(leader.value, valueNoun, valueNounPlural)}`}`
    : empty;

  return (
    <Card padded={false} className="overflow-hidden">
      <h3 className="m-0">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
          className="flex min-h-touch w-full items-center gap-3 px-4 py-3 text-left sm:px-5"
        >
          <IconWell icon={icon} tone={iconTone} />
          <span className="min-w-0 flex-1">
            <span className="font-display block text-lg font-semibold text-(--text-primary)">
              {title}
            </span>
            {!open ? (
              <span className="mt-0.5 block truncate text-sm text-(--text-secondary)">
                {preview}
              </span>
            ) : null}
          </span>
          <ChevronDown
            aria-hidden
            className={cn(
              "size-5 shrink-0 text-(--text-secondary) transition-transform",
              open && "rotate-180",
            )}
          />
        </button>
      </h3>
      {open ? (
        <div id={panelId} className="border-t border-(--border) px-4 pb-4 sm:px-5 sm:pb-5">
          {rows.length === 0 ? (
            <div className="pt-4">
              <LeaderboardEmpty title={empty} />
            </div>
          ) : (
            <ol className="divide-y divide-(--border)">
              {rows.map((row, index) => (
                <LeaderboardRow
                  key={row.managerId}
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
        </div>
      ) : null}
    </Card>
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
