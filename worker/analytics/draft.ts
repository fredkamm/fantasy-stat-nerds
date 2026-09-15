/**
 * Draft analytics: pick lineage, manager draft history, repeat drafting.
 * Lineage uses Sleeper traded-pick edges only — never fabricates hops.
 */

import type { Draft, DraftPick, Player, TradedPick } from "../../shared/domain/player";
import type { PlayerId } from "../../shared/domain/ids";

export type PickLineageKey = {
  season: string;
  round: number;
  originalRosterSlotId: number;
};

export type PickLineageTransfer = {
  fromRosterSlotId: number;
  toRosterSlotId: number;
};

export type PickLineageSelectedPlayer = {
  playerId: string;
  fullName: string | null;
  position: string | null;
  pickNo: number | null;
  draftId: string | null;
  managerId: string | null;
};

export type PickLineageResult = {
  key: PickLineageKey;
  draftId: string | null;
  transfers: PickLineageTransfer[];
  /** Tip owner when the proven chain ends cleanly; null if unresolved mid-chain. */
  finalOwnerRosterSlotId: number | null;
  selectedPlayer: PickLineageSelectedPlayer | null;
  unresolved: boolean;
  unresolvedReason: string | null;
};

export type ManagerDraftedPlayerStat = {
  playerId: string;
  fullName: string | null;
  position: string | null;
  timesDrafted: number;
  seasons: string[];
};

export type ManagerDraftHistoryStat = {
  managerId: string;
  mostFrequentlyDraftedPlayers: ManagerDraftedPlayerStat[];
};

export type ManagerFirstRoundPickStat = {
  pickNo: number | null;
  draftSlot: number | null;
  playerId: string | null;
  fullName: string | null;
  position: string | null;
  team: string | null;
};

export type ManagerFirstRoundDraftStat = {
  draftId: string;
  season: string | null;
  leagueSeasonId: string | null;
  draftType: string | null;
  picks: ManagerFirstRoundPickStat[];
};

function lineageKeyString(key: PickLineageKey): string {
  return `${key.season}|${key.round}|${key.originalRosterSlotId}`;
}

function parseLineageKey(value: string): PickLineageKey | null {
  const [season, roundRaw, rosterRaw] = value.split("|");
  if (!season) return null;
  const round = Number(roundRaw);
  const originalRosterSlotId = Number(rosterRaw);
  if (!Number.isFinite(round) || !Number.isFinite(originalRosterSlotId)) return null;
  return { season, round, originalRosterSlotId };
}

/**
 * Build pick lineage from traded-pick edges.
 * Identity: (season, round, originalRosterSlotId).
 * Walk previousOwner → owner; stop and mark unresolved on missing/ambiguous hops.
 */
export function buildPickLineages(input: {
  tradedPicks: TradedPick[];
  draftPicks: DraftPick[];
  drafts?: Draft[];
  playersById?: ReadonlyMap<PlayerId, Player>;
}): PickLineageResult[] {
  const byKey = new Map<string, TradedPick[]>();

  for (const edge of input.tradedPicks) {
    if (
      edge.season == null ||
      edge.round == null ||
      edge.rosterSlotId == null ||
      edge.ownerRosterSlotId == null
    ) {
      continue;
    }
    const key = lineageKeyString({
      season: edge.season,
      round: edge.round,
      originalRosterSlotId: edge.rosterSlotId,
    });
    const list = byKey.get(key) ?? [];
    list.push(edge);
    byKey.set(key, list);
  }

  const draftSeasonById = new Map<string, string | null>();
  for (const draft of input.drafts ?? []) {
    if (draft.draftId) draftSeasonById.set(draft.draftId, draft.season);
  }

  const results: PickLineageResult[] = [];

  for (const [keyStr, edges] of byKey) {
    const key = parseLineageKey(keyStr);
    if (!key) continue;

    const draftId =
      edges.map((e) => e.draftId).find((id) => id != null && id !== "") ?? null;

    const { transfers, finalOwnerRosterSlotId, unresolved, unresolvedReason } =
      walkLineageChain(key.originalRosterSlotId, edges);

    const selectedPlayer =
      finalOwnerRosterSlotId != null && !unresolved
        ? findSelectedPlayer({
            season: key.season,
            round: key.round,
            ownerRosterSlotId: finalOwnerRosterSlotId,
            draftId,
            draftPicks: input.draftPicks,
            draftSeasonById,
            playersById: input.playersById,
          })
        : null;

    results.push({
      key,
      draftId,
      transfers,
      finalOwnerRosterSlotId: unresolved ? null : finalOwnerRosterSlotId,
      selectedPlayer,
      unresolved,
      unresolvedReason,
    });
  }

  results.sort((a, b) => {
    const seasonCmp = a.key.season.localeCompare(b.key.season);
    if (seasonCmp !== 0) return seasonCmp;
    if (a.key.round !== b.key.round) return a.key.round - b.key.round;
    return a.key.originalRosterSlotId - b.key.originalRosterSlotId;
  });

  return results;
}

