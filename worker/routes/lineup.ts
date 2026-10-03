import type { SessionUser } from "../auth/access";
import { assembleLineup } from "../lineup/assemble";
import { handleLinkedTool } from "../tools/handleTool";

export function handleLineup(session: SessionUser, request: Request): Promise<Response> {
  return handleLinkedTool(session, request, assembleLineup);
}
