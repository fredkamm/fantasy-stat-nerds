import type { Player } from "../../shared/domain/player";
import type {
  LineupIdea,
  LineupLeague,
  LineupPlayer,
  LineupProblem,
  LineupReason,
  LineupSignal,
  LineupTiming,
} from "../../shared/api/lineup";
import { SKIP_SLOTS, TIMING_FLEX_SLOTS, slotEligible } from "../../shared/sleeper/slots";
import type { SleeperStatMap } from "../sleeper/schemas/week";
import { projectedPoints, roundPoints } from "./projection";
import { gameForTeam, type TeamGame } from "./schedule";
import {
  isSoftMatchup,
  isUsageUp,
  pointsAllowedByDefense,
  type PriorWeek,
} from "./signals";

const UPGRADE_THRESHOLD_POINTS = 1;
const MAX_BENCH = 5;
const MAX_IDEAS = 2;

const HARD_INJURY: Record<string, LineupReason> = {
  out: "out",
  ir: "ir",
  pup: "pup",
  sus: "suspended",
  na: "inactive",
  cov: "covid",
  dnr: "dnr",
};

const SOFT_INJURY: Record<string, LineupReason> = {
  doubtful: "doubtful",
  questionable: "questionable",
};

const BENCH_OK = new Set<LineupReason | null>([null, "questionable", "doubtful"]);
const GAIN_REASONS = new Set<LineupReason>(["questionable", "doubtful", "upgrade"]);
const STATUS_INACTIVE = new Set(["inactive", "injured reserve", "non football injury"]);

type SlotStarter = {
  slot: string;
  playerId: string | null;
  player: Player | null;
  reason: LineupReason | null;
  projection: number | null;
  locked: boolean;
};

export type LeagueCheckInput = {
  leagueId: string;
  name: string;
  rosterPositions: string[] | null | undefined;
  scoring: Record<string, unknown> | null;
  starters: string[] | null | undefined;
  players: string[] | null | undefined;
  reserve: string[] | null | undefined;
  taxi: string[] | null | undefined;
  rosterFound: boolean;
  catalog: ReadonlyMap<string, Player>;
  projections: SleeperStatMap | null;
  projectionsAvailable: boolean;
  schedule: ReadonlyMap<string, TeamGame>;
  priorWeeks: readonly PriorWeek[];
  usageShares: ReadonlyMap<string, number>;
};

function playerPositions(player: Player | null): string[] {
  if (!player) return [];
  const positions = [...player.fantasyPositions];
  if (player.position) positions.push(player.position);
  return positions;
}

function playerName(player: Player | null, playerId: string): string {
  if (player?.fullName) return player.fullName;
  const combined = `${player?.firstName ?? ""} ${player?.lastName ?? ""}`.trim();
  if (combined) return combined;
  if (player?.position === "DEF" || /^[A-Za-z]+$/.test(playerId)) {
    return `${player?.team ?? playerId} DEF`;
  }
  return playerId;
}

function starterReason(
  playerId: string | null,
  player: Player | null,
  teamsInWeek: ReadonlySet<string>,
): LineupReason | null {
  if (!playerId || playerId === "0") return "empty";
  if (!player) return "unknown_player";
  const team = player.team?.trim();
  if (!team) return "no_team";
  if (teamsInWeek.size > 0 && !teamsInWeek.has(team.toUpperCase())) return "bye";
  const injury = (player.injuryStatus ?? "").trim().toLowerCase();
  if (HARD_INJURY[injury]) return HARD_INJURY[injury];
  if (SOFT_INJURY[injury]) return SOFT_INJURY[injury];
  const status = (player.status ?? "").trim().toLowerCase();
  if (STATUS_INACTIVE.has(status)) return "inactive";
  if (player.active === false) return "inactive";
  return null;
}

function projectionFor(
  playerId: string | null,
  player: Player | null,
  projections: SleeperStatMap | null,
  scoring: Record<string, unknown> | null,
  available: boolean,
): number | null {
  if (!available || !playerId || !projections) return null;
  const raw = projectedPoints(projections[playerId], scoring, player?.position ?? null);
  if (raw == null) return null;
  return roundPoints(raw);
}

function toLineupPlayer(
  playerId: string,
  player: Player | null,
  projection: number | null,
  schedule: ReadonlyMap<string, TeamGame>,
): LineupPlayer {
  const game = gameForTeam(schedule, player?.team);
  return {
    playerId,
    name: playerName(player, playerId),
    position: player?.position ?? null,
    game: game
      ? { opponent: game.opponent, home: game.home, kickoff: game.kickoff }
      : null,
    projection,
  };
}

function startingPairs(
  positions: string[] | null | undefined,
  starters: string[] | null | undefined,
): Array<[string, string]> {
  const slots = (positions ?? []).filter((slot) => !SKIP_SLOTS.has(slot.toUpperCase()));
  const ids = [...(starters ?? [])];
  while (ids.length < slots.length) ids.push("0");
  return slots.map((slot, index) => [slot, ids[index] ?? "0"]);
}

