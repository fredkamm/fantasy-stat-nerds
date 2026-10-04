import type { SessionUser } from "../auth/access";
import { assemblePlayoffMachine } from "../playoffMachine/assemble";
import { handleLinkedTool } from "../tools/handleTool";

export function handlePlayoffMachine(
  session: SessionUser,
  request: Request,
): Promise<Response> {
  return handleLinkedTool(session, request, assemblePlayoffMachine);
}