function walkLineageChain(
  originalRosterSlotId: number,
  edges: TradedPick[],
): {
  transfers: PickLineageTransfer[];
  finalOwnerRosterSlotId: number | null;
  unresolved: boolean;
  unresolvedReason: string | null;
} {
  const transfers: PickLineageTransfer[] = [];
  let current = originalRosterSlotId;
  const visited = new Set<number>([current]);

  // Prefer edges that start from original (previous == original or previous null treated as from original).
  while (true) {
    const nextEdges = edges.filter((edge) => {
      const from = edge.previousOwnerRosterSlotId ?? originalRosterSlotId;
      return from === current && edge.ownerRosterSlotId != null;
    });

    // Deduplicate identical hops
    const unique = new Map<number, TradedPick>();
    for (const edge of nextEdges) {
      const to = edge.ownerRosterSlotId!;
      if (to === current) continue;
      unique.set(to, edge);
    }

    if (unique.size === 0) {
      // No further hop. If we never moved and there are edges with unknown previous, unresolved.
      if (transfers.length === 0 && edges.length > 0) {
        const anyDirect = edges.some(
          (e) =>
            (e.previousOwnerRosterSlotId == null ||
              e.previousOwnerRosterSlotId === originalRosterSlotId) &&
            e.ownerRosterSlotId != null &&
            e.ownerRosterSlotId !== originalRosterSlotId,
        );
        if (!anyDirect) {
          return {
            transfers,
            finalOwnerRosterSlotId: null,
            unresolved: true,
            unresolvedReason: "No continuous previous_owner chain from original roster.",
          };
        }
      }
      // Settled: current is tip (possibly still original if pick never left but edges exist for other paths)
      const tipOwners = new Set(
        edges
          .map((e) => e.ownerRosterSlotId)
          .filter((id): id is number => typeof id === "number"),
      );
      // If there are edges but we couldn't walk any, unresolved
      if (transfers.length === 0 && tipOwners.size > 0 && !tipOwners.has(current)) {
        return {
          transfers,
          finalOwnerRosterSlotId: null,
          unresolved: true,
          unresolvedReason: "Could not prove first transfer from original roster.",
        };
      }
      return {
        transfers,
        finalOwnerRosterSlotId: current,
        unresolved: false,
        unresolvedReason: null,
      };
    }

    if (unique.size > 1) {
      return {
        transfers,
        finalOwnerRosterSlotId: null,
        unresolved: true,
        unresolvedReason: `Ambiguous next owner from roster ${current}.`,
      };
    }

    const [to] = [...unique.keys()];
    if (to == null) {
      return {
        transfers,
        finalOwnerRosterSlotId: null,
        unresolved: true,
        unresolvedReason: "Missing owner on traded pick edge.",
      };
    }

    if (visited.has(to)) {
      return {
        transfers,
        finalOwnerRosterSlotId: null,
        unresolved: true,
        unresolvedReason: "Cycle detected in traded pick chain.",
      };
    }

    transfers.push({ fromRosterSlotId: current, toRosterSlotId: to });
    visited.add(to);
    current = to;
  }
}

