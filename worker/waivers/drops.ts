import { type Entry, isQb } from "./entries";

function withinReason(add: Entry, drop: Entry): boolean {
  if (add.proj != null && drop.proj != null) return drop.proj <= add.proj + 3;
  if (drop.proj == null) return true;
  if (add.proj == null) return drop.proj <= 3;
  return add.score + 0.05 >= drop.score;
}

function isDropProtected(entry: Entry, superflex: boolean): boolean {
  const owned = entry.owned;
  if (owned != null) {
    if (owned >= 25) return true;
    if (isQb(entry.player) && owned >= 18) return true;
    if (!isQb(entry.player) && owned >= 20) return true;
    return false;
  }
  if (isQb(entry.player) && superflex) return true;
  const rank = entry.player.searchRank;
  if (rank != null && rank <= 120) return true;
  if (isQb(entry.player) && rank != null && rank <= 250) return true;
  return false;
}

function dropSortKey(
  entry: Entry,
  bench: Set<string>,
): [number, number, number, number, number, number] {
  const onBench = bench.has(entry.playerId) ? 0 : 1;
  return [
    entry.proj != null ? 1 : 0,
    entry.proj ?? 0,
    entry.owned ?? 12,
    onBench,
    -(entry.player.searchRank ?? 9999),
    entry.score,
  ];
}

function compareDrop(a: Entry, b: Entry, bench: Set<string>): number {
  const left = dropSortKey(a, bench);
  const right = dropSortKey(b, bench);
  for (let index = 0; index < left.length; index += 1) {
    const delta = (left[index] ?? 0) - (right[index] ?? 0);
    if (delta !== 0) return delta;
  }
  return 0;
}

export function pickDrop(
  add: Entry,
  rosterEntries: Entry[],
  bench: Set<string>,
  rosterFull: boolean,
  superflex: boolean,
): Entry | null {
  if (!rosterFull || rosterEntries.length === 0) return null;
  const pool = rosterEntries.filter((entry) => !isDropProtected(entry, superflex));
  if (pool.length === 0) return null;
  const position = add.player.position ?? "?";
  const same = pool.filter((entry) => (entry.player.position ?? "?") === position);
  const source = same.length > 0 ? same : pool;
  const reasonable = same.filter((entry) => withinReason(add, entry));
  const cands = reasonable.length > 0 ? reasonable : source;
  return cands.reduce((best, entry) =>
    compareDrop(entry, best, bench) < 0 ? entry : best,
  );
}
