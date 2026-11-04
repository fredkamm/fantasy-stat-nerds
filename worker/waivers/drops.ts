import type { Player } from "../../shared/domain/player";
import { playerName } from "../../shared/sleeper/slots";
import { projectedPoints } from "../lineup/projection";
import type { SleeperClient } from "../sleeper/client";
import type { SleeperLeague } from "../sleeper/schemas/league";
import { readDailyCache, writeDailyCache } from "./dailyCache";
import { type Entry, type StatMap, isQb } from "./entries";
import { isDynastyLeague } from "./leagueFacts";

export const FC_BOTTOM_TIER = 100;
export const FC_PROJ_EDGE = 1.0;

const FANTASYCALC_TRIES = 4;
const FANTASYCALC_TIMEOUT_MS = 15_000;

export type FantasycalcKey = readonly [boolean, number, number, number];

export type DropSource = {
  client: SleeperClient;
  season: string;
  week: number;
  currentWeek: StatMap;
};

type ScoredDrop = {
  entry: Entry;
  fc: number;
  ros4: number;
};

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function asFloat(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return 0;
}

function leagueIsSuperflex(league: SleeperLeague): boolean {
  const positions = league.roster_positions ?? [];
  return (
    positions.includes("SUPER_FLEX") ||
    positions.filter((slot) => slot === "QB").length >= 2
  );
}

function teamCount(league: SleeperLeague): number {
  const raw = league.total_rosters;
  if (typeof raw === "number" && Number.isFinite(raw) && raw !== 0)
    return Math.trunc(raw);
  return 12;
}

/** Match FantasyCalc to dynasty/redraft, QB count, teams, and PPR. */
export function fantasycalcLeagueKey(league: SleeperLeague): FantasycalcKey {
  const dynasty = isDynastyLeague(league.settings);
  const numQbs = leagueIsSuperflex(league) ? 2 : 1;
  const numTeams = teamCount(league);
  const rec = asFloat(league.scoring_settings?.rec);
  let ppr = 0;
  if (rec >= 0.9) ppr = 1;
  else if (rec >= 0.4) ppr = 0.5;
  return [dynasty, numQbs, numTeams, ppr];
}

function cacheKey(key: FantasycalcKey): string {
  const [dynasty, numQbs, numTeams, ppr] = key;
  return `fantasycalc/${dynasty}/${numQbs}/${numTeams}/${ppr}`;
}

class FantasycalcHttpError extends Error {
  constructor(status: number) {
    super(`Unexpected status ${status}`);
    this.name = "FantasycalcHttpError";
  }
}

function isRetryable(error: unknown): boolean {
  if (error instanceof FantasycalcHttpError) return true;
  if (error instanceof TypeError) return true;
  if (
    error instanceof Error &&
    (error.name === "AbortError" || error.name === "TimeoutError")
  ) {
    return true;
  }
  return false;
}

async function fetchFantasycalc(url: string): Promise<unknown> {
  const response = await fetch(url, {
    method: "GET",
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(FANTASYCALC_TIMEOUT_MS),
  });
  if (!response.ok) throw new FantasycalcHttpError(response.status);
  return response.json();
}

function sleeperIdOf(value: unknown): string | null {
  if (value == null || value === false || value === 0 || value === "") return null;
  const id = String(value).trim();
  return id ? id : null;
}

function parseValues(rows: unknown): Record<string, number> {
  if (!Array.isArray(rows)) {
    throw new Error("FantasyCalc response was not a list");
  }
  const values: Record<string, number> = {};
  for (const row of rows) {
    if (!row || typeof row !== "object") continue;
    const record = row as { player?: { sleeperId?: unknown }; value?: unknown };
    const sleeperId = sleeperIdOf(record.player?.sleeperId);
    if (!sleeperId) continue;
    values[sleeperId] = asFloat(record.value);
  }
  return values;
}

/** sleeperId -> FantasyCalc value for this league's format. */
export async function loadFantasycalcValues(
  league: SleeperLeague,
): Promise<Record<string, number>> {
  const key = fantasycalcLeagueKey(league);
  const cached = await readDailyCache<Record<string, number>>(cacheKey(key));
  if (cached) return cached;

  const [dynasty, numQbs, numTeams, ppr] = key;
  const url =
    "https://api.fantasycalc.com/values/current" +
    `?isDynasty=${String(dynasty).toLowerCase()}` +
    `&numQbs=${numQbs}&numTeams=${numTeams}&ppr=${ppr}`;

  let rows: unknown = null;
  let lastError: unknown = null;
  for (let attempt = 0; attempt < FANTASYCALC_TRIES; attempt += 1) {
    try {
      rows = (await fetchFantasycalc(url)) ?? [];
      break;
    } catch (error) {
      if (!isRetryable(error)) throw error;
      lastError = error;
      await sleep(500 * (attempt + 1));
    }
  }
  if (rows == null) {
    throw new Error(`FantasyCalc fetch failed for ${String(key)}: ${String(lastError)}`);
  }
  const values = parseValues(rows);
  await writeDailyCache(cacheKey(key), values);
  return values;
}

/** Next 4 planning weeks of Sleeper projections (bye weeks omitted later). */
export async function loadRosWeekProjections(
  client: SleeperClient,
  season: string,
  week: number,
  currentWeek: StatMap,
): Promise<Record<string, StatMap>> {
  const key = `ros-projections/${season}/${week}`;
  const cached = await readDailyCache<Record<string, StatMap>>(key);
  if (cached) return cached;

  const weeks: Record<string, StatMap> = {};
  if (season && week) {
    weeks[String(week)] = currentWeek ?? {};
    for (let offset = 1; offset < 4; offset += 1) {
      const target = week + offset;
      try {
        weeks[String(target)] = (await client.getWeekProjections(season, target)) ?? {};
      } catch {
        weeks[String(target)] = {};
      }
    }
  }
  await writeDailyCache(key, weeks);
  return weeks;
}

