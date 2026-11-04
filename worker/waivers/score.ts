import type {
  WaiverAdd,
  WaiverAvailability,
  WaiverIcon,
  WaiverLeague,
  WaiverMate,
  WaiverSpend,
  WaiverStyle,
} from "../../shared/api/waivers";
import type { Player } from "../../shared/domain/player";
import {
  FLEX_ELIGIBLE,
  SKIP_SLOTS,
  injuryToken,
  playerName,
} from "../../shared/sleeper/slots";
import { projectedPoints, roundPoints } from "../lineup/projection";
import type { SleeperLeagueUser, SleeperRoster } from "../sleeper/schemas/league";
import type { BidProfile } from "./history";
import { faabBudget, isDynastyLeague, isFaabLeague } from "./leagueFacts";
import type { DailyRanks } from "./ranks";
import { bidForAdd, suggestFaabBid } from "./bid";
import {
  assignDrops,
  entryFcValue,
  entryRos4,
  loadFantasycalcValues,
  loadRosWeekProjections,
} from "./drops";
import {
  type Entry,
  MIN_PROJ_KEEP,
  SKILL,
  SKILL_SET,
  type StatMap,
  type WaiverContext,
  asNumber,
  buildEntry,
  isUnplayable,
  keepAvailable,
  seasonHasPpg,
  takeTop,
} from "./entries";
import { minmax, scoreEntries } from "./scoring";

export type { WaiverContext };
export { seasonHasPpg };

const FLEX_SLOTS = new Set(["FLEX", "REC_FLEX", "WRRB_FLEX", "SUPER_FLEX"]);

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
  return (
    positions.includes("SUPER_FLEX") ||
    positions.filter((slot) => slot === "QB").length >= 2
  );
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

const BLEND_DYNASTY = 0.3;
const BLEND_REDRAFT = 0.5;
const WEEK_ZERO_INJURY = new Set(["out", "doubtful", "ir"]);

function rosStub(playerId: string, player: Player): Entry {
  return {
    playerId,
    player,
    proj: null,
    trend24: 0,
    trend72: 0,
    rank: null,
    owned: null,
    ppg: null,
    usage: null,
    snap: null,
    need: 0,
    score: 0,
  };
}

function positionCoverage(
  supply: Record<string, number[]>,
  demand: Record<string, number>,
): Record<string, number> {
  const coverage: Record<string, number> = {};
  for (const pos of SKILL) {
    const ranked = [...(supply[pos] ?? [])].sort((a, b) => b - a);
    const slots = Math.max(1, demand[pos] ?? 0.5);
    const take = Math.max(1, Math.round(slots));
    const starter = ranked.slice(0, take).reduce((sum, value) => sum + value, 0);
    const bench =
      ranked.slice(take, take + 2).reduce((sum, value) => sum + value, 0) * 0.35;
    coverage[pos] = starter + bench;
  }
  return coverage;
}

function thisWeekPoints(
  playerId: string,
  player: Player,
  projections: StatMap,
  scoring: Record<string, unknown> | null,
  weekProjections: Record<string, StatMap>,
  dynasty: boolean,
  schedule: ReadonlySet<string>,
): number {
  const injury = (player.injuryStatus ?? "").trim().toLowerCase();
  // Fred's change: suspended and any other unavailable status count as 0.
  if (isUnplayable(player) || WEEK_ZERO_INJURY.has(injury)) return 0;
  if (onBye(player, schedule)) {
    if (dynasty) return entryRos4(rosStub(playerId, player), weekProjections, scoring);
    return 0;
  }
  return projectedPoints(projections[playerId], scoring, player.position) ?? 0;
}

function seasonPoints(
  playerId: string,
  player: Player,
  weekProjections: Record<string, StatMap>,
  scoring: Record<string, unknown> | null,
  fcMap: Record<string, number>,
): number {
  const entry = rosStub(playerId, player);
  const ros = entryRos4(entry, weekProjections, scoring);
  return ros * (1 + entryFcValue(entry, fcMap) / 100);
}

