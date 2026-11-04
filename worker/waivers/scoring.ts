import { playerName } from "../../shared/sleeper/slots";
import { type Entry, MIN_PROJ_KEEP, isQb } from "./entries";

const SF_QB_BONUS = 0.2;
const NEED_TIEBREAK = 0.1; // Fred's change
const WEIGHTS: Record<string, number> = {
  snap: 0.36,
  proj: 0.34,
  need: 0.14,
  usage: 0.14,
  trend72: 0.12,
  trend24: 0.08,
  rank: 0.12,
  owned: 0.12,
  ppg: 0.1,
};

export function minmax(
  values: Array<number | null | undefined>,
  reverse = false,
): number[] {
  const present = values.filter(
    (value): value is number => value != null && Number.isFinite(value),
  );
  if (present.length === 0) return values.map(() => 0);
  const low = Math.min(...present);
  const high = Math.max(...present);
  if (high === low) {
    return values.map((value) => (value != null && Number.isFinite(value) ? 1 : 0));
  }
  return values.map((value) => {
    if (value == null || !Number.isFinite(value)) return 0;
    const score = (value - low) / (high - low);
    return reverse ? 1 - score : score;
  });
}

function snapRole(entry: Entry): number | null {
  if (entry.snap == null) return null;
  if (entry.proj == null || entry.proj < MIN_PROJ_KEEP) return entry.snap * 0.25;
  return entry.snap;
}

function minmaxByPosition(entries: Entry[], key: "snap"): number[] {
  const grouped = new Map<string, number[]>();
  entries.forEach((entry, index) => {
    const position = entry.player.position ?? "?";
    const bucket = grouped.get(position) ?? [];
    bucket.push(index);
    grouped.set(position, bucket);
  });
  const scaled = entries.map(() => 0);
  for (const indexes of grouped.values()) {
    const local = minmax(indexes.map((index) => entries[index]?.[key]));
    indexes.forEach((index, localIndex) => {
      scaled[index] = local[localIndex] ?? 0;
    });
  }
  return scaled;
}

function activeWeights(
  usePpg: boolean,
  useOwned: boolean,
  useUsage: boolean,
  useSnap: boolean,
) {
  const weights = { ...WEIGHTS };
  if (!usePpg) delete weights.ppg;
  if (!useOwned) delete weights.owned;
  if (!useUsage) delete weights.usage;
  if (!useSnap) delete weights.snap;
  const total = Object.values(weights).reduce((sum, value) => sum + value, 0) || 1;
  return Object.fromEntries(
    Object.entries(weights).map(([key, value]) => [key, value / total]),
  );
}

export function scoreEntries(
  entries: Entry[],
  usePpg: boolean,
  useOwned: boolean,
  useUsage: boolean,
  useSnap: boolean,
  superflex: boolean,
): Entry[] {
  const weights = activeWeights(usePpg, useOwned, useUsage, useSnap);
  // Fred's change: need is a tiebreaker, not part of the weighted sum.
  delete weights.need;
  const weightTotal = Object.values(weights).reduce((sum, value) => sum + value, 0) || 1;
  for (const key of Object.keys(weights)) {
    weights[key] = (weights[key] ?? 0) / weightTotal;
  }
  const snapped = entries.map((entry) => ({ ...entry, snap: snapRole(entry) }));
  const scaled: Record<string, number[]> = {
    proj: minmax(entries.map((entry) => entry.proj)),
    usage: minmax(entries.map((entry) => entry.usage)),
    snap: useSnap ? minmaxByPosition(snapped, "snap") : entries.map(() => 0),
    trend72: minmax(entries.map((entry) => entry.trend72)),
    trend24: minmax(entries.map((entry) => entry.trend24)),
    rank: minmax(
      entries.map((entry) => entry.rank),
      true,
    ),
    owned: useOwned ? minmax(entries.map((entry) => entry.owned)) : entries.map(() => 0),
    ppg: usePpg ? minmax(entries.map((entry) => entry.ppg)) : entries.map(() => 0),
  };
  const scored = entries.map((entry, index) => {
    let base = 0;
    for (const [key, weight] of Object.entries(weights)) {
      base += weight * (scaled[key]?.[index] ?? 0);
    }
    let score = base * (1 + NEED_TIEBREAK * (entry.need || 0));
    if (superflex && isQb(entry.player)) score += SF_QB_BONUS;
    return { ...entry, score };
  });
  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return playerName(a.player, a.playerId).localeCompare(
      playerName(b.player, b.playerId),
    );
  });
  return scored;
}
