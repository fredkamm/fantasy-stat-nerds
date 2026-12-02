import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import type { DirectoryManagerCard } from "../../../shared/api/overview";
import type {
  H2hBoardResponse,
  H2hBoardRow,
  H2hBoardSort,
  RivalryLabelDto,
} from "../../../shared/api/h2h";
import { cn } from "../../lib/cn";
import { fetchH2hBoard, H2hApiError } from "../../lib/api/h2h";
import { startPageRequest } from "../../lib/pageLoad";
import { countLabel } from "../../lib/format/count";
import { managerTitle } from "../../lib/format/managerIdentity";
import { versusSideFromCard } from "../../lib/h2h/versusSideFromCard";
import { EmptyState } from "../ui/EmptyState";
import { ErrorState } from "../ui/ErrorState";
import { LoadingState } from "../ui/LoadingState";
import { Select, type SelectOption } from "../ui/Select";
import { ManagerAvatar } from "./ManagerAvatar";
import { ManagerPicker, PickerCaret } from "./ManagerPicker";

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
  const [showAlumni, setShowAlumni] = useState(false);

  useEffect(() => {
    if (!focusId) return;
    let cancelled = false;
    async function load() {
      const finish = startPageRequest();
      setLoading(true);
      setError(null);
      try {
        const board = await fetchH2hBoard(leagueId, focusId, sort);
        if (!cancelled) setData(board);
      } catch (err) {
        if (!cancelled) {
          setData(null);
          setError(
            err instanceof H2hApiError ? err.message : "Could not load rivalry board.",
          );
        }
      } finally {
        finish();
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [leagueId, focusId, sort]);

  const focus = versusSideFromCard(focusId, cards);
  const countLine = data ? countLabel(data.rows.length, "opponent") : null;
  const sortLabel = SORT_OPTIONS.find((option) => option.value === sort)?.label ?? "Sort";

  return (
    <section>
      <div className="mb-1 flex items-start justify-between gap-4 border-b border-(--border) pb-4.5">
        <ManagerPicker
          id="board-focus"
          label="Focus manager"
          className="min-w-0 flex-1"
          layout="row"
          avatarSize="identity"
          manager={focus}
          value={focusId}
          options={managerOptions}
          onChange={onFocusChange}
          subtitle={countLine}
        />
        <Select
          id="board-sort"
          label="Sort"
          labelHidden
          className="w-auto shrink-0"
          menuAlign="end"
          value={sort}
          onChange={(value) => onSortChange(value as H2hBoardSort)}
          options={SORT_OPTIONS}
          triggerClassName="min-h-0! w-auto justify-end bg-transparent! p-0! pt-0.5 hover:bg-transparent!"
        >
          <span className="flex flex-col items-end">
            <span className="font-['JetBrains_Mono',ui-monospace,monospace] text-[10.5px] tracking-[0.14em] text-[#76879b] uppercase">
              Sort
            </span>
            <span className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-(--text-primary)">
              <span className="max-w-38 truncate sm:max-w-none">{sortLabel}</span>
              <PickerCaret />
            </span>
          </span>
        </Select>
      </div>

      {loading ? <LoadingState label="Loading rivalry board" /> : null}
      {error ? <ErrorState title="Board failed" message={error} /> : null}

      {data && !loading ? (
        data.rows.length === 0 ? (
          <EmptyState
            title="No opponents"
            description="No H2H series for this manager."
          />
        ) : (
          <div>
            <BoardList
              rows={data.rows.filter((row) => membershipOf(row, cards) !== "former")}
              cards={cards}
              onSelectOpponent={onSelectOpponent}
            />
            <AlumniBoardGroup
              rows={data.rows.filter((row) => membershipOf(row, cards) === "former")}
              cards={cards}
              open={showAlumni}
              onToggle={() => setShowAlumni((value) => !value)}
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
    cards.get(row.opponent.managerId)?.membershipStatus ?? row.opponent.membershipStatus
  );
}

function BoardList({
  rows,
  cards,
  onSelectOpponent,
}: {
  rows: H2hBoardRow[];
  cards: Map<string, DirectoryManagerCard>;
  onSelectOpponent: (opponentId: string) => void;
}) {
  if (rows.length === 0) return null;

  return (
    <ul>
      {rows.map((row, index) => (
        <li key={row.opponent.managerId}>
          <BoardRow
            row={row}
            rank={index + 1}
            card={cards.get(row.opponent.managerId)}
            onSelect={() => onSelectOpponent(row.opponent.managerId)}
          />
        </li>
      ))}
    </ul>
  );
}

function AlumniBoardGroup({
  rows,
  cards,
  open,
  onToggle,
  onSelectOpponent,
}: {
  rows: H2hBoardRow[];
  cards: Map<string, DirectoryManagerCard>;
  open: boolean;
  onToggle: () => void;
  onSelectOpponent: (opponentId: string) => void;
}) {
  if (rows.length === 0) return null;

  return (
    <section>
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="font-display mt-5.5 flex w-full items-center justify-between gap-2 py-2 text-left text-base font-bold tracking-[-0.02em] text-(--text-primary)"
      >
        <span>Alumni ({rows.length})</span>
        <ChevronDown
          aria-hidden
          className={cn(
            "size-4 shrink-0 text-(--text-secondary) transition-transform",
            open && "rotate-180",
          )}
        />
      </button>
      {open ? (
        <BoardList rows={rows} cards={cards} onSelectOpponent={onSelectOpponent} />
      ) : null}
    </section>
  );
}

function BoardRow({
  row,
  rank,
  card,
  onSelect,
}: {
  row: H2hBoardRow;
  rank: number;
  card: DirectoryManagerCard | undefined;
  onSelect: () => void;
}) {
  const title = managerTitle(row.opponent);
  const wins = row.wins + row.playoffRecord.wins;
  const losses = row.losses + row.playoffRecord.losses;
  const ties = row.ties + row.playoffRecord.ties;
  const meetings = row.meetings + row.playoffMeetings;
  const streak = row.currentStreak;
  const winning = streak?.startsWith("W") ?? false;

  return (
    <button
      type="button"
      onClick={onSelect}
      className="grid w-full grid-cols-[1.6rem_36px_minmax(0,1fr)] items-start gap-x-2.5 border-b border-[#1c2633] py-4 text-left min-[900px]:gap-x-4 min-[900px]:py-5"
    >
      <span className="pt-2.5 font-['JetBrains_Mono',ui-monospace,monospace] text-xs text-[#76879b]">
        {rank}
      </span>
      <ManagerAvatar
        url={card?.avatarUrl}
        displayName={row.opponent.displayName}
        username={row.opponent.username}
        size="board"
        className="mt-0.5"
      />
      <span className="min-w-0">
        <span className="flex items-baseline justify-between gap-2.5">
          <span className="font-display min-w-0 truncate text-base font-bold tracking-[-0.02em] text-(--text-primary)">
            {title}
          </span>
          <span
            className={cn(
              "shrink-0 text-xs font-semibold",
              rivalryClass(row.rivalry.label),
            )}
          >
            {row.rivalry.label}
          </span>
        </span>
        <span className="mt-1.25 block text-[13px] leading-[1.35] text-(--text-secondary) min-[900px]:whitespace-nowrap">
          {wl(wins, losses, ties)} h2h · {countLabel(meetings, "meeting")} ·{" "}
          {wl(row.playoffRecord.wins, row.playoffRecord.losses, row.playoffRecord.ties)}{" "}
          playoffs ·{" "}
          {winning ? (
            <span className="font-semibold text-(--accent)">{streak}</span>
          ) : (
            (streak ?? "—")
          )}
        </span>
      </span>
    </button>
  );
}

function wl(wins: number, losses: number, ties: number): string {
  if (ties > 0) return `${wins}-${losses}-${ties}`;
  return `${wins}-${losses}`;
}

function rivalryClass(label: RivalryLabelDto): string {
  if (label === "Strong Rivalry") return "text-(--accent)";
  if (label === "Rivalry") return "text-(--text-primary)";
  return "text-(--text-secondary)";
}
