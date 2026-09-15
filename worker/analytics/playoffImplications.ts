/**
 * Playoff qualification implications (current season).
 *
 * Record-first: clinch / elimination / own-path use win-loss outcomes only.
 * Points-for / points-against are disclosed as Sleeper's default standings
 * tiebreak but are NOT used to claim clinch/elimination while regular-season
 * games remain (remaining scores are not projected).
 */

export type QualificationStatus =
  "clinched" | "eliminated" | "controls_own_path" | "requires_help" | "still_alive";

export type TiebreakMode = "points_for_then_against" | "unknown";

export type ImplicationTeamInput = {
  rosterSlotId: number;
  wins: number;
  losses: number;
  ties: number;
  pointsFor: number;
  pointsAgainst: number;
};

export type RemainingGameInput = {
  week: number;
  homeRosterSlotId: number;
  awayRosterSlotId: number;
};

export type TeamImplicationResult = {
  rosterSlotId: number;
  status: QualificationStatus;
  position: number | null;
  gamesRemaining: number;
  minPossibleWins: number;
  maxPossibleWins: number;
  possibleSeedMin: number | null;
  possibleSeedMax: number | null;
  seedRangeTiebreakDependent: boolean;
  notes: string[];
};

export type PlayoffImplicationsComputeResult = {
  teams: TeamImplicationResult[];
  scenariosEvaluated: number | null;
  enumerationCapped: boolean;
  scheduleKnown: boolean;
  whatMatters: Array<{
    week: number;
    homeRosterSlotId: number;
    awayRosterSlotId: number;
    explanation: string;
  }>;
  warnings: string[];
};

/** Binary W/L only — ties in remaining games are not enumerated. */
export const MAX_ENUMERATED_GAMES = 16;

type MutableRecord = {
  rosterSlotId: number;
  wins: number;
  losses: number;
  ties: number;
  pointsFor: number;
  pointsAgainst: number;
};

function cloneRecords(teams: ImplicationTeamInput[]): MutableRecord[] {
  return teams.map((t) => ({
    rosterSlotId: t.rosterSlotId,
    wins: t.wins,
    losses: t.losses,
    ties: t.ties,
    pointsFor: t.pointsFor,
    pointsAgainst: t.pointsAgainst,
  }));
}

/** Strict record compare: wins desc, losses asc. 0 = identical W-L-T. */
export function compareRecordOnly(a: MutableRecord, b: MutableRecord): number {
  if (a.wins !== b.wins) return b.wins - a.wins;
  if (a.losses !== b.losses) return a.losses - b.losses;
  if (a.ties !== b.ties) return b.ties - a.ties;
  return 0;
}

/**
 * Adverse sort for team `focusId`: when records tie, place focus last (worst seed).
 * Used for clinch checks under unknown / unused point tiebreaks.
 */
export function compareAdverseFor(
  focusId: number,
  a: MutableRecord,
  b: MutableRecord,
): number {
  const byRecord = compareRecordOnly(a, b);
  if (byRecord !== 0) return byRecord;
  if (a.rosterSlotId === focusId) return 1;
  if (b.rosterSlotId === focusId) return -1;
  return a.rosterSlotId - b.rosterSlotId;
}

/**
 * Favorable sort for team `focusId`: when records tie, place focus first (best seed).
 */
export function compareFavorableFor(
  focusId: number,
  a: MutableRecord,
  b: MutableRecord,
): number {
  const byRecord = compareRecordOnly(a, b);
  if (byRecord !== 0) return byRecord;
  if (a.rosterSlotId === focusId) return -1;
  if (b.rosterSlotId === focusId) return 1;
  return a.rosterSlotId - b.rosterSlotId;
}

function seedOf(sorted: MutableRecord[], rosterSlotId: number): number {
  const index = sorted.findIndex((t) => t.rosterSlotId === rosterSlotId);
  return index < 0 ? sorted.length + 1 : index + 1;
}

function makesPlayoffs(
  sorted: MutableRecord[],
  rosterSlotId: number,
  playoffSlots: number,
): boolean {
  return seedOf(sorted, rosterSlotId) <= playoffSlots;
}

function applyHomeWin(
  records: Map<number, MutableRecord>,
  homeId: number,
  awayId: number,
) {
  const home = records.get(homeId);
  const away = records.get(awayId);
  if (!home || !away) return;
  home.wins += 1;
  away.losses += 1;
}

