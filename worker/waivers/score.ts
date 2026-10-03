import type { WaiverAdd, WaiverIcon, WaiverLeague, WaiverStyle } from "../../shared/api/waivers";
import type { Player } from "../../shared/domain/player";
import { FLEX_ELIGIBLE, SKIP_SLOTS, playerName } from "../../shared/sleeper/slots";
import { projectedPoints, roundPoints } from "../lineup/projection";
import type { SleeperLeague, SleeperLeagueUser, SleeperRoster } from "../sleeper/schemas/league";
import type { BidProfile, FaabHistory } from "./history";
import { faabBudget, isDynastyLeague, isFaabLeague } from "./leagueFacts";
import type { DailyRanks } from "./ranks";

const SKILL = ["QB", "RB", "WR", "TE"] as const;
const SKILL_SET = new Set<string>(SKILL);
const MAX_ADDS = 5;
const MIN_PROJ_KEEP = 3;
const SEARCH_RANK_KEEP = 400;
const SF_QB_BONUS = 0.2;
const HARD_INJURY = new Set(["out", "ir", "pup", "sus", "na", "cov", "dnr"]);
const FLEX_SLOTS = new Set(["FLEX", "REC_FLEX", "WRRB_FLEX", "SUPER_FLEX"]);
const WEIGHTS: Record<string, number> = {
  snap: 0.36,
  proj: 0.34,
  need: 0.14,
  usage: 0.14,
  trend72: 0.12,
  trend24: 0.08,
  rank: 0.12,
  owned: 0.12,
  ppg: 0.1,
};

type StatMap = Record<string, Record<string, unknown>>;

type Entry = {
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
  ranks: DailyRanks;
  users: SleeperLeagueUser[];
};

