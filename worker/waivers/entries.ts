import type { Player } from "../../shared/domain/player";
import { projectedPoints } from "../lineup/projection";
import type { SleeperClient } from "../sleeper/client";
import type {
  SleeperLeague,
  SleeperLeagueUser,
  SleeperRoster,
} from "../sleeper/schemas/league";
import type { FaabHistory } from "./history";
import type { DailyRanks } from "./ranks";

export const SKILL = ["QB", "RB", "WR", "TE"] as const;
export const SKILL_SET = new Set<string>(SKILL);
const MAX_ADDS = 5;
export const MIN_PROJ_KEEP = 3;
const SEARCH_RANK_KEEP = 400;
const HARD_INJURY = new Set(["out", "ir", "pup", "sus", "na", "cov", "dnr"]);

export type StatMap = Record<string, Record<string, unknown>>;

export type Entry = {
  playerId: string;
  player: Player;
  proj: number | null;
  trend24: number;
  trend72: number;
  rank: number | null;
  owned: number | null;
  ppg: number | null;
  usage: number | null;
  snap: number | null;
  need: number;
  score: number;
};

export type WaiverContext = {
  league: SleeperLeague;
  rosters: SleeperRoster[];
  userId: string;
  userStarters: string[];
  catalog: ReadonlyMap<string, Player>;
  projections: StatMap;
  trending24: ReadonlyMap<string, number>;
  trending72: ReadonlyMap<string, number>;
  trendingIcon: ReadonlySet<string>;
  seasonStats: StatMap;
  recentStats: Map<number, StatMap>;
  owned: ReadonlyMap<string, number>;
  usePpg: boolean;
  history: FaabHistory | null;
  playingTeams: ReadonlySet<string>;
  ranks: DailyRanks;
  users: SleeperLeagueUser[];
  client: SleeperClient;
  season: string;
  week: number;
};

export function asNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function num(value: unknown): number {
  return asNumber(value) ?? 0;
}

export function isUnplayable(player: Player): boolean {
  if (!player.team || player.active === false) return true;
  const injury = (player.injuryStatus ?? "").trim().toLowerCase();
  if (HARD_INJURY.has(injury)) return true;
  const status = (player.status ?? "").trim().toLowerCase();
  return (
    status === "inactive" ||
    status === "injured reserve" ||
    status === "non football injury"
  );
}

export function isQb(player: Player): boolean {
  return player.position === "QB" || player.fantasyPositions.includes("QB");
}

function skillPositions(player: Player): boolean {
  if (player.position && SKILL_SET.has(player.position)) return true;
  return player.fantasyPositions.some((position) => SKILL_SET.has(position));
}

function weekUsage(
  row: Record<string, unknown> | undefined,
  position: string | null,
): number {
  if (!row) return 0;
  if (position === "QB") return num(row.pass_att);
  if (position === "RB") return num(row.rush_att) + 0.5 * num(row.rec_tgt);
  if (position === "WR" || position === "TE") return num(row.rec_tgt);
  return 0;
}

function snapPct(row: Record<string, unknown> | undefined): number | null {
  if (!row) return null;
  const team = asNumber(row.tm_off_snp);
  if (team == null || team <= 0) return null;
  const snaps = asNumber(row.off_snp) ?? 0;
  return Math.max(0, Math.min(1, snaps / team));
}

function recentSnap(playerId: string, recent: Map<number, StatMap>): number | null {
  const weeks = [...recent.keys()].sort((a, b) => b - a);
  for (const week of weeks) {
    const pct = snapPct(recent.get(week)?.[playerId]);
    if (pct != null) return pct;
  }
  return null;
}

function recentUsage(
  playerId: string,
  player: Player,
  recent: Map<number, StatMap>,
): number | null {
  if (recent.size === 0) return null;
  if (!player.position || !SKILL_SET.has(player.position)) return null;
  const samples: number[] = [];
  for (const stats of recent.values()) {
    const row = stats[playerId];
    if (!row) continue;
    samples.push(weekUsage(row, player.position));
  }
  if (samples.length === 0) return null;
  return samples.reduce((sum, value) => sum + value, 0) / samples.length;
}

function seasonPpg(
  playerId: string,
  player: Player,
  seasonStats: StatMap,
  scoring: Record<string, unknown> | null,
): number | null {
  const row = seasonStats[playerId];
  if (!row) return null;
  const games = asNumber(row.gp) ?? asNumber(row.gms_active);
  if (!games) return null;
  const points = projectedPoints(row, scoring, player.position) ?? asNumber(row.pts_ppr);
  if (points == null) return null;
  return points / games;
}

export function seasonHasPpg(seasonStats: StatMap): boolean {
  return Object.values(seasonStats).some(
    (row) => row && (asNumber(row.gp) != null || asNumber(row.pts_ppr) != null),
  );
}

export function keepAvailable(
  player: Player,
  taken: Set<string>,
  points: number | null,
  trend24: number,
  trend72: number,
): boolean {
  if (taken.has(player.playerId) || !skillPositions(player) || isUnplayable(player))
    return false;
  const trending = trend24 + trend72;
  if (!trending && points == null) return false;
  if (!trending && points != null && points < MIN_PROJ_KEEP) {
    if (player.searchRank == null || player.searchRank > SEARCH_RANK_KEEP) return false;
  }
  return true;
}

export function buildEntry(
  player: Player,
  ctx: WaiverContext,
  scoring: Record<string, unknown> | null,
  points: number | null,
  need: number,
  usePpg: boolean,
  useOwned: boolean,
): Entry {
  const proj =
    points ?? projectedPoints(ctx.projections[player.playerId], scoring, player.position);
  return {
    playerId: player.playerId,
    player,
    proj,
    trend24: ctx.trending24.get(player.playerId) ?? 0,
    trend72: ctx.trending72.get(player.playerId) ?? 0,
    rank: player.searchRank ?? null,
    owned: useOwned ? (ctx.owned.get(player.playerId) ?? null) : null,
    ppg: usePpg ? seasonPpg(player.playerId, player, ctx.seasonStats, scoring) : null,
    usage: recentUsage(player.playerId, player, ctx.recentStats),
    snap: recentSnap(player.playerId, ctx.recentStats),
    need,
    score: 0,
  };
}

export function takeTop(ranked: Entry[]): Entry[] {
  const picked: Entry[] = [];
  const overflow: Entry[] = [];
  const counts = new Map<string, number>();
  for (const entry of ranked) {
    const position = entry.player.position ?? "?";
    if ((counts.get(position) ?? 0) < 2) {
      picked.push(entry);
      counts.set(position, (counts.get(position) ?? 0) + 1);
    } else {
      overflow.push(entry);
    }
    if (picked.length >= MAX_ADDS) return picked;
  }
  for (const entry of overflow) {
    picked.push(entry);
    if (picked.length >= MAX_ADDS) break;
  }
  return picked;
}
