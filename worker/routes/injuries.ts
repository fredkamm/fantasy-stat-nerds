import type { SessionUser } from "../auth/access";
import { assembleInjuries } from "../injuries/assemble";
import { handleLinkedTool } from "../tools/handleTool";

export function handleInjuries(
  session: SessionUser,
  request: Request,
): Promise<Response> {
  return handleLinkedTool(session, request, assembleInjuries);
}
