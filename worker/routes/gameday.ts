import type { SessionUser } from "../auth/access";
import { assembleGameday, parseGamedayLeagueIds } from "../gameday/assemble";
import { handleLinkedTool } from "../tools/handleTool";

export function handleGameday(session: SessionUser, request: Request): Promise<Response> {
  const url = new URL(request.url);
  const fresh = url.searchParams.get("fresh") === "1";
  const leagueIds = parseGamedayLeagueIds(url.searchParams.get("leagueIds"));
  return handleLinkedTool(session, request, (client, userId, now) =>
    assembleGameday(client, userId, now, { fresh, leagueIds }),
  );
}
