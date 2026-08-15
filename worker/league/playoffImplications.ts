/**
 * Current-season playoff implications assembly.
 */

import type { PlayoffImplicationsResponse } from "../../shared/api/playoffImplications";
import type { SeasonManagerRef } from "../../shared/api/seasons";
import type { LeagueMembershipResolutionDto } from "../../shared/api/membership";
import type { NormalizedMatchup } from "../../shared/domain/matchup";
import {
  computePlayoffImplications,
  detectPlayoffImplicationsSupport,
  type ImplicationTeamInput,
  type RemainingGameInput,
} from "../analytics/playoffImplications";
import { computeManagerSeasonStats } from "../analytics/season";
import { nflRegularSeasonUnderway, resolveRemainingRegularWeeks } from "../history/weekBounds";
import { RequestMemo } from "../history/memo";
import { createMemoizedSleeper } from "../history/memoizedClient";
import { normalizeLeague, normalizeMatchupEntries, pairNormalizedMatchups } from "../normalize";
import type { SleeperClient } from "../sleeper/client";
import { mapWithConcurrency } from "../sleeper/concurrency";
import {
  assembleLeagueAnalyticsContext,
  DEFAULT_WEEK_CONCURRENCY,
  type LeagueAnalyticsContext,
} from "./assembleContext";
import { SeasonNotFoundError } from "./seasons";

type LabelFn = (managerId: string | null | undefined) => {
  displayName: string | null;
  username: string | null;
};

function labelFactory(membership: LeagueMembershipResolutionDto | null): LabelFn {
  return (managerId) => {
    if (!managerId) return { displayName: null, username: null };
    const manager = membership?.managers.find((m) => m.managerId === managerId);
    return {
      displayName: manager?.currentDisplayName ?? null,
      username: manager?.currentUsername ?? null,
    };
  };
}

function managerRef(
  managerId: string | null | undefined,
  labelFor: LabelFn,
  extras?: Partial<SeasonManagerRef>,
): SeasonManagerRef {
  const labels = labelFor(managerId);
  return {
    managerId: managerId ?? null,
    displayName: labels.displayName,
    username: labels.username,
    rosterSlotId: extras?.rosterSlotId ?? null,
    franchiseId: extras?.franchiseId ?? null,
    teamName: extras?.teamName ?? null,
  };
}

function teamNameFor(
  membership: LeagueMembershipResolutionDto | null,
  managerId: string | null,
  leagueSeasonId: string,
): string | null {
  if (!managerId || !membership) return null;
  const manager = membership.managers.find((m) => m.managerId === managerId);
  const snap = manager?.seasons.find((s) => s.leagueSeasonId === leagueSeasonId);
  return snap?.teamName ?? null;
}

function franchiseFor(
  membership: LeagueMembershipResolutionDto | null,
  managerId: string | null,
  rosterSlotId: number,
): string | null {
  if (!membership) return null;
  const bySlot = membership.franchises.find((f) => f.rosterSlotId === rosterSlotId);
  if (bySlot) return bySlot.franchiseId;
  if (!managerId) return null;
  return (
    membership.managers.find((m) => m.managerId === managerId)?.seasons.find((s) => s.franchiseId)
      ?.franchiseId ?? null
  );
}

function resolveSeason(
  ctx: LeagueAnalyticsContext,
  seasonParam: string,
) {
  const raw = seasonParam.trim();
  if (!raw) throw new SeasonNotFoundError("Season is required.");
  if (raw === "current") {
    const current =
      ctx.seasons.find((s) => s.isCurrentSeason) ??
      ctx.seasons[ctx.seasons.length - 1] ??
      null;
    if (!current) throw new SeasonNotFoundError("No seasons found for this league.");
    return current;
  }
  const bySeason = ctx.seasons.find((s) => s.season === raw);
  if (bySeason) return bySeason;
  const byId = ctx.seasons.find((s) => s.leagueSeasonId === raw);
  if (byId) return byId;
  throw new SeasonNotFoundError(`Season ${raw} was not found in this league history.`);
}

