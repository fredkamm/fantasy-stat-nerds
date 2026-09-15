import type {
  ManagerTopPlayer,
  ManagerTopPlayerSlot,
  ManagerTopPlayers,
} from "../../shared/api/managerProfile";
import type { NormalizedMatchup } from "../../shared/domain/matchup";
import type { Player } from "../../shared/domain/player";

export type TopPlayerSeason = {
  leagueSeasonId: string;
  season?: string | null;
};

const SLOT_ORDER: ManagerTopPlayerSlot[] = ["QB", "RB", "WR/TE"];

export function computeManagerTopPlayers(input: {
  tipLeagueSeasonId: string;
  seasons: TopPlayerSeason[];
  matchups: NormalizedMatchup[];
  rosterPlayerIds: string[];
  playersById: ReadonlyMap<string, Player>;
}): ManagerTopPlayers {
  if (input.rosterPlayerIds.length === 0) return null;

  const scored = pickScoringSeason(input);
  if (!scored) return null;

  const totals = sumPlayerPoints(
    input.matchups.filter((matchup) => matchup.leagueSeasonId === scored.leagueSeasonId),
  );
  const roster = [...new Set(input.rosterPlayerIds)];
  const bestBySlot = new Map<ManagerTopPlayerSlot, ManagerTopPlayer>();

  for (const playerId of roster) {
    const meta = input.playersById.get(playerId);
    const slot = slotFor(meta);
    if (!slot) continue;
    const total = totals.get(String(playerId));
    const points = total?.points ?? 0;
    const weeks = total?.weeks.size ?? 0;
    const candidate: ManagerTopPlayer = {
      slot,
      playerId,
      fullName: meta?.fullName ?? null,
      position: meta?.position ?? null,
      team: meta?.team ?? null,
      points,
      weeks,
    };
    const current = bestBySlot.get(slot);
    if (!current || better(candidate, current)) {
      bestBySlot.set(slot, candidate);
    }
  }

  const players = SLOT_ORDER.map((slot) => bestBySlot.get(slot)).filter(
    (player): player is ManagerTopPlayer => player != null,
  );
  if (players.length === 0) return null;

  return {
    season: scored.season ?? null,
    basis: scored.basis,
    players,
  };
}

export function computeRosterPlayerPoints(input: {
  tipLeagueSeasonId: string;
  seasons: TopPlayerSeason[];
  matchups: NormalizedMatchup[];
}): Map<string, number> | null {
  const scored = pickScoringSeason(input);
  if (!scored) return null;
  const totals = sumPlayerPoints(
    input.matchups.filter((matchup) => matchup.leagueSeasonId === scored.leagueSeasonId),
  );
  const points = new Map<string, number>();
  for (const [playerId, total] of totals) {
    points.set(String(playerId), total.points);
  }
  return points;
}

function pickScoringSeason(input: {
  tipLeagueSeasonId: string;
  seasons: TopPlayerSeason[];
  matchups: NormalizedMatchup[];
}): {
  leagueSeasonId: string;
  season: string | null;
  basis: "current_season" | "previous_season";
} | null {
  const tipIndex = input.seasons.findIndex(
    (season) => season.leagueSeasonId === input.tipLeagueSeasonId,
  );
  const start = tipIndex >= 0 ? tipIndex : input.seasons.length - 1;

  for (let index = start; index >= 0; index -= 1) {
    const season = input.seasons[index];
    if (!season) continue;
    const seasonMatchups = input.matchups.filter(
      (matchup) => matchup.leagueSeasonId === season.leagueSeasonId,
    );
    if (!seasonHasPlayerPoints(seasonMatchups)) continue;
    return {
      leagueSeasonId: season.leagueSeasonId,
      season: season.season ?? null,
      basis:
        season.leagueSeasonId === input.tipLeagueSeasonId
          ? "current_season"
          : "previous_season",
    };
  }
  return null;
}

function seasonHasPlayerPoints(matchups: NormalizedMatchup[]): boolean {
  return matchups.some(
    (matchup) =>
      hasNumericPoints(matchup.home?.playersPoints) ||
      hasNumericPoints(matchup.away?.playersPoints),
  );
}

function hasNumericPoints(
  points: Record<string, number | null> | null | undefined,
): boolean {
  if (!points) return false;
  return Object.values(points).some((value) => typeof value === "number");
}

function sumPlayerPoints(
  matchups: NormalizedMatchup[],
): Map<string, { points: number; weeks: Set<number> }> {
  const totals = new Map<string, { points: number; weeks: Set<number> }>();
  for (const matchup of matchups) {
    addSide(totals, matchup.week, matchup.home?.playersPoints);
    addSide(totals, matchup.week, matchup.away?.playersPoints);
  }
  return totals;
}

function addSide(
  totals: Map<string, { points: number; weeks: Set<number> }>,
  week: number,
  points: Record<string, number | null> | null | undefined,
): void {
  if (!points) return;
  for (const [playerId, value] of Object.entries(points)) {
    if (typeof value !== "number") continue;
    const id = String(playerId);
    const current = totals.get(id) ?? { points: 0, weeks: new Set<number>() };
    current.points += value;
    current.weeks.add(week);
    totals.set(id, current);
  }
}

function slotFor(player: Player | undefined): ManagerTopPlayerSlot | null {
  const positions = [...(player?.fantasyPositions ?? []), player?.position].filter(
    (value): value is string => Boolean(value),
  );
  if (positions.includes("QB")) return "QB";
  if (positions.includes("RB")) return "RB";
  if (positions.includes("WR") || positions.includes("TE")) return "WR/TE";
  return null;
}

function better(candidate: ManagerTopPlayer, current: ManagerTopPlayer): boolean {
  if (candidate.points !== current.points) return candidate.points > current.points;
  return (
    (candidate.fullName ?? candidate.playerId).localeCompare(
      current.fullName ?? current.playerId,
    ) < 0
  );
}
