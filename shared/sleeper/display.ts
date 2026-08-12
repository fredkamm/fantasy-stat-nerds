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

const LEAGUE_STATUS_LABELS: Record<string, string> = {
  pre_draft: "Pre-draft",
  drafting: "Drafting",
  in_season: "In season",
  complete: "Complete",
};

/**
 * Sleeper league status is a raw snake_case enum.
 * Unknown values fall back to a de-underscored form rather than being dropped.
 */
export function formatLeagueStatus(status: string | null | undefined): string | null {
  if (!status) return null;
  const known = LEAGUE_STATUS_LABELS[status];
  if (known) return known;
  const cleaned = status.replaceAll("_", " ").trim();
  if (!cleaned) return null;
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

/**
 * Map Sleeper scoring_settings.rec to a common reception-scoring label.
 * 1 = PPR, 0.5 = Half PPR, 0 = Standard. Other values stay null (custom).
 */
export function mapReceptionScoring(
  scoringSettings: Record<string, unknown> | null | undefined,
): "PPR" | "Half PPR" | "Standard" | null {
  if (!scoringSettings) return null;
  const raw = scoringSettings.rec;
  const value = typeof raw === "number" ? raw : typeof raw === "string" ? Number(raw) : NaN;
  if (!Number.isFinite(value)) return null;
  if (value === 1) return "PPR";
  if (value === 0.5) return "Half PPR";
  if (value === 0) return "Standard";
  return null;
}

/**
 * Superflex when SUPER_FLEX appears in roster_positions.
 * Null when the positions list is missing — do not invent.
 */
export function mapSuperflex(
  rosterPositions: string[] | null | undefined,
): boolean | null {
  if (!rosterPositions) return null;
  return rosterPositions.includes("SUPER_FLEX");
}

/**
 * TE premium when scoring_settings.bonus_rec_te is a positive number.
 * Null when scoring settings are missing — do not invent.
 * Absent or 0 bonus means no TEP (false).
 */
export function mapTePremium(
  scoringSettings: Record<string, unknown> | null | undefined,
): boolean | null {
  if (!scoringSettings) return null;
  const raw = scoringSettings.bonus_rec_te;
  if (raw == null) return false;
  const value = typeof raw === "number" ? raw : typeof raw === "string" ? Number(raw) : NaN;
  if (!Number.isFinite(value)) return null;
  return value > 0;
}
