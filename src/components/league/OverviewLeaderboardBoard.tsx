import { LeaderboardRow } from "./LeaderboardRow";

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
  scopeLabel?: string;
  empty: string;
  rows: OverviewBoardRow[];
  valueNoun?: string;
  valueNounPlural?: string;
};

type OverviewLeaderboardBoardProps = {
  boards: OverviewBoardSpec[];
  leagueId: string;
  closer?: { label: string; detail: string } | null;
};

export function OverviewLeaderboardBoard({
  boards,
  leagueId,
  closer = null,
}: OverviewLeaderboardBoardProps) {
  return (
    <div>
      {boards.map((board) => (
        <section key={board.id}>
          <div className="flex items-baseline justify-between pt-[22px] pb-2">
            <h3 className="text-base font-bold text-(--text-primary)">{board.title}</h3>
            <span className="text-[12.5px] text-[#76879b]">
              {board.scopeLabel ?? "All-time"}
            </span>
          </div>
          {board.rows.length === 0 ? (
            <p className="text-sm text-(--text-secondary)">{board.empty}</p>
          ) : (
            <ol>
              {board.rows.map((row, index) => (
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
        </section>
      ))}
      {closer ? (
        <div className="flex items-center justify-between border-y border-[#1c2633] py-5">
          <span className="text-base font-bold text-(--text-primary)">
            {closer.label}
          </span>
          <span className="text-[13.5px] text-(--text-secondary)">{closer.detail}</span>
        </div>
      ) : null}
    </div>
  );
}

function nounFor(value: number, noun?: string, plural?: string): string | undefined {
  if (!noun) return undefined;
  return value === 1 ? noun : (plural ?? `${noun}s`);
}