function applyAwayWin(
  records: Map<number, MutableRecord>,
  homeId: number,
  awayId: number,
) {
  const home = records.get(homeId);
  const away = records.get(awayId);
  if (!home || !away) return;
  away.wins += 1;
  home.losses += 1;
}

function gamesRemainingByTeam(
  teams: ImplicationTeamInput[],
  remaining: RemainingGameInput[] | null,
): Map<number, number> {
  const map = new Map<number, number>();
  for (const t of teams) map.set(t.rosterSlotId, 0);
  if (!remaining) return map;
  for (const g of remaining) {
    map.set(g.homeRosterSlotId, (map.get(g.homeRosterSlotId) ?? 0) + 1);
    map.set(g.awayRosterSlotId, (map.get(g.awayRosterSlotId) ?? 0) + 1);
  }
  return map;
}

function currentPositions(teams: ImplicationTeamInput[]): Map<number, number> {
  const sorted = cloneRecords(teams).sort(compareRecordOnly);
  const map = new Map<number, number>();
  for (let i = 0; i < sorted.length; i += 1) {
    map.set(sorted[i]!.rosterSlotId, i + 1);
  }
  return map;
}

type ScenarioAgg = {
  playoffCount: number;
  seedMin: number;
  seedMax: number;
  seedTieAtCutoff: boolean;
  winsMin: number;
  winsMax: number;
};

function emptyAgg(wins: number): ScenarioAgg {
  return {
    playoffCount: 0,
    seedMin: Number.POSITIVE_INFINITY,
    seedMax: 0,
    seedTieAtCutoff: false,
    winsMin: wins,
    winsMax: wins,
  };
}

function cutoffHasRecordTie(sorted: MutableRecord[], playoffSlots: number): boolean {
  if (playoffSlots <= 0 || playoffSlots >= sorted.length) return false;
  const inCutoff = sorted[playoffSlots - 1]!;
  const outCutoff = sorted[playoffSlots]!;
  return compareRecordOnly(inCutoff, outCutoff) === 0;
}

/**
 * Enumerate remaining W/L outcomes (home win vs away win).
 * Returns null when capped (too many games).
 */
export function enumerateRemainingOutcomes(
  teams: ImplicationTeamInput[],
  remaining: RemainingGameInput[],
  playoffSlots: number,
  maxGames: number = MAX_ENUMERATED_GAMES,
): {
  byTeam: Map<number, ScenarioAgg>;
  scenarios: number;
  capped: boolean;
} | null {
  if (remaining.length > maxGames) {
    return null;
  }

  const base = cloneRecords(teams);
  const byTeam = new Map<number, ScenarioAgg>();
  for (const t of base) {
    byTeam.set(t.rosterSlotId, emptyAgg(t.wins));
  }

  const n = remaining.length;
  const scenarios = 1 << n;
  const recordMap = new Map<number, MutableRecord>();

  for (let mask = 0; mask < scenarios; mask += 1) {
    for (const t of base) {
      recordMap.set(t.rosterSlotId, {
        rosterSlotId: t.rosterSlotId,
        wins: t.wins,
        losses: t.losses,
        ties: t.ties,
        pointsFor: t.pointsFor,
        pointsAgainst: t.pointsAgainst,
      });
    }

    for (let i = 0; i < n; i += 1) {
      const game = remaining[i]!;
      if ((mask >> i) & 1) {
        applyHomeWin(recordMap, game.homeRosterSlotId, game.awayRosterSlotId);
      } else {
        applyAwayWin(recordMap, game.homeRosterSlotId, game.awayRosterSlotId);
      }
    }

    const sorted = [...recordMap.values()].sort(compareRecordOnly);
    const tiedCutoff = cutoffHasRecordTie(sorted, playoffSlots);

    for (const row of sorted) {
      const agg = byTeam.get(row.rosterSlotId)!;
      const seed = seedOf(sorted, row.rosterSlotId);
      agg.winsMin = Math.min(agg.winsMin, row.wins);
      agg.winsMax = Math.max(agg.winsMax, row.wins);
      agg.seedMin = Math.min(agg.seedMin, seed);
      agg.seedMax = Math.max(agg.seedMax, seed);
      if (seed <= playoffSlots) agg.playoffCount += 1;
      if (tiedCutoff && (seed === playoffSlots || seed === playoffSlots + 1)) {
        agg.seedTieAtCutoff = true;
      }
    }
  }

  return { byTeam, scenarios, capped: false };
}

