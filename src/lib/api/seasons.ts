import type {
  MatchupDetailResponse,
  SeasonDetailResponse,
  SeasonsHubResponse,
} from "../../../shared/api/seasons";
import type { PublicApiError } from "../../../shared/api/discovery";

export class SeasonsApiError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status: number) {
    super(message);
    this.name = "SeasonsApiError";
    this.code = code;
    this.status = status;
  }
}

async function parseJson<T>(
  response: Response,
  guard: (value: unknown) => value is T,
): Promise<T> {
  const json: unknown = await response.json();
  if (!response.ok) {
    const err = json as PublicApiError;
    throw new SeasonsApiError(
      typeof err.error === "string" ? err.error : "unknown",
      typeof err.message === "string" ? err.message : `Request failed (${response.status})`,
      response.status,
    );
  }
  if (!guard(json)) {
    throw new SeasonsApiError("malformed", "Response failed validation", 502);
  }
  return json;
}

function isHub(value: unknown): value is SeasonsHubResponse {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.league === "object" &&
    record.league !== null &&
    Array.isArray(record.playoffLeaderboard) &&
    typeof record.playoffSampleMinimum === "number"
  );
}

function isDetail(value: unknown): value is SeasonDetailResponse {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.season === "object" &&
    record.season !== null &&
    Array.isArray(record.standings) &&
    Array.isArray(record.notables)
  );
}

function isMatchup(value: unknown): value is MatchupDetailResponse {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return typeof record.week === "number" && typeof record.stage === "string";
}

export async function fetchSeasonsHub(leagueId: string): Promise<SeasonsHubResponse> {
  const response = await fetch(`/api/leagues/${encodeURIComponent(leagueId)}/seasons`);
  return parseJson(response, isHub);
}

export async function fetchSeasonDetail(
  leagueId: string,
  season: string,
): Promise<SeasonDetailResponse> {
  const response = await fetch(
    `/api/leagues/${encodeURIComponent(leagueId)}/seasons/${encodeURIComponent(season)}`,
  );
  return parseJson(response, isDetail);
}

export async function fetchMatchupDetail(
  leagueId: string,
  season: string,
  week: number,
  matchupPairId: number,
): Promise<MatchupDetailResponse> {
  const response = await fetch(
    `/api/leagues/${encodeURIComponent(leagueId)}/seasons/${encodeURIComponent(season)}/matchups/${week}/${matchupPairId}`,
  );
  return parseJson(response, isMatchup);
}
