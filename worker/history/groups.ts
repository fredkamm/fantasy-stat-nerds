import type { HistoryEndpointGroup } from "../../shared/api/history";
import type { LeagueSeason } from "../../shared/domain/league";
import type {
  Draft,
  DraftPick,
  TradedPick,
  Transaction,
} from "../../shared/domain/player";
import type { MatchupEntry, PlayoffBracketMatch } from "../../shared/domain/matchup";
import type { SeasonMember, SeasonRoster } from "../../shared/domain/league";
import {
  normalizeBracketGames,
  normalizeDraft,
  normalizeDraftPicks,
  normalizeLeagueUsers,
  normalizeMatchupEntries,
  normalizeRosters,
  normalizeTradedPicks,
  normalizeTransactions,
} from "../normalize";
import type { NflState } from "../sleeper/schemas/league";
import { SleeperError } from "../sleeper/errors";
import { sleeperTtlForSeason } from "../sleeper/cachePolicy";
import type { MemoizedSleeper } from "./memoizedClient";
import { resolveMatchupWeeks, resolveTransactionRounds } from "./weekBounds";

export type SeasonGroupPayload = {
  groupsLoaded: HistoryEndpointGroup[];
  warnings: string[];
  members: SeasonMember[] | null;
  rosters: SeasonRoster[] | null;
  matchupsByWeek: Record<number, MatchupEntry[]> | null;
  winnersBracket: PlayoffBracketMatch[] | null;
  losersBracket: PlayoffBracketMatch[] | null;
  drafts: Draft[] | null;
  draftPicks: DraftPick[] | null;
  draftTradedPicks: TradedPick[] | null;
  leagueTradedPicks: TradedPick[] | null;
  transactionsByRound: Record<number, Transaction[]> | null;
};

const GROUP_SET = new Set<HistoryEndpointGroup>([
  "leagueIdentityData",
  "leagueMemberData",
  "matchupHistoryData",
  "playoffData",
  "draftData",
  "transactionHistoryData",
  "settingsHistoryData",
]);

/** Default week/round fan-out width within a single season. */
export const DEFAULT_WEEK_CONCURRENCY = 8;

/** How many historical seasons to assemble in parallel (each still fans out weeks). */
export const DEFAULT_SEASON_CONCURRENCY = 4;

export function parseHistoryGroups(
  raw: string | null | undefined,
  fallback: HistoryEndpointGroup[] = ["leagueIdentityData", "settingsHistoryData"],
): HistoryEndpointGroup[] {
  if (!raw || raw.trim() === "") return fallback;
  const groups = raw
    .split(",")
    .map((part) => part.trim())
    .filter((part): part is HistoryEndpointGroup =>
      GROUP_SET.has(part as HistoryEndpointGroup),
    );
  return groups.length > 0 ? [...new Set(groups)] : fallback;
}

/**
 * Load selected endpoint groups for one season. Identity/settings come from the
 * already-normalized league object — no extra Sleeper calls for those groups.
 */
