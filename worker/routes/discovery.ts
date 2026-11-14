import { validateSleeperUsername } from "../../shared/validation/username";
import {
  discoverByUserId,
  discoverByUsername,
  getLeagueSummary,
} from "../discovery/service";
import { requireSleeperId, uncachedSleeperJson } from "./leagueHandler";
import { invalidInput } from "./jsonResponse";

export async function handleDiscoveryByUsername(usernameRaw: string): Promise<Response> {
  const validation = validateSleeperUsername(usernameRaw);
  if (!validation.ok) return invalidInput(validation.message);

  return uncachedSleeperJson((client) => discoverByUsername(client, validation.username));
}

export async function handleDiscoveryByUserId(userIdRaw: string): Promise<Response> {
  const user = requireSleeperId(userIdRaw, "A valid Sleeper user id is required.");
  if ("response" in user) return user.response;

  return uncachedSleeperJson((client) =>
    discoverByUserId(client, user.id, { enrichParticipation: true, boardStats: true }),
  );
}

export async function handleLeagueSummary(leagueIdRaw: string): Promise<Response> {
  const league = requireSleeperId(leagueIdRaw, "A valid Sleeper league id is required.");
  if ("response" in league) return league.response;

  return uncachedSleeperJson((client) => getLeagueSummary(client, league.id));
}
