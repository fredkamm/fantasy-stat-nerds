import { SleeperClient } from "../sleeper";
import { withJsonCache } from "../http/cachedJson";
import { invalidInput, json, sleeperErrorResponse } from "./jsonResponse";

const SLEEPER_ID = /^\d{5,}$/;

export function parseSleeperId(raw: string): string | null {
  const id = raw.trim();
  if (!id || !SLEEPER_ID.test(id)) return null;
  return id;
}

export function requireSleeperId(
  raw: string,
  message: string,
): { id: string } | { response: Response } {
  const id = parseSleeperId(raw);
  if (!id) return { response: invalidInput(message) };
  return { id };
}

export function requireLeagueSeason(
  leagueIdRaw: string,
  seasonRaw: string,
): { leagueId: string; season: string } | { response: Response } {
  const league = requireSleeperId(leagueIdRaw, "A valid Sleeper league id is required.");
  if ("response" in league) return league;
  const season = decodeURIComponent(seasonRaw).trim();
  if (!season) return { response: invalidInput("Season is required.") };
  return { leagueId: league.id, season };
}

type MapError = (error: unknown) => Response | undefined;

async function runSleeperCall(
  load: (client: SleeperClient) => Promise<unknown>,
  cacheable: boolean,
  onError?: MapError,
): Promise<Response> {
  try {
    const client = new SleeperClient();
    const result = await load(client);
    return cacheable ? json(result, 200, true) : json(result);
  } catch (error) {
    return onError?.(error) ?? sleeperErrorResponse(error);
  }
}

export function cachedSleeperJson(
  request: Request,
  load: (client: SleeperClient) => Promise<unknown>,
  onError?: MapError,
): Promise<Response> {
  return withJsonCache(request, () => runSleeperCall(load, true, onError));
}

export function uncachedSleeperJson(
  load: (client: SleeperClient) => Promise<unknown>,
  onError?: MapError,
): Promise<Response> {
  return runSleeperCall(load, false, onError);
}