export async function loadSeasonGroups(input: {
  sleeper: MemoizedSleeper;
  league: LeagueSeason;
  groups: HistoryEndpointGroup[];
  nflState: NflState | null;
  isCurrentSeason: boolean;
  concurrency?: number;
  /** Draft traded-pick endpoints; skip until future pick lineage ships. */
  includeTradedPicks?: boolean;
}): Promise<SeasonGroupPayload> {
  const { sleeper, league, groups, nflState, isCurrentSeason } = input;
  const concurrency = input.concurrency ?? DEFAULT_WEEK_CONCURRENCY;
  const includeTradedPicks = input.includeTradedPicks ?? true;
  const cache = { cacheTtlSeconds: sleeperTtlForSeason(isCurrentSeason) };
  const warnings: string[] = [];
  const groupsLoaded: HistoryEndpointGroup[] = [];

  const payload: SeasonGroupPayload = {
    groupsLoaded,
    warnings,
    members: null,
    rosters: null,
    matchupsByWeek: null,
    winnersBracket: null,
    losersBracket: null,
    drafts: null,
    draftPicks: null,
    draftTradedPicks: null,
    leagueTradedPicks: null,
    transactionsByRound: null,
  };

  if (groups.includes("leagueIdentityData") || groups.includes("settingsHistoryData")) {
    if (groups.includes("leagueIdentityData")) groupsLoaded.push("leagueIdentityData");
    if (groups.includes("settingsHistoryData")) groupsLoaded.push("settingsHistoryData");
  }

  if (groups.includes("leagueMemberData")) {
    try {
      const [users, rosters] = await Promise.all([
        sleeper.getLeagueUsers(league.leagueSeasonId, cache),
        sleeper.getLeagueRosters(league.leagueSeasonId, cache),
      ]);
      payload.members = normalizeLeagueUsers(users, {
        leagueSeasonId: league.leagueSeasonId,
        season: league.season,
      });
      payload.rosters = normalizeRosters(rosters, {
        leagueSeasonId: league.leagueSeasonId,
        season: league.season,
      });
      groupsLoaded.push("leagueMemberData");
    } catch (error) {
      warnings.push(
        `leagueMemberData failed for ${league.leagueSeasonId}: ${errorMessage(error)}`,
      );
    }
  }

  const loadMatchups = groups.includes("matchupHistoryData");
  const loadPlayoffs = groups.includes("playoffData");

  // Matchups and brackets are independent Sleeper paths — overlap them.
  await Promise.all([
    loadMatchups
      ? (async () => {
          const weeks = resolveMatchupWeeks({ league, nflState, isCurrentSeason });
          const ownersByRoster = new Map(
            (payload.rosters ?? []).map(
              (roster) => [roster.rosterSlotId, roster.managerId] as const,
            ),
          );
          try {
            const entries = await sleeper.mapWithConcurrency(
              weeks,
              concurrency,
              async (week) => {
                const dtos = await sleeper.getLeagueMatchups(
                  league.leagueSeasonId,
                  week,
                  cache,
                );
                return [
                  week,
                  normalizeMatchupEntries(dtos, {
                    leagueSeasonId: league.leagueSeasonId,
                    season: league.season,
                    week,
                    ownersByRoster,
                  }),
                ] as const;
              },
            );
            payload.matchupsByWeek = Object.fromEntries(entries);
            groupsLoaded.push("matchupHistoryData");
          } catch (error) {
            warnings.push(
              `matchupHistoryData failed for ${league.leagueSeasonId}: ${errorMessage(error)}`,
            );
          }
        })()
      : Promise.resolve(),
    loadPlayoffs
      ? (async () => {
          try {
            const [winners, losers] = await Promise.all([
              sleeper.getWinnersBracket(league.leagueSeasonId, cache),
              sleeper.getLosersBracket(league.leagueSeasonId, cache),
            ]);
            payload.winnersBracket = normalizeBracketGames(winners, {
              leagueSeasonId: league.leagueSeasonId,
              bracket: "winners",
            });
            payload.losersBracket = normalizeBracketGames(losers, {
              leagueSeasonId: league.leagueSeasonId,
              bracket: "losers",
            });
            groupsLoaded.push("playoffData");
          } catch (error) {
            warnings.push(
              `playoffData failed for ${league.leagueSeasonId}: ${errorMessage(error)}`,
            );
          }
        })()
      : Promise.resolve(),
  ]);

  if (groups.includes("draftData")) {
    try {
      const draftDtos = await sleeper.getLeagueDrafts(league.leagueSeasonId, cache);
      const drafts = draftDtos.map((dto) => normalizeDraft(dto));
      const picksNested = await sleeper.mapWithConcurrency(
        drafts,
        concurrency,
        async (draft) => {
          if (!draft.draftId)
            return { picks: [] as DraftPick[], traded: [] as TradedPick[] };
          let picks: DraftPick[] = [];
          try {
            picks = normalizeDraftPicks(
              await sleeper.getDraftPicks(draft.draftId, cache),
            );
          } catch (error) {
            warnings.push(
              `draft picks failed for ${draft.draftId}: ${errorMessage(error)}`,
            );
          }
          let traded: TradedPick[] = [];
          if (includeTradedPicks) {
            try {
              traded = normalizeTradedPicks(
                await sleeper.getDraftTradedPicks(draft.draftId, cache),
              );
            } catch (error) {
              warnings.push(
                `draft traded picks failed for ${draft.draftId}: ${errorMessage(error)}`,
              );
            }
          }
          return { picks, traded };
        },
      );
      let leagueTraded: TradedPick[] = [];
      if (includeTradedPicks) {
        try {
          leagueTraded = normalizeTradedPicks(
            await sleeper.getLeagueTradedPicks(league.leagueSeasonId, cache),
          );
        } catch (error) {
          warnings.push(
            `league traded picks failed for ${league.leagueSeasonId}: ${errorMessage(error)}`,
          );
        }
      }
      payload.drafts = drafts;
      payload.draftPicks = picksNested.flatMap((entry) => entry.picks);
      payload.draftTradedPicks = picksNested.flatMap((entry) => entry.traded);
      payload.leagueTradedPicks = leagueTraded;
      groupsLoaded.push("draftData");
    } catch (error) {
      warnings.push(
        `draftData failed for ${league.leagueSeasonId}: ${errorMessage(error)}`,
      );
    }
  }

  if (groups.includes("transactionHistoryData")) {
    const rounds = resolveTransactionRounds({ league, nflState, isCurrentSeason });
    try {
      const entries = await sleeper.mapWithConcurrency(
        rounds,
        concurrency,
        async (round) => {
          const dtos = await sleeper.getLeagueTransactions(
            league.leagueSeasonId,
            round,
            cache,
          );
          return [round, normalizeTransactions(dtos)] as const;
        },
      );
      payload.transactionsByRound = Object.fromEntries(entries);
      groupsLoaded.push("transactionHistoryData");
    } catch (error) {
      warnings.push(
        `transactionHistoryData failed for ${league.leagueSeasonId}: ${errorMessage(error)}`,
      );
    }
  }

  return payload;
}

function errorMessage(error: unknown): string {
  if (error instanceof SleeperError && error.causeMessage) {
    return `${error.message} (${error.endpoint}: ${error.causeMessage})`;
  }
  return error instanceof Error ? error.message : "Unknown error";
}