export function entryFcValue(entry: Entry, fcMap: Record<string, number>): number {
  return asFloat(fcMap[entry.playerId]);
}

/** Next-4 average projection; bye/missing weeks skipped. Never zero on injury alone. */
export function entryRos4(
  entry: Entry,
  weekProjections: Record<string, StatMap> | null,
  scoring: Record<string, unknown> | null,
): number {
  const samples: number[] = [];
  for (const projections of Object.values(weekProjections ?? {})) {
    const points = projectedPoints(
      projections[entry.playerId],
      scoring,
      entry.player.position,
    );
    if (typeof points === "number") samples.push(points);
  }
  if (samples.length > 0) {
    return samples.reduce((sum, value) => sum + value, 0) / samples.length;
  }
  if (typeof entry.ppg === "number" && entry.ppg > 0) return entry.ppg;
  if (typeof entry.proj === "number" && entry.proj > 0) return entry.proj;
  return 0;
}

export function isIrStatus(
  player: Pick<Player, "injuryStatus"> | null | undefined,
): boolean {
  const injury = (player?.injuryStatus ?? "").trim().toLowerCase();
  return injury === "ir";
}

function entryPos(entry: Entry): string {
  return entry.player.position ?? "?";
}

/** Dynasty/redraft shield: age <= 24 or years_exp <= 1. */
export function isYoungPlayer(player: Player): boolean {
  const age = player.age;
  const exp = player.yearsExp;
  if (typeof age === "number" && age <= 24) return true;
  if (typeof exp === "number" && exp <= 1) return true;
  return false;
}

/** FantasyCalc value gate plus +1 ROS4 edge. Blocks IR and SF backup QBs. */
export function isDroppableForAdd(
  add: Entry,
  addFc: number,
  addRos: number,
  drop: Entry,
  dropFc: number,
  dropRos: number,
  options: { superflex: boolean; starterIds: ReadonlySet<string> },
): boolean {
  const player = drop.player;
  if (isIrStatus(player)) return false;
  if (options.superflex && isQb(player) && !options.starterIds.has(drop.playerId))
    return false;
  const bottomTier = dropFc < FC_BOTTOM_TIER;
  const valueOk = bottomTier || addFc >= dropFc;
  const projOk = addRos >= dropRos + FC_PROJ_EDGE;
  if (!(valueOk && projOk)) return false;
  const needsSamePos = options.starterIds.has(drop.playerId) || isYoungPlayer(player);
  if (needsSamePos && entryPos(add) !== entryPos(drop)) return false;
  return true;
}

function compareName(left: string, right: string): number {
  if (left < right) return -1;
  if (left > right) return 1;
  return 0;
}

/**
 * One drop per add, lowest FantasyCalc first. An add with no drop is kept without one.
 * Taxi/reserve players are already absent from rosterEntries (benchIds).
 */
export async function assignDrops(
  adds: Entry[],
  rosterEntries: Entry[],
  starterIds: ReadonlySet<string>,
  league: SleeperLeague,
  scoring: Record<string, unknown> | null,
  source: DropSource,
): Promise<Map<string, Entry>> {
  if (adds.length === 0) return new Map();
  if (rosterEntries.length === 0) return new Map();

  let fcMap: Record<string, number>;
  try {
    fcMap = await loadFantasycalcValues(league);
  } catch (error) {
    if (
      !(error instanceof Error) ||
      !error.message.startsWith("FantasyCalc fetch failed")
    ) {
      throw error;
    }
    return new Map();
  }
  const weekProjections = await loadRosWeekProjections(
    source.client,
    source.season,
    source.week,
    source.currentWeek,
  );
  const superflex = leagueIsSuperflex(league);
  const starters = new Set(starterIds);

  const pool: ScoredDrop[] = [];
  for (const entry of rosterEntries) {
    if (isIrStatus(entry.player)) continue;
    pool.push({
      entry,
      fc: entryFcValue(entry, fcMap),
      ros4: entryRos4(entry, weekProjections, scoring),
    });
  }

  const drops = new Map<string, Entry>();
  const used = new Set<string>();
  for (const add of adds) {
    const addFc = entryFcValue(add, fcMap);
    const addRos = entryRos4(add, weekProjections, scoring);
    const cands = pool.filter(
      (item) =>
        !used.has(item.entry.playerId) &&
        isDroppableForAdd(add, addFc, addRos, item.entry, item.fc, item.ros4, {
          superflex,
          starterIds: starters,
        }),
    );
    if (cands.length === 0) continue;
    cands.sort((left, right) => {
      if (left.fc !== right.fc) return left.fc - right.fc;
      if (left.ros4 !== right.ros4) return left.ros4 - right.ros4;
      const leftBench = starters.has(left.entry.playerId) ? 1 : 0;
      const rightBench = starters.has(right.entry.playerId) ? 1 : 0;
      if (leftBench !== rightBench) return leftBench - rightBench;
      return compareName(
        playerName(left.entry.player, left.entry.playerId),
        playerName(right.entry.player, right.entry.playerId),
      );
    });
    const chosen = cands[0];
    if (!chosen) continue;
    used.add(chosen.entry.playerId);
    drops.set(add.playerId, chosen.entry);
  }
  return drops;
}