function emptyResponse(
  ctx: LeagueAnalyticsContext,
  season: { season: string | null; leagueSeasonId: string },
  extras: Partial<PlayoffImplicationsResponse> & {
    support: PlayoffImplicationsResponse["support"];
    unsupportedReason: string | null;
  },
): PlayoffImplicationsResponse {
  return {
    league: ctx.league,
    season: season.season,
    leagueSeasonId: season.leagueSeasonId,
    support: extras.support,
    unsupportedReason: extras.unsupportedReason,
    currentWeek: extras.currentWeek ?? null,
    completedWeek: extras.completedWeek ?? null,
    remainingRegularWeeks: extras.remainingRegularWeeks ?? [],
    playoffWeekStart: extras.playoffWeekStart ?? null,
    playoffSlots: extras.playoffSlots ?? null,
    tiebreakMode: extras.tiebreakMode ?? "unknown",
    tiebreakDisclosure:
      extras.tiebreakDisclosure ??
      "Tiebreak behavior is not applied to clinch or elimination claims.",
    scheduleKnown: extras.scheduleKnown ?? false,
    scenariosEvaluated: extras.scenariosEvaluated ?? null,
    enumerationCapped: extras.enumerationCapped ?? false,
    teams: extras.teams ?? [],
    whatMattersThisWeek: extras.whatMattersThisWeek ?? [],
    warnings: [...ctx.warnings, ...(extras.warnings ?? [])],
    partialData: ctx.partialData || Boolean(extras.partialData),
    requestSummary: ctx.requestSummary,
  };
}

function remainingFromMatchup(matchup: NormalizedMatchup): RemainingGameInput | null {
  if (matchup.stage !== "regular") return null;
  if (matchup.countsAsGame) return null;
  if (matchup.kind !== "two_team" && matchup.kind !== "incomplete") return null;
  const homeId = matchup.home?.rosterSlotId;
  const awayId = matchup.away?.rosterSlotId;
  if (homeId == null || awayId == null || homeId < 0 || awayId < 0) return null;
  return {
    week: matchup.week,
    homeRosterSlotId: homeId,
    awayRosterSlotId: awayId,
  };
}

async function loadFutureRegularMatchups(
  client: SleeperClient,
  leagueSeasonId: string,
  seasonLabel: string | null,
  settings: Record<string, unknown> | null,
  weeks: number[],
  ownersByRoster: Map<number, string | null>,
): Promise<NormalizedMatchup[]> {
  if (weeks.length === 0) return [];
  const memo = new RequestMemo();
  const sleeper = createMemoizedSleeper(client, memo);
  const entries = await mapWithConcurrency(weeks, DEFAULT_WEEK_CONCURRENCY, async (week) => {
    const dtos = await sleeper.getLeagueMatchups(leagueSeasonId, week);
    return normalizeMatchupEntries(dtos, {
      leagueSeasonId,
      season: seasonLabel,
      week,
      ownersByRoster,
    });
  });
  const paired: NormalizedMatchup[] = [];
  for (const weekEntries of entries) {
    paired.push(
      ...pairNormalizedMatchups(weekEntries, {
        settings,
        winnersBracket: undefined,
        losersBracket: undefined,
      }),
    );
  }
  return paired;
}

