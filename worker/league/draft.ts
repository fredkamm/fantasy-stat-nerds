import type {
  DraftManagerRef,
  DraftsHubResponse,
  ManagerDraftHistoryDto,
  PickLineageDto,
} from "../../shared/api/draft";
import { FUTURE_PICK_LINEAGE_ENABLED } from "../../shared/api/draft";
import type { LeagueMembershipResolutionDto } from "../../shared/api/membership";
import { includeInMemberDirectory } from "../../shared/domain/membership";
import type { Player, TradedPick } from "../../shared/domain/player";
import type { PlayerId } from "../../shared/domain/ids";
import type { SeasonRoster } from "../../shared/domain/league";
import {
  buildManagerDraftPickStats,
  buildManagerFirstRoundHistory,
  buildPickLineages,
  rosterOwnersBySeason,
  type PickLineageResult,
} from "../analytics/draft";
import type { SleeperClient } from "../sleeper/client";
import { getCachedPlayerCatalog } from "../sleeper/playerCatalog";
import { assembleLeagueDraftContext, type LeagueDraftContext } from "./assembleContext";
import { labelFactory, type LabelFn, teamNameFor } from "./managerLabels";

function managerIdForRoster(
  rostersBySeason: Map<string, SeasonRoster[]>,
  leagueSeasonId: string | null | undefined,
  rosterSlotId: number | null,
): string | null {
  if (rosterSlotId == null) return null;
  if (leagueSeasonId) {
    const rosters = rostersBySeason.get(leagueSeasonId) ?? [];
    const hit = rosters.find((r) => r.rosterSlotId === rosterSlotId);
    if (hit?.managerId) return hit.managerId;
  }
  for (const rosters of rostersBySeason.values()) {
    const hit = rosters.find((r) => r.rosterSlotId === rosterSlotId);
    if (hit?.managerId) return hit.managerId;
  }
  return null;
}

function franchiseIdForRoster(
  membership: LeagueMembershipResolutionDto | null,
  managerId: string | null,
  rosterSlotId?: number | null,
): string | null {
  if (!membership) return null;
  if (rosterSlotId != null) {
    const franchise = membership.franchises.find((f) => f.rosterSlotId === rosterSlotId);
    if (franchise) return franchise.franchiseId;
  }
  if (!managerId) return null;
  const manager = membership.managers.find((m) => m.managerId === managerId);
  return manager?.seasons.find((s) => s.franchiseId)?.franchiseId ?? null;
}

function managerRefFromRoster(input: {
  rosterSlotId: number | null;
  leagueSeasonId: string | null;
  membership: LeagueMembershipResolutionDto | null;
  rostersBySeason: Map<string, SeasonRoster[]>;
  labelFor: LabelFn;
}): DraftManagerRef {
  const managerId = managerIdForRoster(
    input.rostersBySeason,
    input.leagueSeasonId,
    input.rosterSlotId,
  );
  const labels = input.labelFor(managerId);
  return {
    managerId,
    displayName: labels.displayName,
    username: labels.username,
    rosterSlotId: input.rosterSlotId,
    franchiseId: franchiseIdForRoster(input.membership, managerId, input.rosterSlotId),
    teamName: teamNameFor(input.membership, managerId, input.leagueSeasonId),
  };
}

function managerRefFromId(input: {
  managerId: string | null;
  rosterSlotId?: number | null;
  leagueSeasonId: string | null;
  membership: LeagueMembershipResolutionDto | null;
  labelFor: LabelFn;
}): DraftManagerRef {
  const labels = input.labelFor(input.managerId);
  return {
    managerId: input.managerId,
    displayName: labels.displayName,
    username: labels.username,
    rosterSlotId: input.rosterSlotId ?? null,
    franchiseId: franchiseIdForRoster(
      input.membership,
      input.managerId,
      input.rosterSlotId ?? null,
    ),
    teamName: teamNameFor(input.membership, input.managerId, input.leagueSeasonId),
  };
}

function dedupeTradedPicks(edges: TradedPick[]): TradedPick[] {
  const seen = new Set<string>();
  const out: TradedPick[] = [];
  for (const edge of edges) {
    const key = [
      edge.season,
      edge.round,
      edge.rosterSlotId,
      edge.ownerRosterSlotId,
      edge.previousOwnerRosterSlotId,
      edge.draftId,
    ].join("|");
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(edge);
  }
  return out;
}