function findSelectedPlayer(input: {
  season: string;
  round: number;
  ownerRosterSlotId: number;
  draftId: string | null;
  draftPicks: DraftPick[];
  draftSeasonById: Map<string, string | null>;
  playersById?: ReadonlyMap<PlayerId, Player>;
}): PickLineageSelectedPlayer | null {
  const matches = input.draftPicks.filter((pick) => {
    if (pick.round !== input.round) return false;
    if (pick.rosterSlotId !== input.ownerRosterSlotId) return false;
    if (pick.playerId == null) return false;
    if (input.draftId && pick.draftId && pick.draftId !== input.draftId) return false;
    if (pick.draftId) {
      const season = input.draftSeasonById.get(pick.draftId);
      if (season != null && season !== input.season) return false;
    }
    return true;
  });

  const pick = matches[0];
  if (!pick || !pick.playerId) return null;

  const catalog = pick.playerId ? input.playersById?.get(pick.playerId) : undefined;
  return {
    playerId: pick.playerId,
    fullName: pick.playerName ?? catalog?.fullName ?? null,
    position: pick.position ?? catalog?.position ?? null,
    pickNo: pick.pickNo,
    draftId: pick.draftId,
    managerId: pick.managerId,
  };
}

function playerDisplay(
  playerId: string,
  pick: DraftPick | undefined,
  playersById?: ReadonlyMap<PlayerId, Player>,
): { fullName: string | null; position: string | null } {
  const catalog = playersById?.get(playerId as PlayerId);
  return {
    fullName: pick?.playerName ?? catalog?.fullName ?? null,
    position: pick?.position ?? catalog?.position ?? null,
  };
}

function mostRecentSeason(seasons: string[]): string | null {
  if (seasons.length === 0) return null;
  // Season labels are sortable year strings (e.g. "2024").
  return [...seasons].sort((a, b) => b.localeCompare(a))[0] ?? null;
}

function resolvePickManagerId(
  pick: DraftPick,
  draftById: Map<string, Draft>,
  rosterOwnerBySeason: Map<string, Map<number, string | null>>,
): string | null {
  if (pick.managerId) return pick.managerId;
  if (pick.rosterSlotId == null || !pick.draftId) return null;
  const leagueSeasonId = draftById.get(pick.draftId)?.leagueSeasonId;
  if (!leagueSeasonId) return null;
  return rosterOwnerBySeason.get(leagueSeasonId)?.get(pick.rosterSlotId) ?? null;
}

export function rosterOwnersBySeason(
  rostersBySeason: Map<
    string,
    ReadonlyArray<{ rosterSlotId: number; managerId: string | null }>
  >,
): Map<string, Map<number, string | null>> {
  const owners = new Map<string, Map<number, string | null>>();
  for (const [leagueSeasonId, rosters] of rostersBySeason) {
    const bySlot = new Map<number, string | null>();
    for (const roster of rosters) {
      bySlot.set(roster.rosterSlotId, roster.managerId);
    }
    owners.set(leagueSeasonId, bySlot);
  }
  return owners;
}

function draftsById(drafts: Draft[]): Map<string, Draft> {
  const byId = new Map<string, Draft>();
  for (const draft of drafts) {
    if (draft.draftId) byId.set(draft.draftId, draft);
  }
  return byId;
}

/**
 * Per-manager most-drafted players from pick rows.
 * Attribution: picked_by when present, else destination roster owner for that draft season.
 * Tie-break when times drafted are equal: most recent draft season wins.
 */
export function buildManagerDraftPickStats(input: {
  picks: DraftPick[];
  drafts: Draft[];
  /** leagueSeasonId -> rosterSlotId -> managerId */
  rosterOwnerBySeason: Map<string, Map<number, string | null>>;
  playersById?: ReadonlyMap<PlayerId, Player>;
}): ManagerDraftHistoryStat[] {
  const draftById = draftsById(input.drafts);

  const picksByManager = new Map<string, DraftPick[]>();
  for (const pick of input.picks) {
    const managerId = resolvePickManagerId(pick, draftById, input.rosterOwnerBySeason);
    if (!managerId) continue;
    const list = picksByManager.get(managerId) ?? [];
    list.push(pick);
    picksByManager.set(managerId, list);
  }

  const results: ManagerDraftHistoryStat[] = [];

  for (const [managerId, managerPicks] of picksByManager) {
    const byPlayer = new Map<string, DraftPick[]>();
    for (const pick of managerPicks) {
      if (!pick.playerId) continue;
      const list = byPlayer.get(pick.playerId) ?? [];
      list.push(pick);
      byPlayer.set(pick.playerId, list);
    }

    const playerStats: ManagerDraftedPlayerStat[] = [...byPlayer.entries()].map(
      ([playerId, playerPicks]) => {
        const display = playerDisplay(playerId, playerPicks[0], input.playersById);
        const seasons = [
          ...new Set(
            playerPicks
              .map((p) => (p.draftId ? (draftById.get(p.draftId)?.season ?? null) : null))
              .filter((s): s is string => s != null && s !== ""),
          ),
        ].sort();
        return {
          playerId,
          fullName: display.fullName,
          position: display.position,
          timesDrafted: playerPicks.length,
          seasons,
        };
      },
    );

    playerStats.sort((a, b) => {
      if (b.timesDrafted !== a.timesDrafted) return b.timesDrafted - a.timesDrafted;
      const aRecent = mostRecentSeason(a.seasons);
      const bRecent = mostRecentSeason(b.seasons);
      if (aRecent != null && bRecent != null && aRecent !== bRecent) {
        return bRecent.localeCompare(aRecent);
      }
      if (aRecent != null && bRecent == null) return -1;
      if (aRecent == null && bRecent != null) return 1;
      return (a.fullName ?? a.playerId).localeCompare(b.fullName ?? b.playerId);
    });

    results.push({
      managerId,
      mostFrequentlyDraftedPlayers: playerStats.slice(0, 5),
    });
  }

  results.sort((a, b) => a.managerId.localeCompare(b.managerId));
  return results;
}