export async function buildPlayoffImplications(
  client: SleeperClient,
  leagueId: string,
  seasonParam: string,
): Promise<PlayoffImplicationsResponse> {
  const ctx = await assembleLeagueAnalyticsContext(client, leagueId);
  const season = resolveSeason(ctx, seasonParam);
  const labelFor = labelFactory(ctx.membership);

  if (!season.isCurrentSeason) {
    return emptyResponse(ctx, season, {
      support: "unsupported",
      unsupportedReason: "Playoff implications are only calculated for the current NFL season.",
    });
  }

  const rawLeague = await client.getLeague(season.leagueSeasonId);
  const league = normalizeLeague(rawLeague);
  const support = detectPlayoffImplicationsSupport(league.settings);

  const nflState = await client.getNflState();
  const currentWeek = nflState.week != null ? Math.trunc(nflState.week) : null;

  if (!nflRegularSeasonUnderway(nflState)) {
    return emptyResponse(ctx, season, {
      support: "unsupported",
      unsupportedReason: "Regular season has not started.",
      currentWeek,
      playoffWeekStart: support.playoffWeekStart,
      playoffSlots: support.playoffSlots,
      tiebreakMode: support.tiebreakMode,
    });
  }

  if (!support.supported) {
    return emptyResponse(ctx, season, {
      support: "unsupported",
      unsupportedReason: support.reason,
      currentWeek,
      playoffWeekStart: support.playoffWeekStart,
      playoffSlots: support.playoffSlots,
      tiebreakMode: support.tiebreakMode,
    });
  }

  if (
    currentWeek != null &&
    support.playoffWeekStart != null &&
    currentWeek >= support.playoffWeekStart
  ) {
    return emptyResponse(ctx, season, {
      support: "unsupported",
      unsupportedReason: "Regular season is complete or playoffs have started for this league.",
      currentWeek,
      playoffWeekStart: support.playoffWeekStart,
      playoffSlots: support.playoffSlots,
      tiebreakMode: support.tiebreakMode,
    });
  }

  const seasonMatchups = ctx.allMatchups.filter(
    (m) => m.leagueSeasonId === season.leagueSeasonId,
  );
  const regularCompleted = seasonMatchups.filter(
    (m) => m.stage === "regular" && m.countsAsGame,
  );
  const completedWeek =
    regularCompleted.length > 0
      ? Math.max(...regularCompleted.map((m) => m.week))
      : null;

  const ownersByRoster = new Map<number, string | null>();
  for (const roster of ctx.rostersBySeason.get(season.leagueSeasonId) ?? []) {
    ownersByRoster.set(roster.rosterSlotId, roster.managerId);
  }

  const futureWeeks = resolveRemainingRegularWeeks({
    league,
    nflState,
    isCurrentSeason: true,
  });

  let futureMatchups: NormalizedMatchup[] = [];
  const warnings: string[] = [];
  try {
    futureMatchups = await loadFutureRegularMatchups(
      client,
      season.leagueSeasonId,
      season.season,
      league.settings,
      futureWeeks,
      ownersByRoster,
    );
  } catch (error) {
    warnings.push(
      `Remaining schedule fetch failed: ${error instanceof Error ? error.message : String(error)}`,
    );
  }

  const incompleteCurrent = seasonMatchups
    .map(remainingFromMatchup)
    .filter((g): g is RemainingGameInput => g != null);

  const fromFuture = futureMatchups
    .map(remainingFromMatchup)
    .filter((g): g is RemainingGameInput => g != null);

  const remainingMatchups = [...incompleteCurrent, ...fromFuture];
  const scheduleKnown = warnings.length === 0;

  // Team universe: tip rosters for this season, else anyone seen in matchups.
  const rosterIds = new Set<number>();
  for (const roster of ctx.rostersBySeason.get(season.leagueSeasonId) ?? []) {
    rosterIds.add(roster.rosterSlotId);
  }
  for (const m of seasonMatchups) {
    if (m.home && m.home.rosterSlotId >= 0) rosterIds.add(m.home.rosterSlotId);
    if (m.away && m.away.rosterSlotId >= 0) rosterIds.add(m.away.rosterSlotId);
  }

  const teams: ImplicationTeamInput[] = [];
  const rosterToManager = new Map<number, string | null>();

  for (const rosterSlotId of [...rosterIds].sort((a, b) => a - b)) {
    let resolvedManager = ownersByRoster.get(rosterSlotId) ?? null;
    if (resolvedManager === undefined || resolvedManager === null) {
      for (const m of seasonMatchups) {
        if (m.home?.rosterSlotId === rosterSlotId && m.home.managerId) {
          resolvedManager = m.home.managerId;
          break;
        }
        if (m.away?.rosterSlotId === rosterSlotId && m.away.managerId) {
          resolvedManager = m.away.managerId;
          break;
        }
      }
    }

    rosterToManager.set(rosterSlotId, resolvedManager);

    if (!resolvedManager) {
      const hasGames = seasonMatchups.some(
        (m) =>
          m.countsAsGame &&
          m.stage === "regular" &&
          (m.home?.rosterSlotId === rosterSlotId || m.away?.rosterSlotId === rosterSlotId),
      );
      if (!hasGames) continue;
    }

    let wins = 0;
    let losses = 0;
    let ties = 0;
    let pointsFor = 0;
    let pointsAgainst = 0;

    if (resolvedManager) {
      const stats = computeManagerSeasonStats(seasonMatchups, resolvedManager);
      wins = stats.record.wins;
      losses = stats.record.losses;
      ties = stats.record.ties;
      pointsFor = stats.pointsFor;
      pointsAgainst = stats.pointsAgainst;
    } else {
      for (const m of seasonMatchups) {
        if (!m.countsAsGame || m.stage !== "regular") continue;
        const isHome = m.home?.rosterSlotId === rosterSlotId;
        const isAway = m.away?.rosterSlotId === rosterSlotId;
        if (!isHome && !isAway) continue;
        const side = isHome ? m.home! : m.away!;
        const opp = isHome ? m.away : m.home;
        if (side.points.kind === "value") pointsFor += side.points.value;
        if (opp?.points.kind === "value") pointsAgainst += opp.points.value;
        const outcome = isHome
          ? m.outcomeForHome
          : m.outcomeForHome === "win"
            ? "loss"
            : m.outcomeForHome === "loss"
              ? "win"
              : m.outcomeForHome;
        if (outcome === "win") wins += 1;
        else if (outcome === "loss") losses += 1;
        else if (outcome === "tie") ties += 1;
      }
    }

    teams.push({
      rosterSlotId,
      wins,
      losses,
      ties,
      pointsFor,
      pointsAgainst,
    });
  }

  const computed = computePlayoffImplications({
    teams,
    playoffSlots: support.playoffSlots!,
    remainingMatchups: scheduleKnown ? remainingMatchups : null,
    focusWeek: currentWeek,
  });

  const tiebreakDisclosure =
    support.tiebreakMode === "points_for_then_against"
      ? "Sleeper’s default standings tiebreak is points for, then higher points against. Remaining scores are not projected, so clinch/elimination use record only; seed bands that sit on a record tie are labeled tiebreak-dependent."
      : "Standings tiebreak rules are not fully known from settings; seed outcomes that depend on tiebreak are labeled.";

  const teamDtos = computed.teams.map((row) => {
    const managerId = rosterToManager.get(row.rosterSlotId) ?? null;
    const input = teams.find((t) => t.rosterSlotId === row.rosterSlotId)!;
    return {
      manager: managerRef(managerId, labelFor, {
        rosterSlotId: row.rosterSlotId,
        franchiseId: franchiseFor(ctx.membership, managerId, row.rosterSlotId),
        teamName: teamNameFor(ctx.membership, managerId, season.leagueSeasonId),
      }),
      position: row.position,
      record: { wins: input.wins, losses: input.losses, ties: input.ties },
      pointsFor: input.pointsFor,
      pointsAgainst: input.pointsAgainst,
      gamesRemaining: row.gamesRemaining,
      status: row.status,
      possibleSeedMin: row.possibleSeedMin,
      possibleSeedMax: row.possibleSeedMax,
      seedRangeTiebreakDependent: row.seedRangeTiebreakDependent,
      minPossibleWins: row.minPossibleWins,
      maxPossibleWins: row.maxPossibleWins,
      notes: row.notes,
    };
  });

  teamDtos.sort(
    (a, b) =>
      (a.position ?? 999) - (b.position ?? 999) ||
      b.record.wins - a.record.wins ||
      a.record.losses - b.record.losses,
  );

  const whatMatters = computed.whatMatters.map((item) => {
    const homeId = rosterToManager.get(item.homeRosterSlotId) ?? null;
    const awayId = rosterToManager.get(item.awayRosterSlotId) ?? null;
    return {
      week: item.week,
      home: managerRef(homeId, labelFor, {
        rosterSlotId: item.homeRosterSlotId,
        franchiseId: franchiseFor(ctx.membership, homeId, item.homeRosterSlotId),
        teamName: teamNameFor(ctx.membership, homeId, season.leagueSeasonId),
      }),
      away: managerRef(awayId, labelFor, {
        rosterSlotId: item.awayRosterSlotId,
        franchiseId: franchiseFor(ctx.membership, awayId, item.awayRosterSlotId),
        teamName: teamNameFor(ctx.membership, awayId, season.leagueSeasonId),
      }),
      explanation: item.explanation,
    };
  });

  return {
    league: ctx.league,
    season: season.season,
    leagueSeasonId: season.leagueSeasonId,
    support: computed.enumerationCapped || !scheduleKnown ? "partial" : "supported",
    unsupportedReason: null,
    currentWeek,
    completedWeek,
    remainingRegularWeeks: futureWeeks,
    playoffWeekStart: support.playoffWeekStart,
    playoffSlots: support.playoffSlots,
    tiebreakMode: support.tiebreakMode,
    tiebreakDisclosure,
    scheduleKnown: computed.scheduleKnown,
    scenariosEvaluated: computed.scenariosEvaluated,
    enumerationCapped: computed.enumerationCapped,
    teams: teamDtos,
    whatMattersThisWeek: whatMatters,
    warnings: [...ctx.warnings, ...warnings, ...computed.warnings],
    partialData: ctx.partialData || warnings.length > 0 || computed.enumerationCapped,
    requestSummary: ctx.requestSummary,
  };
}