/**
 * Conservative win ceilings/floors when schedule is unknown or enumeration capped.
 * Competitors' max wins are independent (overestimate) — avoids false clinches.
 */
export function computeIndependentWinBounds(
  teams: ImplicationTeamInput[],
  gamesLeft: Map<number, number>,
): Map<number, { minWins: number; maxWins: number }> {
  const map = new Map<number, { minWins: number; maxWins: number }>();
  for (const t of teams) {
    const left = gamesLeft.get(t.rosterSlotId) ?? 0;
    map.set(t.rosterSlotId, {
      minWins: t.wins,
      maxWins: t.wins + left,
    });
  }
  return map;
}

/**
 * Conservative clinch/elim from independent bounds (no shared-game accounting).
 * Clinched only if even losing out, team's wins strictly beat enough rivals' max wins.
 */
export function statusFromIndependentBounds(
  teams: ImplicationTeamInput[],
  playoffSlots: number,
  gamesLeft: Map<number, number>,
): Map<number, { status: QualificationStatus; minWins: number; maxWins: number }> {
  const bounds = computeIndependentWinBounds(teams, gamesLeft);
  const result = new Map<
    number,
    { status: QualificationStatus; minWins: number; maxWins: number }
  >();

  for (const team of teams) {
    const self = bounds.get(team.rosterSlotId)!;
    const others = teams
      .filter((t) => t.rosterSlotId !== team.rosterSlotId)
      .map((t) => bounds.get(t.rosterSlotId)!);

    // Worst case: self at minWins; rivals at maxWins. Count rivals who can finish
    // strictly ahead on wins alone (maxWins > self.minWins).
    const rivalsStrictlyAhead = others.filter((o) => o.maxWins > self.minWins).length;
    const clinched = rivalsStrictlyAhead < playoffSlots;

    // Best case: self at maxWins; rivals at minWins. Eliminated if enough rivals
    // are strictly ahead even then.
    const rivalsStrictlyAheadBest = others.filter((o) => o.minWins > self.maxWins).length;
    const eliminated = rivalsStrictlyAheadBest >= playoffSlots;

    let status: QualificationStatus;
    if (clinched) status = "clinched";
    else if (eliminated) status = "eliminated";
    else status = "still_alive";

    result.set(team.rosterSlotId, {
      status,
      minWins: self.minWins,
      maxWins: self.maxWins,
    });
  }

  return result;
}

function ownPathAndHelp(
  teams: ImplicationTeamInput[],
  remaining: RemainingGameInput[],
  playoffSlots: number,
  baseStatus: Map<number, QualificationStatus>,
): Map<number, QualificationStatus> {
  const out = new Map(baseStatus);

  for (const team of teams) {
    const current = out.get(team.rosterSlotId);
    if (current === "clinched" || current === "eliminated") continue;

    const myGames = remaining.filter(
      (g) =>
        g.homeRosterSlotId === team.rosterSlotId ||
        g.awayRosterSlotId === team.rosterSlotId,
    );
    const otherGames = remaining.filter(
      (g) =>
        g.homeRosterSlotId !== team.rosterSlotId &&
        g.awayRosterSlotId !== team.rosterSlotId,
    );

    if (myGames.length + otherGames.length > MAX_ENUMERATED_GAMES) {
      out.set(team.rosterSlotId, "still_alive");
      continue;
    }

    // Fix: team wins all of its games. Enumerate everyone else's games.
    const forcedWins = myGames.map((g) => {
      const homeWins = g.homeRosterSlotId === team.rosterSlotId;
      return { game: g, homeWins };
    });

    const otherCount = otherGames.length;
    const scenarios = 1 << otherCount;
    let alwaysIn = true;
    let everIn = false;

    for (let mask = 0; mask < scenarios; mask += 1) {
      const records = new Map<number, MutableRecord>();
      for (const t of teams) {
        records.set(t.rosterSlotId, {
          rosterSlotId: t.rosterSlotId,
          wins: t.wins,
          losses: t.losses,
          ties: t.ties,
          pointsFor: t.pointsFor,
          pointsAgainst: t.pointsAgainst,
        });
      }

      for (const forced of forcedWins) {
        if (forced.homeWins) {
          applyHomeWin(
            records,
            forced.game.homeRosterSlotId,
            forced.game.awayRosterSlotId,
          );
        } else {
          applyAwayWin(
            records,
            forced.game.homeRosterSlotId,
            forced.game.awayRosterSlotId,
          );
        }
      }

      for (let i = 0; i < otherCount; i += 1) {
        const game = otherGames[i]!;
        if ((mask >> i) & 1) {
          applyHomeWin(records, game.homeRosterSlotId, game.awayRosterSlotId);
        } else {
          applyAwayWin(records, game.homeRosterSlotId, game.awayRosterSlotId);
        }
      }

      // Adverse tiebreak for this team — must survive worst ordering among record ties.
      const sorted = [...records.values()].sort((a, b) =>
        compareAdverseFor(team.rosterSlotId, a, b),
      );
      const inPlayoffs = makesPlayoffs(sorted, team.rosterSlotId, playoffSlots);
      if (inPlayoffs) everIn = true;
      else alwaysIn = false;
    }

    if (alwaysIn && scenarios >= 1) {
      out.set(team.rosterSlotId, "controls_own_path");
    } else if (everIn) {
      out.set(team.rosterSlotId, "requires_help");
    } else {
      // Winning out never works under adverse ties — still not eliminated globally.
      out.set(team.rosterSlotId, "requires_help");
    }
  }

  return out;
}

