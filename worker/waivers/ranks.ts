import type { Player } from "../../shared/domain/player";
import type { SleeperClient } from "../sleeper/client";
import { readDailyCache, writeDailyCache } from "./dailyCache";
import type { FetchBudget } from "./history";

const PAST_SEASON_TTL_SECONDS = 86_400;
const SKILL = new Set(["QB", "RB", "WR", "TE"]);

export type DailyRanks = {
  proven: Record<string, number>;
  offense: Record<string, number>;
  usageAvg: Record<string, number>;
};

export const EMPTY_RANKS: DailyRanks = { proven: {}, offense: {}, usageAvg: {} };

type Acc = {
  bigGames: Map<string, number>;
  touches: Map<string, number>;
  yards: Map<string, number>;
  usageSum: Map<string, number>;
  usageCount: Map<string, number>;
  teamPoints: Map<string, number>;
  teamWeeks: Map<string, number>;
};

function emptyAcc(): Acc {
  return {
    bigGames: new Map(),
    touches: new Map(),
    yards: new Map(),
    usageSum: new Map(),
    usageCount: new Map(),
    teamPoints: new Map(),
    teamWeeks: new Map(),
  };
}

function num(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function weekUsage(row: Record<string, unknown>, position: string | null): number {
  if (position === "QB") return num(row.pass_att);
  if (position === "RB") return num(row.rush_att) + 0.5 * num(row.rec_tgt);
  if (position === "WR" || position === "TE") return num(row.rec_tgt);
  return 0;
}

function absorb(
  stats: Record<string, Record<string, unknown>>,
  catalog: ReadonlyMap<string, Player>,
  acc: Acc,
  countUsage: boolean,
) {
  const weekPoints = new Map<string, number>();
  for (const [playerId, row] of Object.entries(stats)) {
    if (!row || typeof row !== "object") continue;
    const touches = num(row.rush_att) + num(row.rec);
    if (touches >= 15) acc.bigGames.set(playerId, (acc.bigGames.get(playerId) ?? 0) + 1);
    if (touches > 0) {
      acc.touches.set(playerId, (acc.touches.get(playerId) ?? 0) + touches);
      acc.yards.set(
        playerId,
        (acc.yards.get(playerId) ?? 0) + num(row.rush_yd) + num(row.rec_yd),
      );
    }
    const player = catalog.get(playerId);
    if (countUsage && player?.position && SKILL.has(player.position)) {
      acc.usageSum.set(
        playerId,
        (acc.usageSum.get(playerId) ?? 0) + weekUsage(row, player.position),
      );
      acc.usageCount.set(playerId, (acc.usageCount.get(playerId) ?? 0) + 1);
    }
    if (player?.position === "RB" && player.team) {
      weekPoints.set(player.team, (weekPoints.get(player.team) ?? 0) + num(row.pts_ppr));
    }
  }
  for (const [team, points] of weekPoints) {
    acc.teamPoints.set(team, (acc.teamPoints.get(team) ?? 0) + points);
    acc.teamWeeks.set(team, (acc.teamWeeks.get(team) ?? 0) + 1);
  }
}

function finish(acc: Acc): DailyRanks {
  const ids = new Set<string>([...acc.bigGames.keys(), ...acc.touches.keys()]);
  const proven: Record<string, number> = {};
  for (const playerId of ids) {
    const games = acc.bigGames.get(playerId) ?? 0;
    const touches = acc.touches.get(playerId) ?? 0;
    const yards = acc.yards.get(playerId) ?? 0;
    const yardsPerTouch = touches > 0 ? yards / touches : 0;
    proven[playerId] = Math.min(1, 0.5 * games + (yardsPerTouch >= 4.5 ? 0.25 : 0));
  }

  const teams = [...acc.teamWeeks.keys()].map((team) => {
    const weeks = acc.teamWeeks.get(team) ?? 1;
    return { team, ppg: (acc.teamPoints.get(team) ?? 0) / weeks };
  });
  teams.sort((a, b) => b.ppg - a.ppg);
  const cutoff = teams[Math.ceil(teams.length / 2) - 1]?.ppg ?? 0;
  const offense: Record<string, number> = {};
  for (const row of teams) {
    offense[row.team] = cutoff > 0 && row.ppg >= cutoff ? 1 : 0;
  }

  const usageAvg: Record<string, number> = {};
  for (const [playerId, count] of acc.usageCount) {
    if (count <= 0) continue;
    usageAvg[playerId] = (acc.usageSum.get(playerId) ?? 0) / count;
  }
  return { proven, offense, usageAvg };
}

function isSubrequestCap(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return /subrequest/i.test(message);
}

async function foldSeason(
  client: SleeperClient,
  catalog: ReadonlyMap<string, Player>,
  season: string,
  weeks: number[],
  past: boolean,
  countUsage: boolean,
  acc: Acc,
  budget: FetchBudget,
) {
  const options = past ? { cacheTtlSeconds: PAST_SEASON_TTL_SECONDS } : undefined;
  await client.mapWithConcurrency(weeks, 3, async (week) => {
    if (budget.spent) return null;
    try {
      const stats = await client.getWeekStats(season, week, options);
      absorb(stats, catalog, acc, countUsage);
    } catch (error) {
      if (isSubrequestCap(error)) budget.spent = true;
    }
    return null;
  });
}

let inflight: Promise<DailyRanks> | null = null;

export async function loadDailyRanks(
  client: SleeperClient,
  catalog: ReadonlyMap<string, Player>,
  season: string,
  week: number,
  budget: FetchBudget,
  now = Date.now(),
): Promise<DailyRanks> {
  const key = `ranks/${season}`;
  const cached = await readDailyCache<DailyRanks>(key, now);
  if (cached?.proven && cached.offense && cached.usageAvg) return cached;
  if (budget.spent) return EMPTY_RANKS;
  if (inflight) return inflight;

  inflight = (async () => {
    const acc = emptyAcc();
    const currentWeeks: number[] = [];
    for (let prior = 1; prior < week && prior <= 18; prior += 1) currentWeeks.push(prior);
    const pastWeeks = Array.from({ length: 18 }, (_, index) => index + 1);
    const previous = String(Number(season) - 1);
    await foldSeason(client, catalog, season, currentWeeks, false, true, acc, budget);
    if (Number.isFinite(Number(previous))) {
      await foldSeason(client, catalog, previous, pastWeeks, true, false, acc, budget);
    }
    const ranks = finish(acc);
    if (!budget.spent) await writeDailyCache(key, ranks, now);
    return ranks;
  })().finally(() => {
    inflight = null;
  });

  return inflight;
}
