import { useState } from "react";
import { cn } from "../../lib/cn";
import { LeaderboardRow } from "./LeaderboardRow";
import type { HistoryBoardRow } from "./overviewBoardRows";

type OverviewBoardRow = {
  managerId: string;
  displayName: string | null;
  username: string | null;
  value: number;
  display?: string;
  detail?: string;
};

export type OverviewBoardSpec = {
  id: string;
  title: string;
  empty: string;
  rows: OverviewBoardRow[];
  historyRows?: HistoryBoardRow[];
  valueNoun?: string;
  valueNounPlural?: string;
};

type OverviewLeaderboardBoardProps = {
  board: OverviewBoardSpec;
  leagueId: string;
};

export function OverviewLeaderboardBoard({
  board,
  leagueId,
}: OverviewLeaderboardBoardProps) {
  const [expanded, setExpanded] = useState(false);
  const history = board.historyRows;
  const total = history ? history.length : board.rows.length;
  const visible = Math.ceil(total / 2);
  const canToggle = total > visible;
  const limit = expanded ? total : visible;

  return (
    <section className="mt-5">
      {total === 0 ? (
        <p className="text-sm text-(--text-secondary)">{board.empty}</p>
      ) : history ? (
        <ol>
          {history.slice(0, limit).map((row, index) => (
            <HistoryRow
              key={`${row.season ?? "season"}-${index}`}
              row={row}
              first={index === 0}
            />
          ))}
        </ol>
      ) : (
        <ol className="[&>li:first-child]:border-t-0">
          {board.rows.slice(0, limit).map((row, index) => (
            <LeaderboardRow
              key={`${row.managerId}-${index}-${row.detail ?? ""}`}
              rank={index + 1}
              leagueId={leagueId}
              managerId={row.managerId}
              displayName={row.displayName}
              username={row.username}
              value={row.value}
              display={row.display}
              valueLabel={nounFor(row.value, board.valueNoun, board.valueNounPlural)}
              detail={row.detail}
              lead={index === 0}
            />
          ))}
        </ol>
      )}
      {canToggle ? (
        <button
          type="button"
          className="mt-4 text-[15px] font-semibold text-(--accent)"
          onClick={() => setExpanded((open) => !open)}
        >
          {expanded ? "Show less" : `Show all ${total}`}
        </button>
      ) : null}
    </section>
  );
}

function HistoryRow({ row, first }: { row: HistoryBoardRow; first: boolean }) {
  return (
    <li
      className={cn(
        "flex items-center gap-4 py-4",
        first ? "" : "border-t border-[#1c2633]",
      )}
    >
      <span
        className={cn(
          "font-display w-[4.2rem] shrink-0 text-right text-[28px] leading-none font-semibold tracking-[-0.03em] min-[900px]:text-[32px]",
          row.latest ? "text-[#f2c14e]" : "text-(--text-primary)",
        )}
      >
        {row.season ?? "—"}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[17px] font-semibold text-(--text-primary)">
          {row.championName ?? "—"}
        </span>
        {row.runnerUpName ? (
          <span className="mt-[3px] block text-[13px] text-[#76879b]">
            Runner-up {row.runnerUpName}
          </span>
        ) : null}
      </span>
      {row.record ? (
        <span className="font-display text-[26px] leading-none font-bold text-(--text-primary)">
          {row.record}
        </span>
      ) : null}
    </li>
  );
}

function nounFor(value: number, noun?: string, plural?: string): string | undefined {
  if (!noun) return undefined;
  return value === 1 ? noun : (plural ?? `${noun}s`);
}