function benchIds(
  players: string[] | null | undefined,
  starterIds: Set<string>,
  reserve: string[] | null | undefined,
  taxi: string[] | null | undefined,
): string[] {
  const held = new Set([...(reserve ?? []), ...(taxi ?? [])]);
  const out: string[] = [];
  for (const playerId of players ?? []) {
    if (!playerId || playerId === "0" || starterIds.has(playerId) || held.has(playerId))
      continue;
    out.push(playerId);
  }
  return out;
}

function signalsFor(
  benchId: string,
  starterId: string,
  position: string | null,
  opponent: string | null,
  shares: ReadonlyMap<string, number>,
  allowed: Map<string, Map<string, number>>,
): LineupSignal[] {
  const signals: LineupSignal[] = [];
  if (isUsageUp(shares.get(benchId), shares.get(starterId))) signals.push("usage_up");
  if (isSoftMatchup(opponent, position, allowed)) signals.push("soft_matchup");
  return signals;
}

export function checkLeague(input: LeagueCheckInput): LineupLeague {
  if (!input.rosterFound) {
    return {
      leagueId: input.leagueId,
      name: input.name,
      status: "no_roster",
      problems: [],
      timing: [],
      ideas: [],
    };
  }

  const teamsInWeek = new Set(input.schedule.keys());
  const pairs = startingPairs(input.rosterPositions, input.starters);
  const starterIds = new Set(
    pairs.map(([, playerId]) => playerId).filter((id) => id && id !== "0"),
  );
  const bench = benchIds(input.players, starterIds, input.reserve, input.taxi);
  const allowed = pointsAllowedByDefense(input.catalog, input.scoring, input.priorWeeks);

  const slots: SlotStarter[] = pairs.map(([slot, playerId]) => {
    const empty = !playerId || playerId === "0";
    const player = empty ? null : (input.catalog.get(playerId) ?? null);
    const game = gameForTeam(input.schedule, player?.team);
    return {
      slot,
      playerId: empty ? null : playerId,
      player,
      reason: starterReason(empty ? null : playerId, player, teamsInWeek),
      projection: projectionFor(
        empty ? null : playerId,
        player,
        input.projections,
        input.scoring,
        input.projectionsAvailable,
      ),
      locked: Boolean(player && game?.locked),
    };
  });

  const openSlots = slots.filter((slot) => !slot.locked);

  const problems: LineupProblem[] = [];
  const upgraded = new Set<string>();
  for (const slot of openSlots) {
    const options = benchOptions(slot.slot, bench, input, teamsInWeek);
    let reason = slot.reason;
    let swaps = options;
    if (!reason) {
      if (!input.projectionsAvailable) continue;
      swaps = options.filter(
        (option) =>
          option.projection != null &&
          slot.projection != null &&
          roundPoints(option.projection - slot.projection) > UPGRADE_THRESHOLD_POINTS,
      );
      if (swaps.length === 0) continue;
      reason = "upgrade";
      if (slot.playerId) upgraded.add(slot.playerId);
    }
    problems.push({
      slot: slot.slot,
      reason,
      starter:
        slot.playerId == null
          ? null
          : toLineupPlayer(slot.playerId, slot.player, slot.projection, input.schedule),
      swaps: swaps.slice(0, MAX_BENCH).map((option) => ({
        ...toLineupPlayer(
          option.playerId,
          option.player,
          option.projection,
          input.schedule,
        ),
        gain: swapGain(reason, slot.projection, option.projection),
      })),
    });
  }

  const timing = checkTiming(openSlots, input.schedule);
  const ideas = input.projectionsAvailable
    ? checkIdeas(openSlots, bench, input, teamsInWeek, allowed, upgraded)
    : [];

  const status =
    problems.length > 0 || timing.length > 0
      ? "needs_attention"
      : ideas.length > 0
        ? "close_call"
        : "all_set";

  return {
    leagueId: input.leagueId,
    name: input.name,
    status,
    problems,
    timing,
    ideas,
  };
}

type BenchOption = {
  playerId: string;
  player: Player | null;
  projection: number | null;
};

function benchOptions(
  slot: string,
  bench: readonly string[],
  input: LeagueCheckInput,
  teamsInWeek: ReadonlySet<string>,
): BenchOption[] {
  const options: BenchOption[] = [];
  for (const playerId of bench) {
    const player = input.catalog.get(playerId) ?? null;
    if (!player || !slotEligible(slot, playerPositions(player))) continue;
    const game = gameForTeam(input.schedule, player.team);
    if (game?.locked) continue;
    const reason = starterReason(playerId, player, teamsInWeek);
    if (!BENCH_OK.has(reason)) continue;
    options.push({
      playerId,
      player,
      projection: projectionFor(
        playerId,
        player,
        input.projections,
        input.scoring,
        input.projectionsAvailable,
      ),
    });
  }
  options.sort((a, b) => {
    if (a.projection == null && b.projection == null) {
      return playerName(a.player, a.playerId).localeCompare(
        playerName(b.player, b.playerId),
      );
    }
    if (a.projection == null) return 1;
    if (b.projection == null) return -1;
    if (a.projection !== b.projection) return b.projection - a.projection;
    return playerName(a.player, a.playerId).localeCompare(
      playerName(b.player, b.playerId),
    );
  });
  return options;
}

