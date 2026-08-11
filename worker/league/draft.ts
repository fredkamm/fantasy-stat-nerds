import type {
  DraftManagerRef,
  DraftsHubResponse,
  ManagerDraftHistoryDto,
  PickLineageDto,
} from "../../shared/api/draft";
import type { LeagueMembershipResolutionDto } from "../../shared/api/membership";
import type { Player, TradedPick } from "../../shared/domain/player";
import type { PlayerId } from "../../shared/domain/ids";
import type { SeasonRoster } from "../../shared/domain/league";
import {
  buildManagerDraftPickStats,
  buildPickLineages,
  type PickLineageResult,
} from "../analytics/draft";
import type { SleeperClient } from "../sleeper/client";
import { getCachedPlayerCatalog } from "../sleeper/playerCatalog";
import {
  assembleLeagueDraftContext,
  type LeagueDraftContext,
} from "./assembleContext";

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

function teamNameFor(
  membership: LeagueMembershipResolutionDto | null,
  managerId: string | null,
  leagueSeasonId: string | null,
): string | null {
  if (!managerId || !membership || !leagueSeasonId) return null;
  const manager = membership.managers.find((m) => m.managerId === managerId);
  const snap = manager?.seasons.find((s) => s.leagueSeasonId === leagueSeasonId);
  return snap?.teamName ?? null;
}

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
  options?: { concurrency?: number; seasonConcurrency?: number },
): Promise<DraftsHubResponse> {
  const ctx = await assembleLeagueDraftContext(client, leagueId, options);
  const warnings = [...ctx.warnings];
  const playersById = await loadCatalog(client, warnings);
  const labelFor = labelFactory(ctx.membership);

  const seasonIdForSeason = (season: string): string | null =>
    ctx.seasons.find((s) => s.season === season)?.leagueSeasonId ?? null;

  const traded = dedupeTradedPicks([...ctx.draftTradedPicks, ...ctx.leagueTradedPicks]);
  const lineages = buildPickLineages({
    tradedPicks: traded,
    draftPicks: ctx.draftPicks,
    drafts: ctx.drafts,
    playersById,
  });

  const futurePickLineage = lineages
    .filter((l) => l.selectedPlayer == null)
    .map((l) => toLineageDto(l, ctx, labelFor, seasonIdForSeason));

  const rosterOwnerBySeason = new Map<string, Map<number, string | null>>();
  for (const [leagueSeasonId, rosters] of ctx.rostersBySeason) {
    const owners = new Map<number, string | null>();
    for (const roster of rosters) {
      owners.set(roster.rosterSlotId, roster.managerId);
    }
    rosterOwnerBySeason.set(leagueSeasonId, owners);
  }

  const pickStatsByManager = new Map(
    buildManagerDraftPickStats({
      picks: ctx.draftPicks,
      drafts: ctx.drafts,
      rosterOwnerBySeason,
      playersById,
    }).map((row) => [row.managerId, row]),
  );

  const membershipManagers = ctx.membership?.managers ?? [];
  const managerIds = new Set<string>([
    ...membershipManagers.map((m) => m.managerId),
    ...pickStatsByManager.keys(),
  ]);

  const managerDraftHistory: ManagerDraftHistoryDto[] = [...managerIds]
    .map((managerId) => {
      const member = membershipManagers.find((m) => m.managerId === managerId);
      const seasonsInLeague =
        member?.primarySeasons.length ||
        new Set(member?.seasons.map((s) => s.season).filter(Boolean)).size ||
        0;
      const pickStats = pickStatsByManager.get(managerId);
      return {
        manager: managerRefFromId({
          managerId,
          leagueSeasonId: ctx.requestedLeagueId,
          membership: ctx.membership,
          labelFor,
        }),
        membershipStatus: member?.membershipStatus ?? "unresolved",
        seasonsInLeague,
        mostFrequentlyDraftedPlayers: pickStats?.mostFrequentlyDraftedPlayers ?? [],
      };
    })
    .sort((a, b) => {
      if (b.seasonsInLeague !== a.seasonsInLeague) return b.seasonsInLeague - a.seasonsInLeague;
      const aName = a.manager.displayName || a.manager.username || a.manager.managerId || "";
      const bName = b.manager.displayName || b.manager.username || b.manager.managerId || "";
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