function asNumber(value: unknown): number | null {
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

function faabRemaining(
  settings: Record<string, unknown> | null | undefined,
  roster: SleeperRoster | null,
): number | null {
  if (!isFaabLeague(settings) || !roster) return null;
  const budget = faabBudget(settings);
  if (budget == null) return null;
  const used = asNumber(roster.settings?.waiver_budget_used) ?? 0;
  return Math.trunc(budget - used);
}

function isSuperflex(positions: string[]): boolean {
  return positions.includes("SUPER_FLEX") || positions.filter((slot) => slot === "QB").length >= 2;
}

function isUnplayable(player: Player): boolean {
  if (!player.team || player.active === false) return true;
  const injury = (player.injuryStatus ?? "").trim().toLowerCase();
  if (HARD_INJURY.has(injury)) return true;
  const status = (player.status ?? "").trim().toLowerCase();
  return status === "inactive" || status === "injured reserve" || status === "non football injury";
}

function isQb(player: Player): boolean {
  return player.position === "QB" || player.fantasyPositions.includes("QB");
}

function skillPositions(player: Player): boolean {
  if (player.position && SKILL_SET.has(player.position)) return true;
  return player.fantasyPositions.some((position) => SKILL_SET.has(position));
}

function positionDemand(rosterPositions: string[]): Record<string, number> {
  const demand: Record<string, number> = { QB: 0, RB: 0, WR: 0, TE: 0 };
  for (const slot of rosterPositions) {
    if (SKIP_SLOTS.has(slot)) continue;
    const flex = FLEX_ELIGIBLE[slot];
    if (flex) {
      const eligible = flex.filter((position) => SKILL_SET.has(position));
      if (eligible.length === 0) continue;
      const share = 1 / eligible.length;
      for (const position of eligible) demand[position] = (demand[position] ?? 0) + share;
      continue;
    }
    if (SKILL_SET.has(slot)) demand[slot] = (demand[slot] ?? 0) + 1;
  }
  return demand;
}

function minmax(values: Array<number | null | undefined>, reverse = false): number[] {
  const present = values.filter((value): value is number => value != null && Number.isFinite(value));
  if (present.length === 0) return values.map(() => 0);
  const low = Math.min(...present);
  const high = Math.max(...present);
  if (high === low) {
    return values.map((value) => (value != null && Number.isFinite(value) ? 1 : 0));
  }
  return values.map((value) => {
    if (value == null || !Number.isFinite(value)) return 0;
    const score = (value - low) / (high - low);
    return reverse ? 1 - score : score;
  });
}

export function rosterNeedByPosition(
  rosterPositions: string[],
  playerIds: readonly string[] | null | undefined,
  catalog: ReadonlyMap<string, Player>,
  projections: StatMap,
  scoring: Record<string, unknown> | null,
): Record<string, number> {
  const demand = positionDemand(rosterPositions);
  const supply: Record<string, number[]> = { QB: [], RB: [], WR: [], TE: [] };
  for (const playerId of playerIds ?? []) {
    if (!playerId || playerId === "0") continue;
    const player = catalog.get(playerId);
    const position = player?.position;
    if (!player || !position || !SKILL_SET.has(position)) continue;
    const points = isUnplayable(player)
      ? 0
      : (projectedPoints(projections[playerId], scoring, position) ?? 0);
    supply[position]?.push(points);
  }

  const coverage = SKILL.map((position) => {
    const ranked = [...(supply[position] ?? [])].sort((a, b) => b - a);
    const slots = Math.max(1, demand[position] ?? 0.5);
    const take = Math.max(1, Math.round(slots));
    const starter = ranked.slice(0, take).reduce((sum, value) => sum + value, 0);
    const bench = ranked.slice(take, take + 2).reduce((sum, value) => sum + value, 0) * 0.35;
    return starter + bench;
  });
  const scaled = minmax(coverage, true);
  return Object.fromEntries(SKILL.map((position, index) => [position, scaled[index] ?? 0]));
}

function needLabel(
  need: Record<string, number>,
  playerIds: readonly string[] | null | undefined,
  catalog: ReadonlyMap<string, Player>,
): string {
  let best: (typeof SKILL)[number] = "QB";
  let bestScore = -1;
  for (const position of SKILL) {
    const score = need[position] ?? 0;
    if (score > bestScore) {
      best = position;
      bestScore = score;
    }
  }
  if (best === "QB") {
    const hasQb = (playerIds ?? []).some((playerId) => catalog.get(playerId)?.position === "QB");
    if (hasQb) return "QB depth";
  }
  return best;
}

function weekUsage(row: Record<string, unknown> | undefined, position: string | null): number {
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

function recentUsage(playerId: string, player: Player, recent: Map<number, StatMap>): number | null {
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

function snapRole(entry: Entry): number | null {
  if (entry.snap == null) return null;
  if (entry.proj == null || entry.proj < MIN_PROJ_KEEP) return entry.snap * 0.25;
  return entry.snap;
}

function minmaxByPosition(entries: Entry[], key: "snap"): number[] {
  const grouped = new Map<string, number[]>();
  entries.forEach((entry, index) => {
    const position = entry.player.position ?? "?";
    const bucket = grouped.get(position) ?? [];
    bucket.push(index);
    grouped.set(position, bucket);
  });
  const scaled = entries.map(() => 0);
  for (const indexes of grouped.values()) {
    const local = minmax(indexes.map((index) => entries[index]?.[key]));
    indexes.forEach((index, localIndex) => {
      scaled[index] = local[localIndex] ?? 0;
    });
  }
  return scaled;
}

function activeWeights(usePpg: boolean, useOwned: boolean, useUsage: boolean, useSnap: boolean) {
  const weights = { ...WEIGHTS };
  if (!usePpg) delete weights.ppg;
  if (!useOwned) delete weights.owned;
  if (!useUsage) delete weights.usage;
  if (!useSnap) delete weights.snap;
  const total = Object.values(weights).reduce((sum, value) => sum + value, 0) || 1;
  return Object.fromEntries(Object.entries(weights).map(([key, value]) => [key, value / total]));
}

function scoreEntries(
  entries: Entry[],
  usePpg: boolean,
  useOwned: boolean,
  useUsage: boolean,
  useSnap: boolean,
  superflex: boolean,
): Entry[] {
  const weights = activeWeights(usePpg, useOwned, useUsage, useSnap);
  const snapped = entries.map((entry) => ({ ...entry, snap: snapRole(entry) }));
  const scaled: Record<string, number[]> = {
    proj: minmax(entries.map((entry) => entry.proj)),
    need: minmax(entries.map((entry) => entry.need)),
    usage: minmax(entries.map((entry) => entry.usage)),
    snap: useSnap ? minmaxByPosition(snapped, "snap") : entries.map(() => 0),
    trend72: minmax(entries.map((entry) => entry.trend72)),
    trend24: minmax(entries.map((entry) => entry.trend24)),
    rank: minmax(
      entries.map((entry) => entry.rank),
      true,
    ),
    owned: useOwned ? minmax(entries.map((entry) => entry.owned)) : entries.map(() => 0),
    ppg: usePpg ? minmax(entries.map((entry) => entry.ppg)) : entries.map(() => 0),
  };
  const scored = entries.map((entry, index) => {
    let score = 0;
    for (const [key, weight] of Object.entries(weights)) {
      score += weight * (scaled[key]?.[index] ?? 0);
    }
    if (superflex && isQb(entry.player)) score += SF_QB_BONUS;
    return { ...entry, score };
  });
  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return playerName(a.player, a.playerId).localeCompare(playerName(b.player, b.playerId));
  });
  return scored;
}

function keepAvailable(
  player: Player,
  taken: Set<string>,
  points: number | null,
  trend24: number,
  trend72: number,
): boolean {
  if (taken.has(player.playerId) || !skillPositions(player) || isUnplayable(player)) return false;
  const trending = trend24 + trend72;
  if (!trending && points == null) return false;
  if (!trending && points != null && points < MIN_PROJ_KEEP) {
    if (player.searchRank == null || player.searchRank > SEARCH_RANK_KEEP) return false;
  }
  return true;
}

function buildEntry(
  player: Player,
  ctx: WaiverContext,
  scoring: Record<string, unknown> | null,
  points: number | null,
  need: number,
  usePpg: boolean,
  useOwned: boolean,
): Entry {
  const proj =
    points ??
    projectedPoints(ctx.projections[player.playerId], scoring, player.position);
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

function takeTop(ranked: Entry[]): Entry[] {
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

function withinReason(add: Entry, drop: Entry): boolean {
  if (add.proj != null && drop.proj != null) return drop.proj <= add.proj + 3;
  if (drop.proj == null) return true;
  if (add.proj == null) return drop.proj <= 3;
  return add.score + 0.05 >= drop.score;
}

function isDropProtected(entry: Entry, superflex: boolean): boolean {
  const owned = entry.owned;
  if (owned != null) {
    if (owned >= 25) return true;
    if (isQb(entry.player) && owned >= 18) return true;
    if (!isQb(entry.player) && owned >= 20) return true;
    return false;
  }
  if (isQb(entry.player) && superflex) return true;
  const rank = entry.player.searchRank;
  if (rank != null && rank <= 120) return true;
  if (isQb(entry.player) && rank != null && rank <= 250) return true;
  return false;
}

function dropSortKey(entry: Entry, bench: Set<string>): [number, number, number, number, number, number] {
  const onBench = bench.has(entry.playerId) ? 0 : 1;
  return [
    entry.proj != null ? 1 : 0,
    entry.proj ?? 0,
    entry.owned ?? 12,
    onBench,
    -(entry.player.searchRank ?? 9999),
    entry.score,
  ];
}

function compareDrop(a: Entry, b: Entry, bench: Set<string>): number {
  const left = dropSortKey(a, bench);
  const right = dropSortKey(b, bench);
  for (let index = 0; index < left.length; index += 1) {
    const delta = (left[index] ?? 0) - (right[index] ?? 0);
    if (delta !== 0) return delta;
  }
  return 0;
}

function pickDrop(
  add: Entry,
  rosterEntries: Entry[],
  bench: Set<string>,
  rosterFull: boolean,
  superflex: boolean,
): Entry | null {
  if (!rosterFull || rosterEntries.length === 0) return null;
  const pool = rosterEntries.filter((entry) => !isDropProtected(entry, superflex));
  if (pool.length === 0) return null;
  const position = add.player.position ?? "?";
  const same = pool.filter((entry) => (entry.player.position ?? "?") === position);
  const source = same.length > 0 ? same : pool;
  const reasonable = same.filter((entry) => withinReason(add, entry));
  const cands = reasonable.length > 0 ? reasonable : source;
  return cands.reduce((best, entry) => (compareDrop(entry, best, bench) < 0 ? entry : best));
}

function startingSlots(positions: string[], starters: string[]): Array<[string, string]> {
  const slots = positions.filter((slot) => !SKIP_SLOTS.has(slot));
  const filled = [...starters];
  while (filled.length < slots.length) filled.push("0");
  return slots.map((slot, index) => [slot, filled[index] ?? "0"]);
}

function benchIds(roster: SleeperRoster, starterIds: Set<string>): string[] {
  const reserve = new Set(roster.reserve ?? []);
  const taxi = new Set(roster.taxi ?? []);
  const out: string[] = [];
  for (const playerId of roster.players ?? []) {
    if (!playerId || playerId === "0" || starterIds.has(playerId) || reserve.has(playerId) || taxi.has(playerId)) {
      continue;
    }
    out.push(playerId);
  }
  return out;
}

function openRosterSlots(positions: string[], roster: SleeperRoster): number {
  const capacity = positions.filter((slot) => slot !== "IR" && slot !== "TAXI").length;
  const reserve = new Set(roster.reserve ?? []);
  const taxi = new Set(roster.taxi ?? []);
  const active = (roster.players ?? []).filter(
    (playerId) => playerId && playerId !== "0" && !reserve.has(playerId) && !taxi.has(playerId),
  );
  return Math.max(0, capacity - active.length);
}

function suggestFaabBid(
  entry: Entry,
  remaining: number | null,
  budget: number | null,
  rankIndex: number,
  marketFactor: number,
): number | null {
  if (remaining == null || remaining <= 0) return null;
  const need = entry.need;
  const score = entry.score;
  const owned = entry.owned;
  const proj = entry.proj;
  const budgetValue = budget ?? remaining;
  const market = Math.max(0.85, Math.min(1.25, marketFactor));
  let rate = 0.18 + 0.06 * Math.min(need, 1);
  if (rankIndex === 0) rate += 0.04;
  else if (rankIndex === 1) rate += 0.02;
  if (entry.trend72 && entry.trend24 && entry.trend72 >= Math.max(entry.trend24 * 2, entry.trend24 + 50)) {
    rate += 0.02;
  }
  rate = Math.min(rate, 0.28);

  let bid100: number;
  if (owned != null && owned > 0) {
    bid100 = owned * rate;
  } else {
    bid100 = 1.5 + 3 * Math.min(score, 1.2) + 2 * need;
    if (proj != null) bid100 += Math.min(Math.max(proj, 0), 15) * 0.15;
    if (rankIndex === 0) bid100 += 1.5;
    else if (rankIndex === 1) bid100 += 0.75;
  }

  let scale = 1;
  if (budgetValue <= 100) scale = budgetValue / 100;
  else if (budgetValue <= 200) scale = Math.sqrt(budgetValue / 100);

  let bid = Math.trunc(Math.round(bid100 * scale * market));
  const capPct = rankIndex === 0 ? (market >= 1.12 ? 0.18 : 0.15) : 0.12;
  bid = Math.min(bid, Math.max(1, Math.trunc(remaining * capPct)));
  bid = Math.max(1, Math.min(bid, remaining));
  if (bid >= remaining && remaining > 1 && rankIndex > 0) bid = remaining - 1;
  return bid;
}

function marketFactor(history: FaabHistory | null, myUserId: string | null): number {
  if (!history || history.bidCount < 8) return 1;
  const budget = history.budget ?? 100;
  const expected = Math.max(3, budget * 0.08);
  const leagueAvg = history.leagueAvg;
  const baseline = leagueAvg != null && leagueAvg > 0 ? leagueAvg : expected;
  const rivals = Object.entries(history.byOwner)
    .filter(([ownerId, profile]) => ownerId !== myUserId && profile.count >= 3)
    .map(([, profile]) => profile);
  let factor = 1;
  if (leagueAvg != null) {
    if (leagueAvg >= expected * 1.35) factor += 0.12;
    else if (leagueAvg >= expected * 1.15) factor += 0.06;
    else if (leagueAvg <= expected * 0.6) factor -= 0.08;
    else if (leagueAvg <= expected * 0.75) factor -= 0.04;
  }
  if (rivals.length > 0) {
    const topAvg = Math.max(...rivals.map((profile) => profile.avg));
    const topMax = Math.max(...rivals.map((profile) => profile.max));
    if (topAvg >= baseline * 1.4) factor += 0.08;
    else if (topAvg >= baseline * 1.2) factor += 0.04;
    if (topMax >= Math.max(40, budget * 0.35)) factor += 0.03;
  }
  return Math.max(0.85, Math.min(1.25, factor));
}

function tendencyLabel(profile: BidProfile | undefined, leagueAvg: number | null): string | null {
  if (!profile || profile.count <= 0) return null;
  const baseline = leagueAvg != null && leagueAvg > 0 ? leagueAvg : 8;
  if (profile.count < 4) return "quiet";
  if (profile.avg >= baseline * 1.55) return "whale";
  if (profile.avg >= baseline * 1.25 && profile.max >= Math.max(40, baseline * 5)) return "whale";
  if (profile.avg <= Math.max(baseline * 0.5, 2)) return "frugal";
  if (profile.count >= 18 && profile.avg <= baseline * 1.2) return "busy";
  return "steady";
}

function bidStyle(label: string | null): WaiverStyle | null {
  if (label === "whale") return "Aggressive";
  if (label === "steady" || label === "busy") return "Average";
  if (label === "frugal" || label === "quiet") return "Conservative";
  return null;
}

function shortName(user: SleeperLeagueUser | undefined): string {
  const raw = (user?.display_name || user?.username || "Unknown").trim();
  const parts = raw.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    const initial = parts[parts.length - 1]?.[0]?.toUpperCase();
    if (initial) return `${parts[0]} ${initial}.`;
  }
  return raw || "Unknown";
}

function dropName(player: Player, playerId: string): string {
  const first = player.firstName?.trim();
  const last = player.lastName?.trim();
  if (first && last) return `${first[0]?.toUpperCase() ?? ""}. ${last}`;
  return playerName(player, playerId);
}

function starterHurt(player: Player | undefined): boolean {
  const injury = (player?.injuryStatus ?? "").trim().toLowerCase();
  return injury === "questionable" || injury === "doubtful" || injury === "out";
}

function importanceOf(starterId: string, slots: Array<[string, string]>): number {
  let rbIndex = 0;
  for (const [slot, playerId] of slots) {
    const key = slot.toUpperCase();
    if (key === "RB") rbIndex += 1;
    if (playerId !== starterId) continue;
    if (key === "RB") return rbIndex === 1 ? 1 : 0.7;
    if (FLEX_SLOTS.has(key)) return 0.5;
    return 0.2;
  }
  return 0.2;
}

function handcuffBoost(
  player: Player,
  starterId: string,
  slots: Array<[string, string]>,
  catalog: ReadonlyMap<string, Player>,
  ranks: DailyRanks,
): number {
  const starter = catalog.get(starterId);
  const importance = importanceOf(starterId, slots);
  const offense = player.team ? (ranks.offense[player.team] ?? 0) : 0;
  const proven = ranks.proven[player.playerId] ?? 0;
  let boost = 0.35 * importance * (0.4 + 0.3 * offense + 0.3 * proven);
  if (starterHurt(starter)) boost += 0.25;
  return boost;
}

function isChartHandcuff(player: Player, startersByTeam: Map<string, string>): string | null {
  if (player.position !== "RB" || player.depthChartPosition !== "RB" || player.depthChartOrder !== 2) {
    return null;
  }
  if (!player.team) return null;
  return startersByTeam.get(player.team) ?? null;
}

function iconsFor(entry: Entry, handcuff: boolean, trending: ReadonlySet<string>, ranks: DailyRanks): WaiverIcon[] {
  const icons: WaiverIcon[] = [];
  if (handcuff) icons.push("handcuff");
  if (trending.has(entry.playerId)) icons.push("trending");
  const season = ranks.usageAvg[entry.playerId];
  if (entry.usage != null && season != null && season > 0 && entry.usage >= season * 1.2) {
    icons.push("usage_up");
  }
  return icons.slice(0, 2);
}

function bidForAdd(floor: number | null, highest: number | null, remaining: number): number | null {
  if (remaining <= 0) return null;
  let bid = floor;
  if (highest != null) {
    const over = Math.round(highest + 1);
    bid = bid == null ? over : Math.max(bid, over);
  }
  if (bid == null) return null;
  return Math.min(remaining, Math.max(bid, 1));
}

function findRoster(rosters: SleeperRoster[], userId: string): SleeperRoster | null {
  return (
    rosters.find(
      (roster) => roster.owner_id === userId || (roster.co_owners ?? []).includes(userId),
    ) ?? null
  );
}

export function evaluateLeague(ctx: WaiverContext): WaiverLeague {
  const positions = ctx.league.roster_positions ?? [];
  const scoring = ctx.league.scoring_settings ?? null;
  const settings = ctx.league.settings ?? null;
  const mine = findRoster(ctx.rosters, ctx.userId);
  const useOwned = !isDynastyLeague(settings);
  const superflex = isSuperflex(positions);
  const name = (ctx.league.name ?? ctx.league.league_id).trim();

  const mates = ctx.rosters
    .filter((roster) => roster !== mine)
    .map((roster) => {
      const user = ctx.users.find((row) => row.user_id === roster.owner_id);
      const need = rosterNeedByPosition(positions, roster.players, ctx.catalog, ctx.projections, scoring);
      const ownerId = roster.owner_id ?? "";
      return {
        name: shortName(user),
        need: needLabel(need, roster.players, ctx.catalog),
        faabLeft: faabRemaining(settings, roster),
        style: bidStyle(tendencyLabel(ctx.history?.byOwner[ownerId], ctx.history?.leagueAvg ?? null)),
        needByPos: need,
        profile: ownerId ? ctx.history?.byOwner[ownerId] : undefined,
      };
    });

  if (!mine) {
    return {
      leagueId: ctx.league.league_id,
      name,
      faabLeft: null,
      need: null,
      rosterFull: false,
      adds: [],
      leaguemates: mates.map(({ name: mateName, need, faabLeft, style }) => ({
        name: mateName,
        need,
        faabLeft,
        style,
      })),
    };
  }

  const myNeed = rosterNeedByPosition(positions, mine.players, ctx.catalog, ctx.projections, scoring);
  const taken = new Set<string>();
  for (const roster of ctx.rosters) {
    for (const playerId of roster.players ?? []) {
      if (playerId && playerId !== "0") taken.add(playerId);
    }
  }

  const faEntries: Entry[] = [];
  for (const player of ctx.catalog.values()) {
    const points = projectedPoints(ctx.projections[player.playerId], scoring, player.position);
    const trend24 = ctx.trending24.get(player.playerId) ?? 0;
    const trend72 = ctx.trending72.get(player.playerId) ?? 0;
    if (!keepAvailable(player, taken, points, trend24, trend72)) continue;
    const position = player.position ?? "?";
    let need = myNeed[position] ?? 0;
    if (points == null || points < MIN_PROJ_KEEP) need *= 0.25;
    faEntries.push(buildEntry(player, ctx, scoring, points, need, ctx.usePpg, useOwned));
  }

  const starters =
    ctx.userStarters.length > 0 ? ctx.userStarters : (mine.starters ?? []);
  const slots = startingSlots(positions, starters);
  const starterIds = new Set(slots.map(([, playerId]) => playerId).filter((playerId) => playerId && playerId !== "0"));
  const bench = new Set(benchIds(mine, starterIds));
  const rosterEntries: Entry[] = [];
  for (const playerId of [...starterIds, ...bench]) {
    const player = ctx.catalog.get(playerId);
    if (!player || !player.position || !SKILL_SET.has(player.position)) continue;
    rosterEntries.push(
      buildEntry(player, ctx, scoring, null, myNeed[player.position] ?? 0, ctx.usePpg, useOwned),
    );
  }

  const startersByTeam = new Map<string, string>();
  for (const playerId of mine.players ?? []) {
    const player = ctx.catalog.get(playerId);
    if (!player?.team || player.position !== "RB") continue;
    if (player.depthChartPosition === "RB" && player.depthChartOrder === 1) {
      startersByTeam.set(player.team, player.playerId);
    }
  }

  const useUsage = ctx.recentStats.size > 0;
  const useSnap = [...faEntries, ...rosterEntries].some((entry) => entry.snap != null);
  let pool = scoreEntries(
    [...faEntries, ...rosterEntries],
    ctx.usePpg,
    useOwned,
    useUsage,
    useSnap,
    superflex,
  );
  const faIds = new Set(faEntries.map((entry) => entry.playerId));
  pool = pool.map((entry) => {
    if (!faIds.has(entry.playerId)) return entry;
    const starterId = isChartHandcuff(entry.player, startersByTeam);
    if (!starterId) return entry;
    return {
      ...entry,
      score: entry.score + handcuffBoost(entry.player, starterId, slots, ctx.catalog, ctx.ranks),
    };
  });
  pool.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return playerName(a.player, a.playerId).localeCompare(playerName(b.player, b.playerId));
  });

  const rosterIds = new Set(rosterEntries.map((entry) => entry.playerId));
  const faRanked = takeTop(pool.filter((entry) => faIds.has(entry.playerId)));
  const rosterRanked = pool.filter((entry) => rosterIds.has(entry.playerId));
  const openSpots = openRosterSlots(positions, mine);
  const rosterFull = openSpots === 0;
  const remaining = faabRemaining(settings, mine);
  const budget = faabBudget(settings);
  const market = marketFactor(ctx.history, mine.owner_id ?? ctx.userId);

  const adds: WaiverAdd[] = faRanked.map((entry, index) => {
    const floor = remaining == null ? null : suggestFaabBid(entry, remaining, budget, index, market);
    let highest: number | null = null;
    if (remaining != null && ctx.history) {
      for (const mate of mates) {
        if (!mate.profile) continue;
        const mateNeed = mate.needByPos[entry.player.position ?? ""] ?? 0;
        if (mateNeed < 0.6) continue;
        const estimate = mate.profile.avg + mateNeed * (mate.profile.max - mate.profile.avg);
        const capped = mate.faabLeft == null ? estimate : Math.min(estimate, mate.faabLeft);
        highest = highest == null ? capped : Math.max(highest, capped);
      }
    }
    const bid = remaining == null ? null : bidForAdd(floor, highest, remaining);
    const drop = rosterFull ? pickDrop(entry, rosterRanked, bench, true, superflex) : null;
    const starterId = isChartHandcuff(entry.player, startersByTeam);
    return {
      playerId: entry.playerId,
      name: playerName(entry.player, entry.playerId),
      position: entry.player.position ?? "",
      team: entry.player.team,
      projection: entry.proj == null ? null : roundPoints(entry.proj),
      bid,
      drop: drop
        ? { playerId: drop.playerId, name: dropName(drop.player, drop.playerId) }
        : null,
      icons: iconsFor(entry, starterId != null, ctx.trendingIcon, ctx.ranks),
    };
  });

  return {
    leagueId: ctx.league.league_id,
    name,
    faabLeft: remaining,
    need: needLabel(myNeed, mine.players, ctx.catalog),
    rosterFull,
    adds,
    leaguemates: mates.map(({ name: mateName, need, faabLeft, style }) => ({
      name: mateName,
      need,
      faabLeft,
      style,
    })),
  };
}
