import { useEffect, useState } from "react";
import type { DirectoryManagerCard } from "../../../shared/api/overview";
import type { H2hBoardResponse, H2hBoardRow, H2hBoardSort } from "../../../shared/api/h2h";
import { fetchH2hBoard, H2hApiError } from "../../lib/api/h2h";
import { countLabel } from "../../lib/format/count";
import { managerSubtitle, managerTitle } from "../../lib/format/managerIdentity";
import { initials } from "../../lib/format/managerLabel";
import { formatRecord } from "../../lib/format/record";
import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";
import { EmptyState } from "../ui/EmptyState";
import { ErrorState } from "../ui/ErrorState";
import { FilterBar } from "../ui/FilterBar";
import { LoadingState } from "../ui/LoadingState";
import { Select, type SelectOption } from "../ui/Select";

const SORT_OPTIONS: Array<{ value: H2hBoardSort; label: string }> = [
  { value: "strongest_rivalry", label: "Strongest rivalry" },
  { value: "closest_record", label: "Closest record" },
  { value: "most_meetings", label: "Most meetings" },
  { value: "most_playoff_meetings", label: "Most playoff meetings" },
  { value: "largest_advantage", label: "Largest advantage" },
];

export function H2hBoardPanel({
  leagueId,
  managerOptions,
  cards,
  focusId,
  sort,
  onFocusChange,
  onSortChange,
  onSelectOpponent,
}: {
  leagueId: string;
  managerOptions: SelectOption[];
  cards: Map<string, DirectoryManagerCard>;
  focusId: string;
  sort: H2hBoardSort;
  onFocusChange: (value: string) => void;
  onSortChange: (value: H2hBoardSort) => void;
  onSelectOpponent: (opponentId: string) => void;
}) {
  const [data, setData] = useState<H2hBoardResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!focusId) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const board = await fetchH2hBoard(leagueId, focusId, sort);
        if (!cancelled) setData(board);
      } catch (err) {
        if (!cancelled) {
          setData(null);
          setError(err instanceof H2hApiError ? err.message : "Could not load rivalry board.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [leagueId, focusId, sort]);

  return (
    <section className="space-y-4">
      <FilterBar status={data ? countLabel(data.rows.length, "opponent") : " "}>
        <Select
          label="Focus manager"
          className="w-full sm:w-56"
          value={focusId}
          onChange={onFocusChange}
          options={managerOptions}
        />
        <Select
          label="Sort"
          className="w-full sm:w-56"
          value={sort}
          onChange={(value) => onSortChange(value as H2hBoardSort)}
          options={SORT_OPTIONS}
        />
      </FilterBar>

      {loading ? <LoadingState label="Loading rivalry board" /> : null}
      {error ? <ErrorState title="Board failed" message={error} /> : null}

      {data && !loading ? (
        data.rows.length === 0 ? (
          <EmptyState title="No opponents" description="No H2H series for this manager." />
        ) : (
          <div className="space-y-8">
            <BoardGroup
              title="Current"
              rows={data.rows.filter((row) => membershipOf(row, cards) !== "former")}
              cards={cards}
              onSelectOpponent={onSelectOpponent}
            />
            <BoardGroup
              title="Alumni"
              rows={data.rows.filter((row) => membershipOf(row, cards) === "former")}
              cards={cards}
              onSelectOpponent={onSelectOpponent}
            />
          </div>
        )
      ) : null}
    </section>
  );
}

function membershipOf(
  row: H2hBoardRow,
  cards: Map<string, DirectoryManagerCard>,
): DirectoryManagerCard["membershipStatus"] {
  return (
    cards.get(row.opponent.managerId)?.membershipStatus ??
    row.opponent.membershipStatus
  );
}

function BoardGroup({
  title,
  rows,
  cards,
  onSelectOpponent,
}: {
  title: string;
  rows: H2hBoardRow[];
  cards: Map<string, DirectoryManagerCard>;
  onSelectOpponent: (opponentId: string) => void;
}) {
  if (rows.length === 0) return null;

  return (
    <section className="space-y-3">
      <h3 className="font-semibold text-(--text-primary)">
        {title} ({rows.length})
      </h3>
      <ul className="flex flex-col gap-2">
        {rows.map((row) => (
          <li key={row.opponent.managerId}>
            <BoardRow
              row={row}
              card={cards.get(row.opponent.managerId)}
              onSelect={() => onSelectOpponent(row.opponent.managerId)}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

function BoardRow({
  row,
  card,
  onSelect,
}: {
  row: H2hBoardRow;
  card: DirectoryManagerCard | undefined;
  onSelect: () => void;
}) {
  const title = managerTitle(row.opponent);
  const subtitle = managerSubtitle({
    ...row.opponent,
    teamName: card?.teamName,
  });
  const avatarUrl = card?.avatarUrl ?? null;

  return (
    <Card as="article" className="p-3 transition hover:border-(--accent) hover:shadow-glow sm:p-4">
      <button type="button" onClick={onSelect} className="flex w-full flex-col gap-3 text-left">
        <div className="flex items-center gap-3">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt=""
              className="size-10 shrink-0 rounded-full object-cover ring-1 ring-(--border) sm:size-12"
              width={48}
              height={48}
            />
          ) : (
            <div
              className="font-display flex size-10 shrink-0 items-center justify-center rounded-full bg-(--accent-soft) text-sm font-semibold text-(--accent) ring-1 ring-(--border) sm:size-12"
              aria-hidden
            >
              {initials(row.opponent.displayName, row.opponent.username)}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="font-display truncate text-base font-semibold text-(--text-primary)">
              {title}
            </p>
            {subtitle ? (
              <p className="truncate text-xs text-(--text-secondary) sm:text-sm">{subtitle}</p>
            ) : null}
          </div>
          <Badge tone={row.rivalry.qualifies ? "accent" : "neutral"}>{row.rivalry.label}</Badge>
        </div>
        <dl className="grid grid-cols-4 gap-2">
          <Stat label="H2H" value={formatRecord(row.wins, row.losses, row.ties)} />
          <Stat label="Meetings" value={String(row.meetings)} />
          <Stat label="Playoffs" value={formatRecord(row.playoffRecord)} />
          <Stat label="Streak" value={row.currentStreak ?? "—"} />
        </dl>
      </button>
    </Card>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-[0.65rem] font-semibold tracking-[0.12em] text-(--text-secondary) uppercase">
        {label}
      </dt>
      <dd className="font-mono text-sm font-semibold tabular-nums text-(--text-primary)">{value}</dd>
    </div>
  );
}
