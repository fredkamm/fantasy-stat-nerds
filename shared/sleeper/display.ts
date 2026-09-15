/** Build public Sleeper CDN avatar URLs from avatar hash when present. */
export function sleeperAvatarUrl(
  avatar: string | null | undefined,
  size: "full" | "thumb" = "thumb",
): string | null {
  if (!avatar) return null;
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(avatar)) return null;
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
  const value =
    typeof raw === "number" ? raw : typeof raw === "string" ? Number(raw) : NaN;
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

const DEPTH_CHART_ORDER = ["QB", "RB", "WR", "TE", "K", "DEF", "DL", "LB", "DB", "IDP"];
const SKIP_SLOTS = new Set(["BN", "IR", "TAXI"]);

/**
 * Depth-chart columns from Sleeper roster_positions.
 * K / DEF only appear when the league actually has those slots.
 * Null when positions are missing — do not invent.
 */
export function depthChartColumns(
  rosterPositions: string[] | null | undefined,
): string[] | null {
  if (!rosterPositions) return null;
  const present = new Set<string>();
  for (const raw of rosterPositions) {
    const slot = raw.toUpperCase();
    if (SKIP_SLOTS.has(slot)) continue;
    if (slot === "SUPER_FLEX") {
      present.add("QB");
      present.add("RB");
      present.add("WR");
      present.add("TE");
      continue;
    }
    if (slot === "FLEX") {
      present.add("RB");
      present.add("WR");
      present.add("TE");
      continue;
    }
    if (slot === "REC_FLEX") {
      present.add("WR");
      present.add("TE");
      continue;
    }
    if (slot === "DEF" || slot === "DST") {
      present.add("DEF");
      continue;
    }
    present.add(slot);
  }
  const ordered = DEPTH_CHART_ORDER.filter((position) => present.has(position));
  const extra = [...present]
    .filter((position) => !DEPTH_CHART_ORDER.includes(position))
    .sort((a, b) => a.localeCompare(b));
  return [...ordered, ...extra];
}

export function chartPosition(position: string | null | undefined): string | null {
  if (!position) return null;
  const key = position.toUpperCase();
  if (key === "DST" || key === "DEF") return "DEF";
  return key;
}

function sortBySeasonPoints<
  T extends {
    playerId: string;
    fullName?: string | null;
    points?: number | null;
  },
>(players: T[]): T[] {
  return [...players].sort((a, b) => {
    const pointsA = seasonPointsValue(a.points);
    const pointsB = seasonPointsValue(b.points);
    if (pointsA !== pointsB) return pointsB - pointsA;
    return (a.fullName ?? a.playerId).localeCompare(b.fullName ?? b.playerId);
  });
}

function seasonPointsValue(points: number | null | undefined): number {
  if (points == null) return Number.NEGATIVE_INFINITY;
  const value = Number(points);
  return Number.isFinite(value) ? value : Number.NEGATIVE_INFINITY;
}

function depthChartSlot(
  player: { position: string | null; fantasyPositions?: string[] },
  columns: string[],
): string | null {
  const candidates = [player.position, ...(player.fantasyPositions ?? [])];
  for (const raw of candidates) {
    const mapped = chartPosition(raw);
    if (mapped && columns.includes(mapped)) return mapped;
  }
  return null;
}

export function depthChartRows<
  T extends {
    playerId: string;
    fullName?: string | null;
    position: string | null;
    fantasyPositions?: string[];
    points?: number | null;
  },
>(players: T[], columns: string[]): Array<{ position: string; players: T[] }> {
  const grouped = new Map<string, T[]>();
  const leftover: T[] = [];
  for (const player of sortBySeasonPoints(players)) {
    const slot = depthChartSlot(player, columns);
    if (slot) {
      const row = grouped.get(slot) ?? [];
      row.push(player);
      grouped.set(slot, row);
    } else {
      leftover.push(player);
    }
  }
  return [
    ...columns.map((position) => ({
      position,
      players: grouped.get(position) ?? [],
    })),
    ...(leftover.length > 0 ? [{ position: "OTHER", players: leftover }] : []),
  ];
}

/** Stable depth-chart order for a set of player or slot positions. */
export function orderChartPositions(values: Array<string | null | undefined>): string[] {
  const seen = new Set<string>();
  for (const value of values) {
    const position = chartPosition(value);
    if (position) seen.add(position);
  }
  const extra = [...seen]
    .filter((position) => !DEPTH_CHART_ORDER.includes(position))
    .sort((a, b) => a.localeCompare(b));
  return [...DEPTH_CHART_ORDER.filter((position) => seen.has(position)), ...extra];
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
  const value =
    typeof raw === "number" ? raw : typeof raw === "string" ? Number(raw) : NaN;
  if (!Number.isFinite(value)) return null;
  return value > 0;
}
