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