/** Thin wrapper for unit tests that only exercise pick attribution via picked_by. */
export function buildManagerDraftHistory(
  picks: DraftPick[],
  drafts: Draft[],
  playersById?: ReadonlyMap<PlayerId, Player>,
): ManagerDraftHistoryStat[] {
  return buildManagerDraftPickStats({
    picks,
    drafts,
    rosterOwnerBySeason: new Map(),
    playersById,
  });
}

/**
 * First-round pick history for one manager, one row per completed draft they were in.
 * Empty `picks` means they were in that draft with no round-1 selection (traded away, etc.).
 */
export function buildManagerFirstRoundHistory(input: {
  managerId: string;
  managerLeagueSeasonIds: Iterable<string>;
  drafts: Draft[];
  picks: DraftPick[];
  rosterOwnerBySeason: Map<string, Map<number, string | null>>;
  playersById?: ReadonlyMap<PlayerId, Player>;
}): ManagerFirstRoundDraftStat[] {
  const seasonIds = new Set(
    [...input.managerLeagueSeasonIds].filter((id) => id.length > 0),
  );
  const draftById = draftsById(input.drafts);

  const picksByDraft = new Map<string, DraftPick[]>();
  for (const row of input.picks) {
    if (!row.draftId) continue;
    const list = picksByDraft.get(row.draftId) ?? [];
    list.push(row);
    picksByDraft.set(row.draftId, list);
  }

  const results: ManagerFirstRoundDraftStat[] = [];

  for (const draft of input.drafts) {
    if (!draft.draftId) continue;
    const allPicks = picksByDraft.get(draft.draftId) ?? [];
    if (allPicks.length === 0) continue;

    const firstRound = allPicks
      .filter(
        (row) =>
          row.round === 1 &&
          resolvePickManagerId(row, draftById, input.rosterOwnerBySeason) ===
            input.managerId,
      )
      .sort((a, b) => (a.pickNo ?? a.draftSlot ?? 0) - (b.pickNo ?? b.draftSlot ?? 0));

    const inSeason =
      (draft.leagueSeasonId != null && seasonIds.has(draft.leagueSeasonId)) ||
      firstRound.length > 0;
    if (!inSeason) continue;

    results.push({
      draftId: draft.draftId,
      season: draft.season,
      leagueSeasonId: draft.leagueSeasonId,
      draftType: draft.type,
      picks: firstRound.map((row) => {
        const catalog = row.playerId ? input.playersById?.get(row.playerId) : undefined;
        return {
          pickNo: row.pickNo,
          draftSlot: row.draftSlot,
          playerId: row.playerId,
          fullName: row.playerName ?? catalog?.fullName ?? null,
          position: row.position ?? catalog?.position ?? null,
          team: catalog?.team ?? null,
        };
      }),
    });
  }

  results.sort((a, b) => {
    const seasonCmp = (b.season ?? "").localeCompare(a.season ?? "");
    if (seasonCmp !== 0) return seasonCmp;
    const draftA = draftById.get(a.draftId);
    const draftB = draftById.get(b.draftId);
    return (draftB?.startTime ?? 0) - (draftA?.startTime ?? 0);
  });

  return results;
}
