/** Round-1 slot as `1.05`. Falls back to overall pick number when slot is missing. */
export function formatFirstRoundPick(pick: {
  draftSlot: number | null;
  pickNo: number | null;
}): string {
  const slot = pick.draftSlot ?? pick.pickNo;
  if (slot != null && Number.isFinite(slot) && slot > 0) {
    return `1.${String(Math.trunc(slot)).padStart(2, "0")}`;
  }
  return "1st";
}

export const NO_FIRST_ROUND_PICK_LABEL = "No 1st rd pick";
