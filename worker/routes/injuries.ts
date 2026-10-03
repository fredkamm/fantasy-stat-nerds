import type { InjuriesResponse } from "../../shared/api/injuries";
import type { SessionUser } from "../auth/access";
import { assembleInjuries } from "../injuries/assemble";
import { SleeperClient } from "../sleeper/client";
import { json, sleeperErrorResponse } from "./jsonResponse";

function focusLeagueId(request: Request): string | null {
  const raw = new URL(request.url).searchParams.get("leagueId");
  if (!raw || !/^[0-9]+$/.test(raw)) return null;
  return raw;
}

export async function handleInjuries(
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
    const result: InjuriesResponse = await assembleInjuries(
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
