import { methodNotAllowed } from "./jsonResponse";
import {
  handleLogout,
  handleMagicLink,
  handleVerify,
  handleVerifyCode,
} from "./accountAuth";
import { handleMe, handleMyLeagues, handleSleeperLink } from "./accountMe";

export async function routeAccountApi(
  request: Request,
  env: Env,
  url: URL,
): Promise<Response | null> {
  if (url.pathname === "/api/auth/magic-link") {
    return methodNotAllowed(request, "POST") ?? handleMagicLink(request, env);
  }
  if (url.pathname === "/api/auth/verify") {
    return methodNotAllowed(request, "POST") ?? handleVerify(request, env);
  }
  if (url.pathname === "/api/auth/verify-code") {
    return methodNotAllowed(request, "POST") ?? handleVerifyCode(request, env);
  }
  if (url.pathname === "/api/auth/logout") {
    return methodNotAllowed(request, "POST") ?? handleLogout(request, env);
  }
  if (url.pathname === "/api/me") {
    return methodNotAllowed(request, "GET") ?? handleMe(request, env);
  }
  if (url.pathname === "/api/me/sleeper-link") {
    return methodNotAllowed(request, "PUT") ?? handleSleeperLink(request, env);
  }
  if (url.pathname === "/api/me/leagues") {
    return methodNotAllowed(request, "GET") ?? handleMyLeagues(request, env);
  }
  return null;
}
