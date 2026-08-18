import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import type { DirectoryManagerCard } from "../../../shared/api/overview";
import type { H2hBoardResponse, H2hBoardRow, H2hBoardSort } from "../../../shared/api/h2h";
import { fetchH2hBoard, H2hApiError } from "../../lib/api/h2h";
import { countLabel } from "../../lib/format/count";
import { managerSubtitle, managerTitle } from "../../lib/format/managerIdentity";
import { formatRecord } from "../../lib/format/record";
import { versusSideFromCard } from "../../lib/h2h/versusSideFromCard";
import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";
import { interactiveCardClassName } from "../ui/interactiveCard";
import { EmptyState } from "../ui/EmptyState";
import { ErrorState } from "../ui/ErrorState";
import { LoadingState } from "../ui/LoadingState";
import { Select, type SelectOption } from "../ui/Select";
import { ManagerCardHeader } from "./ManagerCardHeader";
import { ManagerPicker } from "./ManagerPicker";
import { ManagerStatRail } from "./ManagerStatRail";
import { MembershipSection } from "./MembershipSection";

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

  const focus = versusSideFromCard(focusId, cards);
  const identityLine = focus ? managerSubtitle(focus) : null;
  const countLine = data ? countLabel(data.rows.length, "opponent") : null;
  const pickerSubtitle = [identityLine, countLine].filter(Boolean).join(" · ") || null;
  const sortLabel = SORT_OPTIONS.find((option) => option.value === sort)?.label ?? "Sort";

  return (
    <section className="space-y-4">
      <div className="flex items-start gap-2 sm:gap-3">
        <ManagerPicker
          id="board-focus"
          label="Focus manager"
          className="min-w-0 flex-1 basis-48"
          manager={focus}
          value={focusId}
          options={managerOptions}
          onChange={onFocusChange}
          subtitle={pickerSubtitle}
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
          triggerClassName="justify-end px-2 py-1"
        >
          <span className="flex flex-col items-end gap-0.5">
            <span className="text-[0.65rem] font-semibold tracking-wide text-(--text-secondary) uppercase">
              Sort
            </span>
            <span className="flex max-w-38 items-center gap-1 text-sm font-medium text-(--text-primary) sm:max-w-none">
              <span className="truncate">{sortLabel}</span>
              <ChevronDown aria-hidden className="size-4 shrink-0 text-(--text-secondary)" />
            </span>
          </span>
        </Select>
      </div>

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
  return (
    <MembershipSection title={title} count={rows.length}>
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
    </MembershipSection>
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

  return (
    <Card as="article" padded={false} className={interactiveCardClassName}>
      <button type="button" onClick={onSelect} className="flex w-full flex-col gap-3 text-left">
        <ManagerCardHeader
          avatarUrl={card?.avatarUrl}
          displayName={row.opponent.displayName}
          username={row.opponent.username}
          title={title}
          subtitle={managerSubtitle({ ...row.opponent, teamName: card?.teamName })}
          heading={false}
          trailing={
            <Badge tone={row.rivalry.qualifies ? "accent" : "neutral"}>{row.rivalry.label}</Badge>
          }
        />
        <ManagerStatRail
          items={[
            { label: "H2H", value: formatRecord(row.wins, row.losses, row.ties) },
            { label: "Meetings", value: row.meetings },
            { label: "Playoffs", value: formatRecord(row.playoffRecord) },
            { label: "Streak", value: row.currentStreak ?? "—" },
          ]}
        />
      </button>
    </Card>
  );
}