function buildWhatMatters(
  remaining: RemainingGameInput[],
  statuses: Map<number, QualificationStatus>,
  focusWeek: number | null,
): PlayoffImplicationsComputeResult["whatMatters"] {
  if (focusWeek == null) return [];
  const weekGames = remaining.filter((g) => g.week === focusWeek);
  const items: PlayoffImplicationsComputeResult["whatMatters"] = [];

  for (const game of weekGames) {
    const homeStatus = statuses.get(game.homeRosterSlotId);
    const awayStatus = statuses.get(game.awayRosterSlotId);
    const parts: string[] = [];

    if (homeStatus === "requires_help" || homeStatus === "controls_own_path") {
      parts.push("Home side still fighting for a playoff spot");
    }
    if (awayStatus === "requires_help" || awayStatus === "controls_own_path") {
      parts.push("Away side still fighting for a playoff spot");
    }
    if (homeStatus === "clinched" && awayStatus === "eliminated") {
      parts.push("Result does not change qualification for either side");
    } else if (homeStatus === "eliminated" && awayStatus === "clinched") {
      parts.push("Result does not change qualification for either side");
    } else if (
      (homeStatus === "clinched" || homeStatus === "eliminated") &&
      (awayStatus === "requires_help" ||
        awayStatus === "controls_own_path" ||
        awayStatus === "still_alive")
    ) {
      parts.push("Away side’s playoff path is more sensitive to this result");
    } else if (
      (awayStatus === "clinched" || awayStatus === "eliminated") &&
      (homeStatus === "requires_help" ||
        homeStatus === "controls_own_path" ||
        homeStatus === "still_alive")
    ) {
      parts.push("Home side’s playoff path is more sensitive to this result");
    }

    if (parts.length === 0) {
      if (
        homeStatus === "clinched" ||
        homeStatus === "eliminated" ||
        awayStatus === "clinched" ||
        awayStatus === "eliminated"
      ) {
        continue;
      }
      parts.push("Both sides remain in the playoff race");
    }

    items.push({
      week: game.week,
      homeRosterSlotId: game.homeRosterSlotId,
      awayRosterSlotId: game.awayRosterSlotId,
      explanation: parts.join(". ") + ".",
    });
  }

  return items;
}

