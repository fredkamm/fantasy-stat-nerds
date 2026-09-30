/** Starting slots that are not lineup positions. */
export const SKIP_SLOTS = new Set(["BN", "IR", "TAXI"]);

/**
 * Positions that can fill a flex slot. IDP_FLEX matches docs/sleeper/sleeper.py.
 */
export const FLEX_ELIGIBLE: Record<string, readonly string[]> = {
  FLEX: ["RB", "WR", "TE"],
  REC_FLEX: ["WR", "TE"],
  WRRB_FLEX: ["WR", "RB"],
  SUPER_FLEX: ["QB", "RB", "WR", "TE"],
  IDP_FLEX: [
    "DL",
    "LB",
    "DB",
    "DE",
    "DT",
    "CB",
    "S",
    "FS",
    "SS",
    "ILB",
    "OLB",
    "NT",
    "EDR",
  ],
};

/** Flex slots that can move an earlier starter behind a later one. */
export const TIMING_FLEX_SLOTS = ["FLEX", "REC_FLEX", "WRRB_FLEX", "SUPER_FLEX"] as const;

export function slotEligible(slot: string, positions: readonly string[]): boolean {
  const key = slot.toUpperCase();
  const flex = FLEX_ELIGIBLE[key];
  const normalized = positions.map((position) => {
    const upper = position.toUpperCase();
    return upper === "DST" ? "DEF" : upper;
  });
  if (flex) return normalized.some((position) => flex.includes(position));
  if (key === "DEF" || key === "DST") return normalized.includes("DEF");
  return normalized.includes(key);
}
