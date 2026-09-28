import type { PublicApiError } from "../../shared/api/discovery";
import type {
  ManagerProfilePreviewResponse,
  ManagerProfileResponse,
} from "../../shared/api/managerProfile";
import { buildManagerProfile, ManagerNotInLeagueError } from "../league/managerProfile";
import { cachedSleeperJson, requireSleeperId } from "./leagueHandler";
import { json } from "./jsonResponse";

export function toManagerPreview(
  profile: ManagerProfileResponse,
): ManagerProfilePreviewResponse {
  return {
    managerId: profile.managerId,
    displayName: profile.displayName,
    username: profile.username,
    avatarUrl: profile.avatarUrl,
    membershipStatus: profile.membershipStatus,
    teamName: profile.teamName,
    seasonsParticipated: profile.seasonsParticipated,
    awards: profile.awards,
    career: profile.career,
    latestSeason: profile.seasonHistory[0] ?? null,
    seasonCount: profile.seasonHistory.length,
  };
}

function notInLeague(error: unknown): Response | undefined {
  if (!(error instanceof ManagerNotInLeagueError)) return undefined;
  return json(
    { error: "not_found", message: error.message } satisfies PublicApiError,
    404,
  );
}

export async function handleManagerPreview(
  request: Request,
  leagueIdRaw: string,
  managerIdRaw: string,
): Promise<Response> {
  const league = requireSleeperId(leagueIdRaw, "A valid Sleeper league id is required.");
  if ("response" in league) return league.response;
  const manager = requireSleeperId(
    managerIdRaw,
    "A valid Sleeper manager (user) id is required.",
  );
  if ("response" in manager) return manager.response;

  return cachedSleeperJson(
    request,
    async (client) =>
      toManagerPreview(await buildManagerProfile(client, league.id, manager.id)),
    notInLeague,
  );
}

export async function handleManagerProfile(
  request: Request,
  leagueIdRaw: string,
  managerIdRaw: string,
): Promise<Response> {
  const league = requireSleeperId(leagueIdRaw, "A valid Sleeper league id is required.");
  if ("response" in league) return league.response;
  const manager = requireSleeperId(
    managerIdRaw,
    "A valid Sleeper manager (user) id is required.",
  );
  if ("response" in manager) return manager.response;

  return cachedSleeperJson(
    request,
    (client) => buildManagerProfile(client, league.id, manager.id),
    notInLeague,
  );
}
