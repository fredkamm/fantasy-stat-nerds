import type { SessionUser } from "../auth/access";
import { handleLinkedTool } from "../tools/handleTool";
import { assembleWaivers } from "../waivers/assemble";

export function handleWaivers(
  session: SessionUser,
  request: Request,
): Promise<Response> {
  return handleLinkedTool(session, request, assembleWaivers);
}