export function computePlayoffImplications(input: {
  teams: ImplicationTeamInput[];
  playoffSlots: number;
  remainingMatchups: RemainingGameInput[] | null;
  /** Week used for "what matters" (usually current NFL week). */
  focusWeek: number | null;
  maxEnumeratedGames?: number;
}): PlayoffImplicationsComputeResult {
  const { teams, playoffSlots, remainingMatchups, focusWeek } = input;
  const maxGames = input.maxEnumeratedGames ?? MAX_ENUMERATED_GAMES;
  const warnings: string[] = [];
  const positions = currentPositions(teams);
  const remaining = remainingMatchups ?? [];
  const scheduleKnown = remainingMatchups != null;
  const gamesLeft = scheduleKnown
    ? gamesRemainingByTeam(teams, remaining)
    : new Map(teams.map((t) => [t.rosterSlotId, 0]));

  if (!scheduleKnown) {
    warnings.push(
      "Remaining schedule was not recovered; only conservative clinch/elimination bounds are used.",
    );
  }

  warnings.push(
    "Remaining-game ties are not enumerated; only win/loss outcomes are considered.",
  );
  warnings.push(
    "Clinch and elimination use record only. Points-for / points-against are not projected for unfinished weeks.",
  );

  if (teams.length === 0 || playoffSlots <= 0) {
    return {
      teams: [],
      scenariosEvaluated: 0,
      enumerationCapped: false,
      scheduleKnown,
      whatMatters: [],
      warnings,
    };
  }

  if (!scheduleKnown || remaining.length === 0) {
    const independent = statusFromIndependentBounds(
      teams,
      playoffSlots,
      scheduleKnown ? gamesLeft : new Map(teams.map((t) => [t.rosterSlotId, 0])),
    );

    // Zero remaining with known schedule: finalize from current standings (adverse ties).
    if (scheduleKnown && remaining.length === 0) {
      const results: TeamImplicationResult[] = teams.map((t) => {
        const sortedAdverse = cloneRecords(teams).sort((a, b) =>
          compareAdverseFor(t.rosterSlotId, a, b),
        );
        const sortedFavorable = cloneRecords(teams).sort((a, b) =>
          compareFavorableFor(t.rosterSlotId, a, b),
        );
        const adverseSeed = seedOf(sortedAdverse, t.rosterSlotId);
        const favorableSeed = seedOf(sortedFavorable, t.rosterSlotId);
        const inAdverse = adverseSeed <= playoffSlots;
        const inFavorable = favorableSeed <= playoffSlots;
        let status: QualificationStatus;
        if (inAdverse) status = "clinched";
        else if (!inFavorable) status = "eliminated";
        else status = "still_alive";

        const tieDependent = favorableSeed !== adverseSeed;
        const notes: string[] = [];
        if (tieDependent) {
          notes.push("Record tied at the playoff cutoff; seed depends on tiebreak.");
        }

        return {
          rosterSlotId: t.rosterSlotId,
          status,
          position: positions.get(t.rosterSlotId) ?? null,
          gamesRemaining: 0,
          minPossibleWins: t.wins,
          maxPossibleWins: t.wins,
          possibleSeedMin: Math.min(favorableSeed, adverseSeed),
          possibleSeedMax: Math.max(favorableSeed, adverseSeed),
          seedRangeTiebreakDependent: tieDependent,
          notes,
        };
      });

      return {
        teams: results,
        scenariosEvaluated: 1,
        enumerationCapped: false,
        scheduleKnown: true,
        whatMatters: [],
        warnings,
      };
    }

    const results: TeamImplicationResult[] = teams.map((t) => {
      const row = independent.get(t.rosterSlotId)!;
      const notes: string[] = [];
      if (!scheduleKnown) {
        notes.push("Schedule unknown — path-dependent statuses are not claimed.");
      }
      return {
        rosterSlotId: t.rosterSlotId,
        status: row.status,
        position: positions.get(t.rosterSlotId) ?? null,
        gamesRemaining: gamesLeft.get(t.rosterSlotId) ?? 0,
        minPossibleWins: row.minWins,
        maxPossibleWins: row.maxWins,
        possibleSeedMin: null,
        possibleSeedMax: null,
        seedRangeTiebreakDependent: true,
        notes,
      };
    });

    return {
      teams: results,
      scenariosEvaluated: null,
      enumerationCapped: false,
      scheduleKnown,
      whatMatters: [],
      warnings,
    };
  }

  const enumerated = enumerateRemainingOutcomes(teams, remaining, playoffSlots, maxGames);

  if (!enumerated) {
    warnings.push(
      `Remaining games (${remaining.length}) exceed enumeration cap (${maxGames}); using conservative win bounds.`,
    );
    const independent = statusFromIndependentBounds(teams, playoffSlots, gamesLeft);
    const results: TeamImplicationResult[] = teams.map((t) => {
      const row = independent.get(t.rosterSlotId)!;
      return {
        rosterSlotId: t.rosterSlotId,
        status: row.status,
        position: positions.get(t.rosterSlotId) ?? null,
        gamesRemaining: gamesLeft.get(t.rosterSlotId) ?? 0,
        minPossibleWins: row.minWins,
        maxPossibleWins: row.maxWins,
        possibleSeedMin: null,
        possibleSeedMax: null,
        seedRangeTiebreakDependent: true,
        notes: ["Enumeration capped — seed ranges omitted."],
      };
    });

    return {
      teams: results,
      scenariosEvaluated: null,
      enumerationCapped: true,
      scheduleKnown: true,
      whatMatters: buildWhatMatters(
        remaining,
        new Map([...independent].map(([id, v]) => [id, v.status])),
        focusWeek,
      ),
      warnings,
    };
  }

  const baseStatus = new Map<number, QualificationStatus>();
  for (const [id, agg] of enumerated.byTeam) {
    if (agg.playoffCount === enumerated.scenarios) baseStatus.set(id, "clinched");
    else if (agg.playoffCount === 0) baseStatus.set(id, "eliminated");
    else baseStatus.set(id, "still_alive");
  }

  // Re-check clinch/elim with adverse/favorable ordering across a fresh enumeration
  // is already approximate via record sort stability; refine own-path next.
  const refined = ownPathAndHelp(teams, remaining, playoffSlots, baseStatus);

  // Strengthen clinch/elim using adverse/favorable at each scenario would be ideal;
  // for playoffCount we used stable roster id order. Recompute clinch with adverse:
  const clinchElim = recomputeClinchElimAdverse(
    teams,
    remaining,
    playoffSlots,
    enumerated.scenarios,
  );
  for (const [id, status] of clinchElim) {
    if (status === "clinched" || status === "eliminated") {
      refined.set(id, status);
    }
  }
  // Re-apply own path for anyone still alive after adverse clinch pass
  const afterClinch = ownPathAndHelp(teams, remaining, playoffSlots, refined);

  const results: TeamImplicationResult[] = teams.map((t) => {
    const agg = enumerated.byTeam.get(t.rosterSlotId)!;
    const status = afterClinch.get(t.rosterSlotId) ?? "still_alive";
    const notes: string[] = [];
    if (agg.seedTieAtCutoff) {
      notes.push("At least one scenario ties on record at the playoff cutoff.");
    }
    if (status === "controls_own_path") {
      notes.push("Winning remaining games guarantees a playoff spot (record-based).");
    }
    if (status === "requires_help") {
      notes.push("Winning out is not enough — needs help from other results.");
    }

    const seedMin = Number.isFinite(agg.seedMin) ? agg.seedMin : null;
    const seedMax = agg.seedMax > 0 ? agg.seedMax : null;

    return {
      rosterSlotId: t.rosterSlotId,
      status,
      position: positions.get(t.rosterSlotId) ?? null,
      gamesRemaining: gamesLeft.get(t.rosterSlotId) ?? 0,
      minPossibleWins: agg.winsMin,
      maxPossibleWins: agg.winsMax,
      possibleSeedMin: seedMin,
      possibleSeedMax: seedMax,
      seedRangeTiebreakDependent: agg.seedTieAtCutoff || seedMin !== seedMax,
      notes,
    };
  });

  return {
    teams: results,
    scenariosEvaluated: enumerated.scenarios,
    enumerationCapped: false,
    scheduleKnown: true,
    whatMatters: buildWhatMatters(remaining, afterClinch, focusWeek),
    warnings,
  };
}

