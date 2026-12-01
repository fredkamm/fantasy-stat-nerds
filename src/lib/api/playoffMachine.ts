import type {
  PlayoffMachineGame,
  PlayoffMachineResponse,
  PlayoffMachineStatus,
  PlayoffMachineTeam,
} from "../../../shared/api/playoffMachine";
import { parseApiJson } from "./parseApiJson";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isStatus(value: unknown): value is PlayoffMachineStatus {
  return value === "ready" || value === "empty" || value === "unsupported";
}

function isLeague(value: unknown): boolean {
  return (
    isRecord(value) &&
    typeof value.leagueId === "string" &&
    typeof value.name === "string" &&
    (typeof value.avatarUrl === "string" || value.avatarUrl === null)
  );
}

function isTeam(value: unknown): value is PlayoffMachineTeam {
  return (
    isRecord(value) &&
    typeof value.rosterId === "number" &&
    typeof value.name === "string" &&
    (typeof value.avatarUrl === "string" || value.avatarUrl === null) &&
    (typeof value.displayName === "string" || value.displayName === null) &&
    (typeof value.username === "string" || value.username === null) &&
    typeof value.wins === "number" &&
    typeof value.losses === "number" &&
    typeof value.ties === "number" &&
    typeof value.pointsFor === "number" &&
    typeof value.pointsAgainst === "number"
  );
}

function isGame(value: unknown): value is PlayoffMachineGame {
  return (
    isRecord(value) &&
    typeof value.week === "number" &&
    typeof value.homeRosterId === "number" &&
    typeof value.awayRosterId === "number"
  );
}

function isPlayoffMachine(value: unknown): value is PlayoffMachineResponse {
  return (
    isRecord(value) &&
    Array.isArray(value.leagues) &&
    value.leagues.every(isLeague) &&
    (typeof value.leagueId === "string" || value.leagueId === null) &&
    isStatus(value.status) &&
    (typeof value.message === "string" || value.message === null) &&
    typeof value.median === "boolean" &&
    (typeof value.playoffTeams === "number" || value.playoffTeams === null) &&
    Array.isArray(value.weeks) &&
    value.weeks.every((week) => typeof week === "number") &&
    Array.isArray(value.teams) &&
    value.teams.every(isTeam) &&
    Array.isArray(value.games) &&
    value.games.every(isGame)
  );
}

export async function fetchPlayoffMachine(
  leagueId?: string,
  signal?: AbortSignal,
): Promise<PlayoffMachineResponse> {
  const query = leagueId ? `?leagueId=${encodeURIComponent(leagueId)}` : "";
  const response = await fetch(`/api/tools/playoff-machine${query}`, { signal });
  return parseApiJson(response, isPlayoffMachine);
}
