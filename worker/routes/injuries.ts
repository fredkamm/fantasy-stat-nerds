import type { InjuriesResponse } from "../../shared/api/injuries";
import type { SessionUser } from "../auth/access";
import { assembleInjuries } from "../injuries/assemble";
import { SleeperClient } from "../sleeper/client";
import { json, sleeperErrorResponse } from "./jsonResponse";

export async function handleInjuries(session: SessionUser): Promise<Response> {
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
    );
    return json(result);
  } catch (error) {
    return sleeperErrorResponse(error);
  }
}
