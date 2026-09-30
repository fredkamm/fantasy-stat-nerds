import type { LineupResponse } from "../../shared/api/lineup";
import { SleeperClient } from "../sleeper/client";
import { json, sleeperErrorResponse } from "./jsonResponse";
import { assembleLineup } from "../lineup/assemble";

type LineupSession = {
  sleeperLink: { userId: string } | null;
};

export async function handleLineup(env: Env, session: LineupSession): Promise<Response> {
  void env;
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
    );
    return json(result);
  } catch (error) {
    return sleeperErrorResponse(error);
  }
}
