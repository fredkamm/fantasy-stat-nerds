import { useEffect, useState } from "react";
import type { H2hBoardResponse, H2hBoardSort, H2hManagerOption } from "../../../shared/api/h2h";
import { fetchH2hBoard, H2hApiError } from "../../lib/api/h2h";
import { managerLabel } from "../../lib/format/managerLabel";
import { formatRecord } from "../../lib/format/record";
import { Badge } from "../ui/Badge";
import { EmptyState } from "../ui/EmptyState";
import { ErrorState } from "../ui/ErrorState";
import { LoadingState } from "../ui/LoadingState";
import { SectionHeader } from "../ui/SectionHeader";
import { Select } from "../ui/Select";

export function H2hBoardPanel({
  leagueId,
  managers,
  focusId,
  sort,
  onFocusChange,
  onSortChange,
  onSelectOpponent,
}: {
  leagueId: string;
  managers: H2hManagerOption[];
  focusId: string;
  sort: H2hBoardSort;
  onFocusChange: (value: string) => void;
  onSortChange: (value: string) => void;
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
      <SectionHeader title="Rivalry board" description="Regular-season H2H" />
      <div className="grid gap-3 sm:grid-cols-2">
        <Select
          label="Focus manager"
          value={focusId}
          onChange={(event) => onFocusChange(event.target.value)}
          options={managers.map((m) => ({
            value: m.managerId,
            label: managerLabel(m),
          }))}
        />
        <Select
          label="Sort"
          value={sort}
          onChange={(event) => onSortChange(event.target.value)}
          options={[
            { value: "strongest_rivalry", label: "Strongest rivalry" },
            { value: "closest_record", label: "Closest record" },
            { value: "most_meetings", label: "Most meetings" },
            { value: "most_playoff_meetings", label: "Most playoff meetings" },
            { value: "largest_advantage", label: "Largest advantage" },
          ]}
        />
      </div>

      {loading ? <LoadingState label="Loading rivalry board" /> : null}
      {error ? <ErrorState title="Board failed" message={error} /> : null}

      {data && !loading ? (
        data.rows.length === 0 ? (
          <EmptyState title="No opponents" description="No H2H series for this manager." />
        ) : (
          <ul className="space-y-2">
            {data.rows.map((row) => (
              <li key={row.opponent.managerId}>
                <button
                  type="button"
                  onClick={() => onSelectOpponent(row.opponent.managerId)}
                  className="w-full rounded-md border border-(--border) bg-(--surface) px-4 py-3 text-left hover:bg-(--surface-elevated)"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium">{managerLabel(row.opponent)}</span>
                    <Badge tone={row.rivalry.qualifies ? "accent" : "neutral"}>
                      {row.rivalry.label}
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm text-(--text-secondary)">
                    {formatRecord(row.wins, row.losses, row.ties)} H2H · {row.meetings}{" "}
                    games · playoffs{" "}
                    {formatRecord(
                      row.playoffRecord.wins,
                      row.playoffRecord.losses,
                      row.playoffRecord.ties,
                    )}{" "}
                    · streak {row.currentStreak ?? "—"} · score{" "}
                    {row.rivalry.weightedScore.toFixed(2)}
                  </p>
                </button>
              </li>
            ))}
          </ul>
        )
      ) : null}
    </section>
  );
}
