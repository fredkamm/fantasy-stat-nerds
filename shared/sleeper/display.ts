/** Build public Sleeper CDN avatar URLs from avatar hash when present. */
export function sleeperAvatarUrl(
  avatar: string | null | undefined,
  size: "full" | "thumb" = "thumb",
): string | null {
  if (!avatar) return null;
  const path = size === "thumb" ? "avatars/thumbs" : "avatars";
  return `https://sleepercdn.com/${path}/${avatar}`;
}

/**
 * Sleeper league settings.type when present:
 * 0 = redraft, 1 = keeper, 2 = dynasty.
 * Return null when missing or unknown — do not invent.
 */
export function mapSleeperLeagueType(
  settings: Record<string, unknown> | null | undefined,
): "Redraft" | "Keeper" | "Dynasty" | null {
  if (!settings) return null;
  const value = settings.type;
  if (value === 0) return "Redraft";
  if (value === 1) return "Keeper";
  if (value === 2) return "Dynasty";
  return null;
}