function swapGain(
  reason: LineupReason,
  starter: number | null,
  bench: number | null,
): number | null {
  if (!GAIN_REASONS.has(reason) || starter == null || bench == null) return null;
  const gain = roundPoints(bench - starter);
  return gain > 0 ? gain : null;
}

/** Questionable and doubtful players are still starting, so kickoff order still applies. */
function blocksTiming(reason: LineupReason | null): boolean {
  return reason != null && reason !== "questionable" && reason !== "doubtful";
}

function checkTiming(
  slots: readonly SlotStarter[],
  schedule: ReadonlyMap<string, TeamGame>,
): LineupTiming[] {
  const flexSlots = new Set<string>(TIMING_FLEX_SLOTS);
  const used = new Set<string>();
  const timing: LineupTiming[] = [];
  const flexCandidates = slots
    .map((flex, index) => ({ flex, index }))
    .filter(
      ({ flex }) =>
        flexSlots.has(flex.slot.toUpperCase()) &&
        !blocksTiming(flex.reason) &&
        flex.playerId,
    )
    .sort((a, b) => {
      const aKick = gameForTeam(schedule, a.flex.player?.team)?.kickoff ?? null;
      const bKick = gameForTeam(schedule, b.flex.player?.team)?.kickoff ?? null;
      if (aKick == null && bKick == null) return a.index - b.index;
      if (aKick == null) return 1;
      if (bKick == null) return -1;
      if (aKick !== bKick) return aKick - bKick;
      return a.index - b.index;
    });
  for (const { flex } of flexCandidates) {
    const flexKick = gameForTeam(schedule, flex.player?.team)?.kickoff ?? null;
    if (flexKick == null) continue;
    let best: SlotStarter | null = null;
    let bestKick = -1;
    for (const regular of slots) {
      if (
        regular.playerId == null ||
        used.has(regular.playerId) ||
        flexSlots.has(regular.slot.toUpperCase())
      )
        continue;
      if (blocksTiming(regular.reason) || regular.playerId === flex.playerId) continue;
      const kick = gameForTeam(schedule, regular.player?.team)?.kickoff ?? null;
      if (kick == null || !(flexKick < kick) || kick < bestKick) continue;
      if (!slotEligible(regular.slot, playerPositions(flex.player))) continue;
      if (!slotEligible(flex.slot, playerPositions(regular.player))) continue;
      best = regular;
      bestKick = kick;
    }
    const chosen = best;
    const flexPlayerId = flex.playerId;
    const regularPlayerId = chosen?.playerId;
    if (!chosen || !flexPlayerId || !regularPlayerId) continue;
    used.add(regularPlayerId);
    timing.push({
      flexSlot: flex.slot,
      flex: toLineupPlayer(flexPlayerId, flex.player, flex.projection, schedule),
      regularSlot: chosen.slot,
      regular: toLineupPlayer(
        regularPlayerId,
        chosen.player,
        chosen.projection,
        schedule,
      ),
    });
  }
  return timing;
}

function checkIdeas(
  slots: readonly SlotStarter[],
  bench: readonly string[],
  input: LeagueCheckInput,
  teamsInWeek: ReadonlySet<string>,
  allowed: Map<string, Map<string, number>>,
  upgraded: ReadonlySet<string>,
): LineupIdea[] {
  const pairs: LineupIdea[] = [];
  for (const slot of slots) {
    if (
      slot.reason ||
      !slot.playerId ||
      slot.projection == null ||
      upgraded.has(slot.playerId)
    )
      continue;
    for (const option of benchOptions(slot.slot, bench, input, teamsInWeek)) {
      if (option.projection == null) continue;
      const gap = roundPoints(option.projection - slot.projection);
      if (Math.abs(gap) > UPGRADE_THRESHOLD_POINTS) continue;
      const opponent = gameForTeam(input.schedule, option.player?.team)?.opponent ?? null;
      const signals = signalsFor(
        option.playerId,
        slot.playerId,
        option.player?.position ?? null,
        opponent,
        input.usageShares,
        allowed,
      );
      if (signals.length === 0) continue;
      pairs.push({
        slot: slot.slot,
        bench: toLineupPlayer(
          option.playerId,
          option.player,
          option.projection,
          input.schedule,
        ),
        starter: toLineupPlayer(
          slot.playerId,
          slot.player,
          slot.projection,
          input.schedule,
        ),
        gap,
        signals,
      });
    }
  }

  pairs.sort((a, b) => b.gap - a.gap);
  const usedStarters = new Set<string>();
  const usedBench = new Set<string>();
  const ideas: LineupIdea[] = [];
  for (const idea of pairs) {
    if (ideas.length >= MAX_IDEAS) break;
    if (usedStarters.has(idea.starter.playerId) || usedBench.has(idea.bench.playerId))
      continue;
    usedStarters.add(idea.starter.playerId);
    usedBench.add(idea.bench.playerId);
    ideas.push(idea);
  }
  return ideas;
}