function recomputeClinchElimAdverse(
  teams: ImplicationTeamInput[],
  remaining: RemainingGameInput[],
  playoffSlots: number,
  _scenarios: number,
): Map<number, QualificationStatus> {
  const n = remaining.length;
  const total = 1 << n;
  const alwaysIn = new Map<number, boolean>();
  const everIn = new Map<number, boolean>();
  for (const t of teams) {
    alwaysIn.set(t.rosterSlotId, true);
    everIn.set(t.rosterSlotId, false);
  }

  for (let mask = 0; mask < total; mask += 1) {
    const records = new Map<number, MutableRecord>();
    for (const t of teams) {
      records.set(t.rosterSlotId, {
        rosterSlotId: t.rosterSlotId,
        wins: t.wins,
        losses: t.losses,
        ties: t.ties,
        pointsFor: t.pointsFor,
        pointsAgainst: t.pointsAgainst,
      });
    }
    for (let i = 0; i < n; i += 1) {
      const game = remaining[i]!;
      if ((mask >> i) & 1) {
        applyHomeWin(records, game.homeRosterSlotId, game.awayRosterSlotId);
      } else {
        applyAwayWin(records, game.homeRosterSlotId, game.awayRosterSlotId);
      }
    }

    const baseSorted = [...records.values()];
    for (const t of teams) {
      const adverse = [...baseSorted].sort((a, b) =>
        compareAdverseFor(t.rosterSlotId, a, b),
      );
      const favorable = [...baseSorted].sort((a, b) =>
        compareFavorableFor(t.rosterSlotId, a, b),
      );
      const inAdverse = makesPlayoffs(adverse, t.rosterSlotId, playoffSlots);
      const inFavorable = makesPlayoffs(favorable, t.rosterSlotId, playoffSlots);
      if (!inAdverse) alwaysIn.set(t.rosterSlotId, false);
      if (inFavorable) everIn.set(t.rosterSlotId, true);
    }
  }

  const out = new Map<number, QualificationStatus>();
  for (const t of teams) {
    if (alwaysIn.get(t.rosterSlotId)) out.set(t.rosterSlotId, "clinched");
    else if (!everIn.get(t.rosterSlotId)) out.set(t.rosterSlotId, "eliminated");
    else out.set(t.rosterSlotId, "still_alive");
  }
  return out;
}

