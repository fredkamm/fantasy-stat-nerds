import type { Player } from "../../shared/domain/player";
import type { GamedayPlayer, GamedayReport, GamedaySide } from "../../shared/api/gameday";
import { sleeperAvatarUrl } from "../../shared/sleeper/display";
import { SKIP_SLOTS, playerName } from "../../shared/sleeper/slots";
import { medianOf } from "../analytics/median";
import { projectedPoints } from "../lineup/projection";
import type {
  SleeperLeague,
  SleeperLeagueUser,
  SleeperRoster,
} from "../sleeper/schemas/league";
import type { SleeperMatchup } from "../sleeper/schemas/matchup";
import type { SleeperStatMap } from "../sleeper/schemas/week";
import {
  gameHasStarted,
  gameIsLive,
  opponentLabel,
  scheduleInfo,
  type TeamInfo,
} from "./schedule";

const BENCH_SLOTS = new Set(["BN", "TAXI"]);
const RULED_OUT_INJURY = new Set(["out", "ir", "pup", "sus", "na", "cov", "dnr"]);
const RULED_OUT_STATUS = new Set(["inactive", "injured reserve", "non football injury"]);
const PLAYED_STAT_KEYS = [
  "gp",
  "gms_active",
  "off_snp",
  "def_snp",
  "st_snp",
  "rush_att",
  "pass_att",
  "rec",
  "rec_tgt",
] as const;

function asNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function playedThisWeek(
  playerId: string,
  weekStats: SleeperStatMap | null | undefined,
): boolean {
  const row = weekStats?.[playerId];
  if (!row) return false;
  for (const key of PLAYED_STAT_KEYS) {
    const value = asNumber(row[key]);
    if (value != null && value > 0) return true;
  }
  return false;
}

function isRuledOut(
  player: Player | undefined,
  playerId: string,
  weekStats: SleeperStatMap | null | undefined,
): boolean {
  if (!player || playedThisWeek(playerId, weekStats)) return false;
  const injury = (player.injuryStatus ?? "").trim().toLowerCase();
  if (RULED_OUT_INJURY.has(injury)) return true;
  const status = (player.status ?? "").trim().toLowerCase();
  if (RULED_OUT_STATUS.has(status)) return true;
  return player.active === false;
}

function playerTeam(player: Player | undefined): string | null {
  const team = player?.team?.trim();
  return team ? team.toUpperCase() : null;
}

function formatRecord(roster: SleeperRoster | null): string {
  if (!roster) return "";
  const settings = roster.settings ?? {};
  const wins = asNumber(settings.wins);
  const losses = asNumber(settings.losses);
  if (wins == null || losses == null) return "";
  const ties = asNumber(settings.ties) ?? 0;
  if (ties) return `${Math.trunc(wins)}-${Math.trunc(losses)}-${Math.trunc(ties)}`;
  return `${Math.trunc(wins)}-${Math.trunc(losses)}`;
}