/** Fred's change. This-week coverage and season coverage by position. */
function rosterCoveragePair(
  rosterPositions: string[],
  playerIds: readonly string[] | null | undefined,
  catalog: ReadonlyMap<string, Player>,
  projections: StatMap,
  scoring: Record<string, unknown> | null,
  weekProjections: Record<string, StatMap>,
  fcMap: Record<string, number>,
  schedule: ReadonlySet<string>,
  dynasty: boolean,
): [Record<string, number>, Record<string, number>] {
  const demand = positionDemand(rosterPositions);
  const weekSupply: Record<string, number[]> = { QB: [], RB: [], WR: [], TE: [] };
  const seasonSupply: Record<string, number[]> = { QB: [], RB: [], WR: [], TE: [] };
  for (const playerId of playerIds ?? []) {
    if (!playerId || playerId === "0") continue;
    const player = catalog.get(playerId);
    const position = player?.position;
    if (!player || !position || !SKILL_SET.has(position)) continue;
    weekSupply[position]?.push(
      thisWeekPoints(
        playerId,
        player,
        projections,
        scoring,
        weekProjections,
        dynasty,
        schedule,
      ),
    );
    seasonSupply[position]?.push(
      seasonPoints(playerId, player, weekProjections, scoring, fcMap),
    );
  }
  return [positionCoverage(weekSupply, demand), positionCoverage(seasonSupply, demand)];
}

/** Fred's change. Weakest coverage is 1, strongest is 0. */
function percentileWeakness(values: number[]): number[] {
  const count = values.length;
  const weakness: number[] = [];
  for (const value of values) {
    let weaker = 0;
    let stronger = 0;
    for (const other of values) {
      if (other < value) weaker += 1;
      else if (other > value) stronger += 1;
    }
    if (count <= 1) {
      weakness.push(0);
      continue;
    }
    const tied = count - stronger - weaker;
    const avgRank = weaker + (tied - 1) / 2;
    weakness.push(1 - avgRank / (count - 1));
  }
  return weakness;
}

/** Fred's change. roster_id -> position need, stretched to 0..1. */
function leagueRosterNeeds(
  rosterPositions: string[],
  rosters: readonly SleeperRoster[],
  catalog: ReadonlyMap<string, Player>,
  projections: StatMap,
  scoring: Record<string, unknown> | null,
  weekProjections: Record<string, StatMap>,
  fcMap: Record<string, number>,
  schedule: ReadonlySet<string>,
  dynasty: boolean,
): Map<number, Record<string, number>> {
  const weight = dynasty ? BLEND_DYNASTY : BLEND_REDRAFT;
  const rows = [...rosters];
  const pairs = rows.map((roster) =>
    rosterCoveragePair(
      rosterPositions,
      roster.players,
      catalog,
      projections,
      scoring,
      weekProjections,
      fcMap,
      schedule,
      dynasty,
    ),
  );
  const weekWeak: Record<string, number[]> = {};
  const seasonWeak: Record<string, number[]> = {};
  for (const pos of SKILL) {
    weekWeak[pos] = percentileWeakness(pairs.map((pair) => pair[0][pos] ?? 0));
    seasonWeak[pos] = percentileWeakness(pairs.map((pair) => pair[1][pos] ?? 0));
  }
  const needs = new Map<number, Record<string, number>>();
  rows.forEach((roster, index) => {
    const blended = SKILL.map(
      (pos) =>
        weight * (weekWeak[pos]?.[index] ?? 0) +
        (1 - weight) * (seasonWeak[pos]?.[index] ?? 0),
    );
    const scaled = minmax(blended, false);
    needs.set(
      roster.roster_id,
      Object.fromEntries(SKILL.map((pos, posIndex) => [pos, scaled[posIndex] ?? 0])),
    );
  });
  return needs;
}

function emptyNeed(): Record<string, number> {
  return { QB: 0, RB: 0, WR: 0, TE: 0 };
}

/** Fred's change. Fred's row from leagueRosterNeeds. */
function rosterNeedBlend(
  roster: SleeperRoster,
  leagueNeeds: ReadonlyMap<number, Record<string, number>>,
): Record<string, number> {
  return leagueNeeds.get(roster.roster_id) ?? emptyNeed();
}

/** Fred's change. Other rosters' rows from leagueRosterNeeds. */
function leaguemateNeeds(
  rosters: readonly SleeperRoster[],
  userId: string,
  leagueNeeds: ReadonlyMap<number, Record<string, number>>,
): Map<number, Record<string, number>> {
  const mine = findRoster(rosters, userId);
  const mineId = mine?.roster_id;
  const needs = new Map<number, Record<string, number>>();
  for (const roster of rosters) {
    if (mineId != null && roster.roster_id === mineId) continue;
    needs.set(roster.roster_id, rosterNeedBlend(roster, leagueNeeds));
  }
  return needs;
}

