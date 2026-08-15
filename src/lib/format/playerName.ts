/** Last token of a player name, for compact previews. */
export function lastName(fullName: string | null): string | null {
  if (!fullName) return null;
  const parts = fullName.trim().split(/\s+/);
  return parts[parts.length - 1] || fullName;
}

export function playerDisplayName(
  fullName: string | null,
  playerId: string | null,
  missing = "Undrafted",
): string {
  if (fullName) return fullName;
  if (playerId) return `Player ${playerId}`;
  return missing;
}

export function playerMetaLabel(player: {
  position: string | null;
  team: string | null;
}): string {
  return [player.position, player.team].filter(Boolean).join(" · ") || "—";
}
