/* eslint-disable react-refresh/only-export-components -- one shared list module */
import type { DiscoveryLeagueCard } from "../../../shared/api/discovery";
import { EmptyState } from "../ui/EmptyState";

/** Clear leagues above the sign-in card, then two faded rows behind it. */
export const PUBLIC_LEAGUE_CLEAR = 3;
export const PUBLIC_LEAGUE_PEEK = 2;

const PANEL_NOTES_CLASS =
  "space-y-1 rounded-md border border-l-2 border-(--border) border-l-(--accent) bg-(--surface) px-4 py-3 text-sm text-(--text-secondary)";

export function compareBySleeperOrder(
  a: DiscoveryLeagueCard,
  b: DiscoveryLeagueCard,
): number {
  const orderA = a.displayOrder ?? Number.POSITIVE_INFINITY;
  const orderB = b.displayOrder ?? Number.POSITIVE_INFINITY;
  if (orderA !== orderB) return orderA - orderB;
  return (a.name ?? "").localeCompare(b.name ?? "");
}

export function NoNflLeagues() {
  return (
    <EmptyState
      title="No NFL leagues found"
      description="This user has no leagues for the current Sleeper NFL season (and no prior-season fallback)."
    />
  );
}

export function LeagueNotes({
  notes,
  className = PANEL_NOTES_CLASS,
}: {
  notes: string[];
  className?: string;
}) {
  if (notes.length === 0) return null;
  return (
    <ul className={className}>
      {notes.map((note) => (
        <li key={note}>{note}</li>
      ))}
    </ul>
  );
}