function tendencyLabel(
  profile: BidProfile | undefined,
  leagueAvg: number | null,
): string | null {
  if (!profile || profile.count <= 0) return null;
  const baseline = leagueAvg != null && leagueAvg > 0 ? leagueAvg : 8;
  if (profile.count < 4) return "quiet";
  if (profile.avg >= baseline * 1.55) return "whale";
  if (profile.avg >= baseline * 1.25 && profile.max >= Math.max(40, baseline * 5))
    return "whale";
  if (profile.avg <= Math.max(baseline * 0.5, 2)) return "frugal";
  if (profile.count >= 18 && profile.avg <= baseline * 1.2) return "busy";
  return "steady";
}

function bidStyle(label: string | null): WaiverStyle | null {
  if (label === "whale") return "Aggressive";
  if (label === "busy") return "Active";
  if (label === "steady") return "Steady";
  if (label === "frugal") return "Conservative";
  if (label === "quiet") return "Quiet";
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

function isChartHandcuff(
  player: Player,
  startersByTeam: Map<string, string>,
): string | null {
  if (
    player.position !== "RB" ||
    player.depthChartPosition !== "RB" ||
    player.depthChartOrder !== 2
  ) {
    return null;
  }
  if (!player.team) return null;
  return startersByTeam.get(player.team) ?? null;
}

function iconsFor(
  entry: Entry,
  handcuff: boolean,
  trending: ReadonlySet<string>,
  ranks: DailyRanks,
): WaiverIcon[] {
  const icons: WaiverIcon[] = [];
  if (handcuff) icons.push("handcuff");
  if (trending.has(entry.playerId)) icons.push("trending");
  const season = ranks.usageAvg[entry.playerId];
  if (
    entry.usage != null &&
    season != null &&
    season > 0 &&
    entry.usage >= season * 1.2
  ) {
    icons.push("usage_up");
  }
  return icons.slice(0, 2);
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
    if (
      !playerId ||
      playerId === "0" ||
      starterIds.has(playerId) ||
      reserve.has(playerId) ||
      taxi.has(playerId)
    ) {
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
    (playerId) =>
      playerId && playerId !== "0" && !reserve.has(playerId) && !taxi.has(playerId),
  );
  return Math.max(0, capacity - active.length);
}

const NEED_THRESHOLD = 0.35;
const SOFT_LEAN_FLOOR = 0.18;

function onBye(
  player: Player | null | undefined,
  schedule: ReadonlySet<string>,
): boolean {
  const team = player?.team?.trim();
  return Boolean(team && schedule.size > 0 && !schedule.has(team.toUpperCase()));
}

function rosterChaseScores(
  roster: SleeperRoster,
  leagueNeeds: ReadonlyMap<number, Record<string, number>>,
): Record<string, number> {
  return rosterNeedBlend(roster, leagueNeeds);
}

function rankedNeeds(
  needByPos: Record<string, number>,
  limit = 3,
): Array<[string, number]> {
  const ordered = Object.entries(needByPos).sort(
    (a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0),
  );
  const strong = ordered.filter(([, score]) => score >= NEED_THRESHOLD);
  if (strong.length > 0) return strong.slice(0, limit);
  if (ordered.length > 0 && (ordered[0]?.[1] ?? 0) >= SOFT_LEAN_FLOOR)
    return ordered.slice(0, 1);
  return [];
}

function spendShares(profile: BidProfile): WaiverSpend[] {
  return (["QB", "RB", "WR", "TE"] as const)
    .map((pos) => ({
      pos,
      pct:
        profile.spent > 0
          ? Math.round((100 * (profile.spentByPos[pos] ?? 0)) / profile.spent)
          : 0,
    }))
    .sort((a, b) => b.pct - a.pct || a.pos.localeCompare(b.pos));
}

function availabilityTag(
  player: Player,
  playing: ReadonlySet<string>,
): WaiverAvailability["tag"] | null {
  const injury = injuryToken(player);
  if (injury === "out") return "Out";
  if (injury === "ir") return "IR";
  if (injury === "sus") return "Sus";
  if (injury === "pup") return "PUP";
  const team = player.team?.trim().toUpperCase();
  if (playing.size > 0 && team && !playing.has(team)) return "Bye";
  return null;
}

function outOrBye(
  playerIds: readonly string[] | null | undefined,
  catalog: ReadonlyMap<string, Player>,
  playing: ReadonlySet<string>,
): WaiverAvailability[] {
  const rows: WaiverAvailability[] = [];
  for (const playerId of playerIds ?? []) {
    if (!playerId || playerId === "0") continue;
    const player = catalog.get(playerId);
    if (!player) continue;
    const tag = availabilityTag(player, playing);
    if (!tag) continue;
    rows.push({
      name: playerName(player, playerId),
      pos: player.position ?? "",
      team: player.team,
      tag,
    });
  }
  const order = { Out: 0, IR: 1, Sus: 2, PUP: 3, Bye: 4 };
  rows.sort((a, b) => order[a.tag] - order[b.tag] || a.name.localeCompare(b.name));
  return rows;
}

function mateBid(profile: BidProfile | undefined): {
  avgBid: number | null;
  bidsWon: number | null;
  maxBid: number | null;
  winPct: number | null;
  spentByPos: WaiverSpend[] | null;
} {
  if (!profile || profile.count <= 0) {
    return { avgBid: null, bidsWon: null, maxBid: null, winPct: null, spentByPos: null };
  }
  const decided = profile.wins + profile.fails;
  return {
    avgBid: Math.round(profile.avg),
    bidsWon: profile.wins,
    maxBid: profile.max,
    winPct: decided > 0 ? Math.round((100 * profile.wins) / decided) : null,
    spentByPos: spendShares(profile),
  };
}

function findRoster(
  rosters: readonly SleeperRoster[],
  userId: string,
): SleeperRoster | null {
  return (
    rosters.find(
      (roster) => roster.owner_id === userId || (roster.co_owners ?? []).includes(userId),
    ) ?? null
  );
}

function toMate(
  ctx: WaiverContext,
  roster: SleeperRoster,
  self: boolean,
  scores: Record<string, number>,
): WaiverMate {
  const userId = self ? ctx.userId : roster.owner_id;
  const user =
    ctx.users.find((row) => row.user_id === userId) ??
    ctx.users.find((row) => row.user_id === roster.owner_id);
  const ownerId = roster.owner_id ?? "";
  const profile = ownerId ? ctx.history?.byOwner[ownerId] : undefined;
  return {
    name: shortName(user),
    avatar: user?.avatar ?? null,
    self,
    needs: rankedNeeds(scores)
      .slice(0, 2)
      .map(([pos]) => pos),
    faabLeft: faabRemaining(ctx.league.settings ?? null, roster),
    style: bidStyle(tendencyLabel(profile, ctx.history?.leagueAvg ?? null)),
    ...mateBid(profile),
    outOrBye: outOrBye(roster.players, ctx.catalog, ctx.playingTeams),
  };
}

const DEFENSIVE_SLOTS = new Set(["DL", "LB", "DB", "IDP_FLEX", "DE", "DT", "CB", "S"]);

/** Two-way players (DB/WR) rank as offense when the league has no IDP slots. */
function offenseForSkillOnlyLeague(player: Player, rosterPositions: string[]): Player {
  if (rosterPositions.some((slot) => DEFENSIVE_SLOTS.has(slot))) return player;
  if (player.position && SKILL_SET.has(player.position)) return player;
  const offense = player.fantasyPositions.find((position) => SKILL_SET.has(position));
  if (!offense) return player;
  return { ...player, position: offense };
}

function byFaabLeft(a: WaiverMate, b: WaiverMate): number {
  if (a.self !== b.self) return a.self ? 1 : -1;
  const left = a.faabLeft ?? Number.NEGATIVE_INFINITY;
  const right = b.faabLeft ?? Number.NEGATIVE_INFINITY;
  if (left !== right) return right - left;
  return a.name.localeCompare(b.name);
}

export async function evaluateLeague(ctx: WaiverContext): Promise<WaiverLeague> {
  const positions = ctx.league.roster_positions ?? [];
  const scoring = ctx.league.scoring_settings ?? null;
  const settings = ctx.league.settings ?? null;
  const mine = findRoster(ctx.rosters, ctx.userId);
  const dynasty = isDynastyLeague(settings);
  const useOwned = !dynasty;
  const superflex = isSuperflex(positions);
  const name = (ctx.league.name ?? ctx.league.league_id).trim();

  let fcMap: Record<string, number> | null = null;
  try {
    fcMap = await loadFantasycalcValues(ctx.league);
  } catch (error) {
    if (
      !(error instanceof Error) ||
      !error.message.startsWith("FantasyCalc fetch failed")
    ) {
      throw error;
    }
  }
  const fcValues = fcMap ?? {};
  const weekProjections = await loadRosWeekProjections(
    ctx.client,
    ctx.season,
    ctx.week,
    ctx.projections,
  );
  // Fred's change: one league-relative need map, then each roster's row.
  const leagueNeeds = leagueRosterNeeds(
    positions,
    ctx.rosters,
    ctx.catalog,
    ctx.projections,
    scoring,
    weekProjections,
    fcValues,
    ctx.playingTeams,
    dynasty,
  );
  const mateNeeds = leaguemateNeeds(ctx.rosters, ctx.userId, leagueNeeds);
  const mates = ctx.rosters
    .map((roster) => {
      const self = roster === mine;
      const scores = self
        ? rosterChaseScores(roster, leagueNeeds)
        : (mateNeeds.get(roster.roster_id) ?? emptyNeed());
      return toMate(ctx, roster, self, scores);
    })
    .sort(byFaabLeft);

  if (!mine) {
    return {
      leagueId: ctx.league.league_id,
      name,
      faabLeft: null,
      need: null,
      rosterFull: false,
      openSpots: 0,
      adds: [],
      leaguemates: mates,
    };
  }

  const myNeed = rosterNeedBlend(mine, leagueNeeds);
  const taken = new Set<string>();
  for (const roster of ctx.rosters) {
    for (const playerId of roster.players ?? []) {
      if (playerId && playerId !== "0") taken.add(playerId);
    }
  }

  const faEntries: Entry[] = [];
  for (const raw of ctx.catalog.values()) {
    const player = offenseForSkillOnlyLeague(raw, positions);
    const points = projectedPoints(
      ctx.projections[player.playerId],
      scoring,
      player.position,
    );
    const trend24 = ctx.trending24.get(player.playerId) ?? 0;
    const trend72 = ctx.trending72.get(player.playerId) ?? 0;
    if (!keepAvailable(player, taken, points, trend24, trend72)) continue;
    const position = player.position ?? "?";
    let need = myNeed[position] ?? 0;
    if (points == null || points < MIN_PROJ_KEEP) need *= 0.25;
    faEntries.push(buildEntry(player, ctx, scoring, points, need, ctx.usePpg, useOwned));
  }

  const starters = ctx.userStarters.length > 0 ? ctx.userStarters : (mine.starters ?? []);
  const slots = startingSlots(positions, starters);
  const starterIds = new Set(
    slots
      .map(([, playerId]) => playerId)
      .filter((playerId) => playerId && playerId !== "0"),
  );
  const benchList = benchIds(mine, starterIds);
  const rosterEntries: Entry[] = [];
  for (const playerId of [...starterIds, ...benchList]) {
    const player = ctx.catalog.get(playerId);
    if (!player || !player.position || !SKILL_SET.has(player.position)) continue;
    rosterEntries.push(
      buildEntry(
        player,
        ctx,
        scoring,
        null,
        myNeed[player.position] ?? 0,
        ctx.usePpg,
        useOwned,
      ),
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
      score:
        entry.score +
        handcuffBoost(entry.player, starterId, slots, ctx.catalog, ctx.ranks),
    };
  });
  pool.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return playerName(a.player, a.playerId).localeCompare(
      playerName(b.player, b.playerId),
    );
  });

  const rosterIds = new Set(rosterEntries.map((entry) => entry.playerId));
  const faRanked = takeTop(pool.filter((entry) => faIds.has(entry.playerId)));
  const rosterRanked = pool.filter((entry) => rosterIds.has(entry.playerId));
  const openSpots = openRosterSlots(positions, mine);
  const rosterFull = openSpots === 0;
  const remaining = faabRemaining(settings, mine);
  const budget = faabBudget(settings);

  const drops =
    rosterFull && fcMap != null
      ? await assignDrops(faRanked, rosterRanked, starterIds, ctx.league, scoring, {
          client: ctx.client,
          season: ctx.season,
          week: ctx.week,
          currentWeek: ctx.projections,
        })
      : new Map<string, Entry>();

  const adds: WaiverAdd[] = faRanked.map((entry, index) => {
    const suggested =
      remaining == null ? null : suggestFaabBid(entry, remaining, budget, index);
    const bid = remaining == null ? null : bidForAdd(suggested, remaining);
    const drop = rosterFull ? (drops.get(entry.playerId) ?? null) : null;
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
    need: mates.find((mate) => mate.self)?.needs[0] ?? null,
    rosterFull,
    openSpots,
    adds,
    leaguemates: mates,
  };
}
