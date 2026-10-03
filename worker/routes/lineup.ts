import type { LineupResponse } from "../../shared/api/lineup";
import type { SessionUser } from "../auth/access";
import { SleeperClient } from "../sleeper/client";
import { json, sleeperErrorResponse } from "./jsonResponse";
import { assembleLineup } from "../lineup/assemble";

function focusLeagueId(request: Request): string | null {
  const raw = new URL(request.url).searchParams.get("leagueId");
  if (!raw || !/^[0-9]+$/.test(raw)) return null;
  return raw;
}

export async function handleLineup(
  session: SessionUser,
  request: Request,
): Promise<Response> {
  if (!session.sleeperLink) {
    return json(
      {
        error: "sleeper_link_required",
        message: "Link a Sleeper account to see your leagues.",
      },
      403,
    );
  }

  try {
    const result: LineupResponse = await assembleLineup(
      new SleeperClient(),
      session.sleeperLink.userId,
      Date.now(),
      focusLeagueId(request),
    );
    return json(result);
  } catch (error) {
    return sleeperErrorResponse(error);
  }
}
