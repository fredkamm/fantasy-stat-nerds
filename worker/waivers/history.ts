import type { Player } from "../../shared/domain/player";
import type { SleeperClient } from "../sleeper/client";
import type { SleeperLeague, SleeperRoster } from "../sleeper/schemas/league";
import type { SleeperTransaction } from "../sleeper/schemas/transaction";
import { readDailyCache, writeDailyCache } from "./dailyCache";
import { faabBudget, isFaabLeague } from "./leagueFacts";

const PAST_SEASON_TTL_SECONDS = 86_400;
const HISTORY_WEEKS = 18;
const MAX_SEASONS = 3;

type SpendPosition = "QB" | "RB" | "WR" | "TE";

export type BidProfile = {
  count: number;
  avg: number;
  max: number;
  wins: number;
  fails: number;
  spent: number;
  median: number;
  spentByPos: Record<SpendPosition, number>;
};

export type FaabHistory = {
  faab: true;
  budget: number | null;
  byOwner: Record<string, BidProfile>;
  leagueAvg: number | null;
  bidCount: number;
};

export type FetchBudget = { spent: boolean };

function isSubrequestCap(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return /subrequest/i.test(message);
}

function median(values: number[]): number {
  const ordered = [...values].sort((a, b) => a - b);
  const mid = Math.floor(ordered.length / 2);
  if (ordered.length % 2 === 1) return ordered[mid] ?? 0;
  return ((ordered[mid - 1] ?? 0) + (ordered[mid] ?? 0)) / 2;
}

function asBid(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  return Math.trunc(value);
}

function ownerMap(rosters: SleeperRoster[]): Map<number, string> {
  const owners = new Map<number, string>();
  for (const roster of rosters) {
    if (roster.owner_id) owners.set(roster.roster_id, roster.owner_id);
  }
  return owners;
}

type BidBucket = {
  bids: number[];
  wins: number;
  fails: number;
  spent: number;
  spentByPos: Record<SpendPosition, number>;
};

function emptyBucket(): BidBucket {
  return {
    bids: [],
    wins: 0,
    fails: 0,
    spent: 0,
    spentByPos: { QB: 0, RB: 0, WR: 0, TE: 0 },
  };
}

function spendPosition(position: string | null | undefined): SpendPosition | null {
  if (position === "QB" || position === "RB" || position === "WR" || position === "TE") {
    return position;
  }
  return null;
}

function collectBids(
  transactions: SleeperTransaction[],
  owners: Map<number, string>,
  catalog: ReadonlyMap<string, Player>,
  bucket: Map<string, BidBucket>,
) {
  for (const tx of transactions) {
    if (tx.type !== "waiver") continue;
    const bid = asBid(tx.settings?.waiver_bid);
    const rosterId = tx.roster_ids?.[0];
    if (bid == null || rosterId == null) continue;
    const ownerId = owners.get(rosterId);
    if (!ownerId) continue;
    const profile = bucket.get(ownerId) ?? emptyBucket();
    profile.bids.push(bid);
    if (tx.status === "complete") {
      profile.wins += 1;
      profile.spent += bid;
      for (const playerId of Object.keys(tx.adds ?? {})) {
        const position = spendPosition(catalog.get(playerId)?.position);
        if (!position) continue;
        profile.spentByPos[position] += bid;
        break;
      }
    } else {
      profile.fails += 1;
    }
    bucket.set(ownerId, profile);
  }
}

async function transactionsFor(
  client: SleeperClient,
  leagueId: string,
  past: boolean,
  budget: FetchBudget,
): Promise<SleeperTransaction[]> {
  const weeks = Array.from({ length: HISTORY_WEEKS }, (_, index) => index + 1);
  const options = past ? { cacheTtlSeconds: PAST_SEASON_TTL_SECONDS } : undefined;
  const rows = await client.mapWithConcurrency(weeks, 4, async (week) => {
    if (budget.spent) return [] as SleeperTransaction[];
    try {
      return await client.getLeagueTransactions(leagueId, week, options);
    } catch (error) {
      if (isSubrequestCap(error)) budget.spent = true;
      return [] as SleeperTransaction[];
    }
  });
  return rows.flat();
}

function summarize(bucket: Map<string, BidBucket>, budget: number | null): FaabHistory {
  const byOwner: Record<string, BidProfile> = {};
  const allBids: number[] = [];
  for (const [ownerId, profile] of bucket) {
    if (profile.bids.length === 0) continue;
    allBids.push(...profile.bids);
    byOwner[ownerId] = {
      count: profile.bids.length,
      wins: profile.wins,
      fails: profile.fails,
      spent: profile.spent,
      spentByPos: profile.spentByPos,
      avg: profile.bids.reduce((sum, bid) => sum + bid, 0) / profile.bids.length,
      median: median(profile.bids),
      max: Math.max(...profile.bids),
    };
  }
  return {
    faab: true,
    budget,
    byOwner,
    leagueAvg:
      allBids.length > 0
        ? allBids.reduce((sum, bid) => sum + bid, 0) / allBids.length
        : null,
    bidCount: allBids.length,
  };
}

async function buildHistory(
  client: SleeperClient,
  league: SleeperLeague,
  currentRosters: SleeperRoster[],
  currentSeason: string,
  catalog: ReadonlyMap<string, Player>,
  budget: FetchBudget,
): Promise<FaabHistory | null> {
  if (budget.spent) return null;
  const chain: SleeperLeague[] = [league];
  const seen = new Set<string>([league.league_id]);
  let previous = league.previous_league_id ?? null;
  while (previous && !seen.has(previous) && chain.length < MAX_SEASONS && !budget.spent) {
    seen.add(previous);
    try {
      const meta = await client.getLeague(previous, {
        cacheTtlSeconds: PAST_SEASON_TTL_SECONDS,
      });
      chain.push(meta);
      previous = meta.previous_league_id ?? null;
    } catch (error) {
      if (isSubrequestCap(error)) budget.spent = true;
      break;
    }
  }

  const bucket = new Map<string, BidBucket>();
  for (const meta of chain) {
    if (budget.spent) break;
    const past = (meta.season ?? "") !== currentSeason;
    let rosters = currentRosters;
    if (meta.league_id !== league.league_id) {
      try {
        rosters = await client.getLeagueRosters(meta.league_id, {
          cacheTtlSeconds: PAST_SEASON_TTL_SECONDS,
        });
      } catch (error) {
        if (isSubrequestCap(error)) budget.spent = true;
        continue;
      }
    }
    const transactions = await transactionsFor(client, meta.league_id, past, budget);
    collectBids(transactions, ownerMap(rosters), catalog, bucket);
  }
  if (budget.spent && bucket.size === 0) return null;
  return summarize(bucket, faabBudget(league.settings));
}

export async function loadFaabHistory(
  client: SleeperClient,
  league: SleeperLeague,
  rosters: SleeperRoster[],
  currentSeason: string,
  catalog: ReadonlyMap<string, Player>,
  budget: FetchBudget,
  now = Date.now(),
): Promise<FaabHistory | null> {
  if (!isFaabLeague(league.settings)) return null;
  const key = `faab2/${league.league_id}`;
  const cached = await readDailyCache<FaabHistory>(key, now);
  if (cached?.faab) return cached;
  if (budget.spent) return null;
  try {
    const history = await buildHistory(
      client,
      league,
      rosters,
      currentSeason,
      catalog,
      budget,
    );
    if (history && !budget.spent) await writeDailyCache(key, history, now);
    return history;
  } catch (error) {
    if (isSubrequestCap(error)) budget.spent = true;
    return null;
  }
}