function ownerSide(
  roster: SleeperRoster | null,
  users: readonly SleeperLeagueUser[],
): Pick<GamedaySide, "name" | "avatarUrl" | "displayName" | "username"> {
  if (!roster) {
    return { name: "—", avatarUrl: null, displayName: null, username: null };
  }
  const user = users.find((row) => row.user_id === roster.owner_id);
  const displayName = user?.display_name?.trim() || null;
  const username = user?.username?.trim() || null;
  const fromMeta = user?.metadata?.team_name;
  const team = typeof fromMeta === "string" ? fromMeta.trim() : "";
  return {
    name: team || displayName || username || "—",
    avatarUrl: sleeperAvatarUrl(user?.avatar),
    displayName,
    username,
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

function findRosterById(
  rosters: readonly SleeperRoster[],
  rosterId: number | null | undefined,
): SleeperRoster | null {
  if (rosterId == null) return null;
  return rosters.find((roster) => roster.roster_id === rosterId) ?? null;
}

function matchupForRoster(
  matchups: readonly SleeperMatchup[],
  rosterId: number | null | undefined,
): SleeperMatchup | null {
  if (rosterId == null) return null;
  return matchups.find((row) => row.roster_id === rosterId) ?? null;
}

function weekRoster(
  roster: SleeperRoster | null,
  matchups: readonly SleeperMatchup[],
): SleeperRoster | null {
  if (!roster) return null;
  const starters = matchupForRoster(matchups, roster.roster_id)?.starters;
  if (!starters || starters.length === 0) return roster;
  return { ...roster, starters: [...starters] };
}

function findOpponent(
  matchups: readonly SleeperMatchup[],
  myRoster: SleeperRoster | null,
  rosters: readonly SleeperRoster[],
): SleeperRoster | null {
  if (!myRoster) return null;
  const mine = matchupForRoster(matchups, myRoster.roster_id);
  if (!mine || mine.matchup_id == null) return null;
  const row = matchups.find(
    (entry) => entry.matchup_id === mine.matchup_id && entry.roster_id !== mine.roster_id,
  );
  return row ? findRosterById(rosters, row.roster_id) : null;
}

function startingSlots(
  league: SleeperLeague,
  roster: SleeperRoster | null,
): Array<[string, string]> {
  const positions = (league.roster_positions ?? []).filter(
    (slot) => !SKIP_SLOTS.has(slot.toUpperCase()),
  );
  const starters = [...(roster?.starters ?? [])];
  while (starters.length < positions.length) starters.push("0");
  return positions.map((slot, index) => [slot, starters[index] ?? "0"]);
}

function benchIds(roster: SleeperRoster, starterIds: Set<string>): string[] {
  const reserved = new Set(roster.reserve ?? []);
  const taxi = new Set(roster.taxi ?? []);
  const out: string[] = [];
  for (const playerId of roster.players ?? []) {
    if (
      !playerId ||
      playerId === "0" ||
      starterIds.has(playerId) ||
      reserved.has(playerId) ||
      taxi.has(playerId)
    ) {
      continue;
    }
    out.push(playerId);
  }
  return out;
}

function actualPoints(
  playerId: string,
  pointsMap: Record<string, number | null> | null | undefined,
  team: string | null,
  schedule: ReadonlyMap<string, TeamInfo>,
  now: number,
): number | null {
  if (!gameHasStarted(team, schedule, now)) return null;
  const value = pointsMap?.[playerId];
  return typeof value === "number" ? value : 0;
}

function playerRows(
  league: SleeperLeague,
  roster: SleeperRoster | null,
  players: ReadonlyMap<string, Player>,
  playingTeams: ReadonlySet<string>,
  projections: SleeperStatMap | null,
  schedule: ReadonlyMap<string, TeamInfo>,
  pointsMap: Record<string, number | null> | null | undefined,
  weekStats: SleeperStatMap | null,
  now: number,
  startersOnly: boolean,
): GamedayPlayer[] {
  if (!roster) return [];
  const slots = startingSlots(league, roster);
  const starterIds = new Set(
    slots
      .map(([, playerId]) => playerId)
      .filter((playerId) => playerId && playerId !== "0"),
  );
  const rows: GamedayPlayer[] = [];
  const seen = new Set<string>();

  const addRow = (slot: string, playerId: string | null | undefined) => {
    if (!playerId || playerId === "0" || seen.has(playerId)) return;
    const player = players.get(playerId);
    if (isRuledOut(player, playerId, weekStats)) return;
    const team = playerTeam(player);
    if (!team || !playingTeams.has(team)) return;
    seen.add(playerId);
    const info = scheduleInfo(schedule, team);
    rows.push({
      playerId,
      slot,
      name: playerName(player ?? null, playerId),
      team,
      opponent: opponentLabel(info),
      kickoff: info?.kickoff ?? null,
      live: gameIsLive(team, schedule),
      projection: projections
        ? projectedPoints(
            projections[playerId],
            league.scoring_settings,
            player?.position ?? null,
          )
        : null,
      points: actualPoints(playerId, pointsMap, team, schedule, now),
    });
  };

  for (const [slot, playerId] of slots) addRow(slot, playerId);
  if (!startersOnly) {
    for (const playerId of benchIds(roster, starterIds)) addRow("BN", playerId);
    for (const playerId of roster.taxi ?? []) addRow("TAXI", playerId);
  }

  rows.sort((a, b) => {
    const benchA = BENCH_SLOTS.has(a.slot) ? 1 : 0;
    const benchB = BENCH_SLOTS.has(b.slot) ? 1 : 0;
    if (benchA !== benchB) return benchA - benchB;
    const missingA = a.kickoff == null ? 1 : 0;
    const missingB = b.kickoff == null ? 1 : 0;
    if (missingA !== missingB) return missingA - missingB;
    if ((a.kickoff ?? 0) !== (b.kickoff ?? 0)) return (a.kickoff ?? 0) - (b.kickoff ?? 0);
    return a.name.toLowerCase().localeCompare(b.name.toLowerCase());
  });
  return rows;
}

function countStarters(
  roster: SleeperRoster | null,
  players: ReadonlyMap<string, Player>,
  predicate: (team: string) => boolean,
): number {
  if (!roster) return 0;
  let total = 0;
  for (const playerId of roster.starters ?? []) {
    if (!playerId || playerId === "0") continue;
    const team = playerTeam(players.get(playerId));
    if (team && predicate(team)) total += 1;
  }
  return total;
}

function hasMedian(league: SleeperLeague): boolean {
  return Boolean(league.settings?.league_average_match);
}

function leagueMedian(matchups: readonly SleeperMatchup[]): number | null {
  return medianOf(matchups.map((row) => row.points ?? 0));
}

function side(
  owner: Pick<GamedaySide, "name" | "avatarUrl" | "displayName" | "username">,
  record: string,
  points: number,
  live: number,
  left: number,
  players: GamedayPlayer[],
): GamedaySide {
  return { ...owner, record, points, live, left, players };
}

export function buildReport(
  league: SleeperLeague,
  userId: string,
  rosters: readonly SleeperRoster[],
  matchups: readonly SleeperMatchup[],
  users: readonly SleeperLeagueUser[],
  players: ReadonlyMap<string, Player>,
  playingTeams: ReadonlySet<string>,
  projections: SleeperStatMap | null,
  weekStats: SleeperStatMap | null,
  schedule: ReadonlyMap<string, TeamInfo>,
  now: number,
): GamedayReport {
  const myRoster = weekRoster(findRoster(rosters, userId), matchups);
  const oppRoster = weekRoster(findOpponent(matchups, myRoster, rosters), matchups);
  const mine = matchupForRoster(matchups, myRoster?.roster_id);
  const opp = matchupForRoster(matchups, oppRoster?.roster_id);
  const myPts = mine?.points ?? 0;
  const oppPts = opp?.points ?? 0;

  const youPlayers = playerRows(
    league,
    myRoster,
    players,
    playingTeams,
    projections,
    schedule,
    mine?.players_points,
    weekStats,
    now,
    false,
  );
  const oppPlayers = playerRows(
    league,
    oppRoster,
    players,
    playingTeams,
    projections,
    schedule,
    opp?.players_points,
    weekStats,
    now,
    true,
  );

  return {
    leagueId: league.league_id,
    name: (league.name || league.league_id).trim(),
    avatarUrl: sleeperAvatarUrl(league.avatar),
    diff: myPts - oppPts,
    median: hasMedian(league) ? leagueMedian(matchups) : null,
    you: side(
      ownerSide(myRoster, users),
      formatRecord(myRoster),
      myPts,
      countStarters(myRoster, players, (team) => gameIsLive(team, schedule)),
      countStarters(
        myRoster,
        players,
        (team) => !gameHasStarted(team, schedule, now, true),
      ),
      youPlayers,
    ),
    opponent: side(
      ownerSide(oppRoster, users),
      formatRecord(oppRoster),
      oppPts,
      countStarters(oppRoster, players, (team) => gameIsLive(team, schedule)),
      countStarters(
        oppRoster,
        players,
        (team) => !gameHasStarted(team, schedule, now, true),
      ),
      oppPlayers,
    ),
  };
}
