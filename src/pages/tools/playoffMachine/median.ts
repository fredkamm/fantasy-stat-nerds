export type MedianCall = "above" | "below";

/** none → Above → Below → none. A full side is skipped. */
export function nextMedianCall(
  current: MedianCall | null,
  aboveCount: number,
  belowCount: number,
  cap: number,
): MedianCall | null {
  const sequence: Array<MedianCall | null> =
    current === "above"
      ? ["below", null]
      : current === "below"
        ? [null]
        : ["above", "below", null];
  for (const candidate of sequence) {
    if (candidate === null) return null;
    if (candidate === "above" && aboveCount < cap) return "above";
    if (candidate === "below" && belowCount < cap) return "below";
  }
  return current;
}

export function medianCap(teamCount: number): number {
  return Math.floor(teamCount / 2);
}

export function effectiveMedian(
  median: Readonly<Record<string, MedianCall>>,
  games: readonly { week: number; homeRosterId: number; awayRosterId: number }[],
  weeks: readonly number[],
  cap: number,
): Record<string, MedianCall> {
  const calls: Record<string, MedianCall> = { ...median };
  const playing = new Map<number, Set<number>>();
  const openWeeks = new Set(weeks);
  for (const game of games) {
    if (!openWeeks.has(game.week)) continue;
    const rosters = playing.get(game.week) ?? new Set<number>();
    rosters.add(game.homeRosterId);
    rosters.add(game.awayRosterId);
    playing.set(game.week, rosters);
  }

  for (const week of weeks) {
    const rosters = playing.get(week);
    if (!rosters) continue;
    let above = 0;
    let below = 0;
    const prefix = `${week}:`;
    for (const [key, call] of Object.entries(median)) {
      if (!key.startsWith(prefix)) continue;
      if (call === "above") above += 1;
      else below += 1;
    }
    const implied: MedianCall | null =
      above >= cap ? "below" : below >= cap ? "above" : null;
    if (implied == null) continue;
    for (const rosterId of rosters) {
      const key = `${week}:${rosterId}`;
      if (median[key] != null) continue;
      calls[key] = implied;
    }
  }

  return calls;
}