function toLineageDto(
  result: PickLineageResult,
  ctx: LeagueDraftContext,
  labelFor: LabelFn,
  leagueSeasonIdForSeason: (season: string) => string | null,
): PickLineageDto {
  const leagueSeasonId = leagueSeasonIdForSeason(result.key.season);
  const originalFranchise = managerRefFromRoster({
    rosterSlotId: result.key.originalRosterSlotId,
    leagueSeasonId,
    membership: ctx.membership,
    rostersBySeason: ctx.rostersBySeason,
    labelFor,
  });

  const transfers = result.transfers.map((t) => ({
    from: managerRefFromRoster({
      rosterSlotId: t.fromRosterSlotId,
      leagueSeasonId,
      membership: ctx.membership,
      rostersBySeason: ctx.rostersBySeason,
      labelFor,
    }),
    to: managerRefFromRoster({
      rosterSlotId: t.toRosterSlotId,
      leagueSeasonId,
      membership: ctx.membership,
      rostersBySeason: ctx.rostersBySeason,
      labelFor,
    }),
  }));

  const finalDraftingFranchise =
    result.finalOwnerRosterSlotId != null
      ? managerRefFromRoster({
          rosterSlotId: result.finalOwnerRosterSlotId,
          leagueSeasonId,
          membership: ctx.membership,
          rostersBySeason: ctx.rostersBySeason,
          labelFor,
        })
      : null;

  return {
    season: result.key.season,
    round: result.key.round,
    originalFranchise,
    transfers,
    finalDraftingFranchise,
    selectedPlayer: result.selectedPlayer
      ? {
          playerId: result.selectedPlayer.playerId,
          fullName: result.selectedPlayer.fullName,
          position: result.selectedPlayer.position,
        }
      : null,
    selectedPickNo: result.selectedPlayer?.pickNo ?? null,
    draftId: result.draftId,
    unresolved: result.unresolved,
    unresolvedReason: result.unresolvedReason,
  };
}

async function loadCatalog(
  client: SleeperClient,
  warnings: string[],
): Promise<ReadonlyMap<PlayerId, Player>> {
  try {
    return await getCachedPlayerCatalog(client);
  } catch {
    warnings.push("Player catalog unavailable; some player names may be missing.");
    return new Map();
  }
}

export async function buildDraftsHub(
  client: SleeperClient,
  leagueId: string,
  options?: {
    concurrency?: number;
    seasonConcurrency?: number;
    includeLineage?: boolean;
  },
): Promise<DraftsHubResponse> {
  const includeLineage = options?.includeLineage ?? FUTURE_PICK_LINEAGE_ENABLED;
  const ctx = await assembleLeagueDraftContext(client, leagueId, {
    concurrency: options?.concurrency,
    seasonConcurrency: options?.seasonConcurrency,
    includeTradedPicks: includeLineage,
  });
  const warnings = [...ctx.warnings];
  const playersById = await loadCatalog(client, warnings);
  const labelFor = labelFactory(ctx.membership);

  const seasonIdForSeason = (season: string): string | null =>
    ctx.seasons.find((s) => s.season === season)?.leagueSeasonId ?? null;

  const futurePickLineage: PickLineageDto[] = includeLineage
    ? buildPickLineages({
        tradedPicks: dedupeTradedPicks([
          ...ctx.draftTradedPicks,
          ...ctx.leagueTradedPicks,
        ]),
        draftPicks: ctx.draftPicks,
        drafts: ctx.drafts,
        playersById,
      })
        .filter((l) => l.selectedPlayer == null)
        .map((l) => toLineageDto(l, ctx, labelFor, seasonIdForSeason))
    : [];

  const rosterOwners = rosterOwnersBySeason(ctx.rostersBySeason);
  const pickStatsByManager = new Map(
    buildManagerDraftPickStats({
      picks: ctx.draftPicks,
      drafts: ctx.drafts,
      rosterOwnerBySeason: rosterOwners,
      playersById,
    }).map((row) => [row.managerId, row]),
  );

  const membershipManagers = ctx.membership?.managers ?? [];
  const membersById = new Map(membershipManagers.map((m) => [m.managerId, m]));
  const managerIds = new Set<string>([
    ...membershipManagers.map((m) => m.managerId),
    ...pickStatsByManager.keys(),
  ]);

  const managerDraftHistory: ManagerDraftHistoryDto[] = [...managerIds]
    .filter((managerId) => {
      const member = membersById.get(managerId);
      if (!member) return true;
      return includeInMemberDirectory({
        membershipStatus: member.membershipStatus,
        primarySeasons: member.primarySeasons,
      });
    })
    .map((managerId) => {
      const member = membersById.get(managerId);
      const pickStats = pickStatsByManager.get(managerId);
      return {
        manager: managerRefFromId({
          managerId,
          leagueSeasonId: ctx.requestedLeagueId,
          membership: ctx.membership,
          labelFor,
        }),
        membershipStatus: member?.membershipStatus ?? "unresolved",
        seasonsInLeague: member?.primarySeasons.length ?? 0,
        mostFrequentlyDraftedPlayers: pickStats?.mostFrequentlyDraftedPlayers ?? [],
        firstRoundDrafts: buildManagerFirstRoundHistory({
          managerId,
          managerLeagueSeasonIds:
            member?.seasons.map((season) => season.leagueSeasonId) ?? [],
          drafts: ctx.drafts,
          picks: ctx.draftPicks,
          rosterOwnerBySeason: rosterOwners,
          playersById,
        }),
      };
    })
    .sort((a, b) => {
      if (b.seasonsInLeague !== a.seasonsInLeague)
        return b.seasonsInLeague - a.seasonsInLeague;
      const aName =
        a.manager.displayName || a.manager.username || a.manager.managerId || "";
      const bName =
        b.manager.displayName || b.manager.username || b.manager.managerId || "";
      return aName.localeCompare(bName);
    });

  return {
    league: ctx.league,
    managerDraftHistory,
    futurePickLineage,
    warnings: [...new Set(warnings)],
    partialData: ctx.partialData,
    requestSummary: ctx.requestSummary,
  };
}
