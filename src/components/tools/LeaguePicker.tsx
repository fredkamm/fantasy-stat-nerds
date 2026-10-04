import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Select, type SelectOption } from "../ui/Select";

const ALL_SET_PREVIEW = 6;

type LeagueRow = {
  leagueId: string;
  name: string;
  status: string;
};

function defaultLeagueId(leagues: LeagueRow[], priority: readonly string[]): string {
  for (const status of priority) {
    const found = leagues.find((league) => league.status === status);
    if (found) return found.leagueId;
  }
  return leagues[0]?.leagueId ?? "";
}

export function LeaguePicker<T extends LeagueRow>({
  leagues,
  groups,
  priority,
  mark,
  leading,
  flat = false,
  onSelect,
  children,
}: {
  leagues: T[];
  groups: Array<{ status: string; title: string }>;
  priority: readonly string[];
  mark: (league: T) => ReactNode;
  leading?: (league: T) => ReactNode;
  /** Skip group headers. Lineup and Injuries keep the grouped list. */
  flat?: boolean;
  onSelect?: (leagueId: string) => void;
  children: (league: T) => ReactNode;
}) {
  const [leagueId, setLeagueId] = useState(() => defaultLeagueId(leagues, priority));
  const [showAllReady, setShowAllReady] = useState(false);
  const selected = leagues.find((league) => league.leagueId === leagueId) ?? leagues[0];

  useEffect(() => {
    if (selected?.leagueId) onSelect?.(selected.leagueId);
  }, [onSelect, selected?.leagueId]);

  const readyCount = leagues.filter((league) => league.status === "all_set").length;

  const options = useMemo(() => {
    const rows: Array<{ league: T; group: string }> = [];
    for (const group of groups) {
      const bucket = leagues.filter((league) => league.status === group.status);
      const visible =
        group.status === "all_set" && !showAllReady
          ? bucket.slice(0, ALL_SET_PREVIEW)
          : bucket;
      for (const league of visible) {
        rows.push({
          league,
          group: flat ? "" : `${group.title} · ${bucket.length}`,
        });
      }
    }
    return rows;
  }, [flat, groups, leagues, showAllReady]);

  if (!selected) return null;

  const selectOptions: SelectOption[] = options.map(({ league, group }) => ({
    value: league.leagueId,
    label: league.name,
    group,
    muted: league.status === "all_set" || league.status === "no_roster",
    trailing: mark(league),
  }));
  const hiddenReady = readyCount - ALL_SET_PREVIEW;

  return (
    <>
      <Select
        label="League"
        labelHidden
        triggerClassName="h-12"
        value={selected.leagueId}
        options={selectOptions}
        onChange={setLeagueId}
        triggerLeading={leading?.(selected)}
        triggerTrailing={mark(selected)}
        footer={
          !showAllReady && hiddenReady > 0 ? (
            <button
              type="button"
              className="text-sm font-semibold text-(--accent)"
              onClick={() => setShowAllReady(true)}
            >
              Show {hiddenReady} more
            </button>
          ) : null
        }
      />
      {children(selected)}
    </>
  );
}