/** Detect unsupported league formats from Sleeper settings bag. */
export function detectPlayoffImplicationsSupport(
  settings: Record<string, unknown> | null,
): {
  supported: boolean;
  reason: string | null;
  tiebreakMode: TiebreakMode;
  playoffSlots: number | null;
  playoffWeekStart: number | null;
  divisions: number | null;
  leagueAverageMatch: boolean;
} {
  if (!settings) {
    return {
      supported: false,
      reason: "League settings are unavailable.",
      tiebreakMode: "unknown",
      playoffSlots: null,
      playoffWeekStart: null,
      divisions: null,
      leagueAverageMatch: false,
    };
  }

  const playoffSlots = readNum(settings, "playoff_teams");
  const playoffWeekStart = readNum(settings, "playoff_week_start");
  const divisions = readNum(settings, "divisions");
  const leagueAverageMatch = readNum(settings, "league_average_match") === 1;

  if (playoffSlots == null || playoffSlots < 2) {
    return {
      supported: false,
      reason: "Playoff team count (playoff_teams) is missing or invalid.",
      tiebreakMode: "unknown",
      playoffSlots,
      playoffWeekStart,
      divisions,
      leagueAverageMatch,
    };
  }

  if (playoffWeekStart == null || playoffWeekStart < 1) {
    return {
      supported: false,
      reason: "Playoff start week (playoff_week_start) is missing or invalid.",
      tiebreakMode: "unknown",
      playoffSlots,
      playoffWeekStart,
      divisions,
      leagueAverageMatch,
    };
  }

  if (divisions != null && divisions > 0) {
    return {
      supported: false,
      reason: "Divisional playoff qualification is not modeled.",
      tiebreakMode: "unknown",
      playoffSlots,
      playoffWeekStart,
      divisions,
      leagueAverageMatch,
    };
  }

  if (leagueAverageMatch) {
    return {
      supported: false,
      reason: "League-average (median) matchup weeks are not modeled.",
      tiebreakMode: "unknown",
      playoffSlots,
      playoffWeekStart,
      divisions,
      leagueAverageMatch,
    };
  }

  // Sleeper default standings tiebreak: PF then higher PA (support article).
  // We disclose it but do not project remaining points into clinch math.
  return {
    supported: true,
    reason: null,
    tiebreakMode: "points_for_then_against",
    playoffSlots,
    playoffWeekStart,
    divisions,
    leagueAverageMatch,
  };
}

function readNum(settings: Record<string, unknown>, key: string): number | null {
  const value = settings[key];
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}
