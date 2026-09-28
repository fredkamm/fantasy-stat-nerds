import { validateSleeperUsername } from "../../shared/validation/username";
import { discoverByUserId } from "../discovery/service";
import { SleeperClient } from "../sleeper/client";
import { clearingCookieIfPresent, resolveSession, toMeResponse } from "../auth/sessions";
import { readLimitedJson } from "../http/readLimitedJson";
import { rejectCrossOrigin } from "../http/sameOrigin";
import { json, sleeperErrorResponse, withSetCookie } from "./jsonResponse";

function authRequired(request: Request): Response {
  return withSetCookie(
    json({ error: "auth_required", message: "Sign in to continue." }, 401),
    clearingCookieIfPresent(request),
  );
}

export async function handleSleeperLink(
  request: Request,
  env: Env,
  now = Date.now(),
): Promise<Response> {
  const blocked = rejectCrossOrigin(request);
  if (blocked) return blocked;

  const session = await resolveSession(env.DB, request, now);
  if (!session) return authRequired(request);

  const body = await readLimitedJson(request);
  if (!body.ok) return body.response;
  const usernameRaw =
    typeof body.value === "object" && body.value && "username" in body.value
      ? String((body.value as { username: unknown }).username ?? "")
      : "";
  const username = validateSleeperUsername(usernameRaw);
  if (!username.ok)
    return json({ error: "invalid_input", message: username.message }, 400);

  try {
    const sleeper = await new SleeperClient().getUser(username.username);
    const canonical = sleeper.username?.trim() || username.username;
    await env.DB.prepare(
      `INSERT INTO sleeper_links (
           user_id, sleeper_user_id, sleeper_username, sleeper_avatar, linked_at, updated_at
         ) VALUES (?1, ?2, ?3, ?4, ?5, ?5)
         ON CONFLICT(user_id) DO UPDATE SET
           sleeper_user_id = excluded.sleeper_user_id,
           sleeper_username = excluded.sleeper_username,
           sleeper_avatar = excluded.sleeper_avatar,
           updated_at = excluded.updated_at`,
    )
      .bind(session.user.id, sleeper.user_id, canonical, sleeper.avatar, now)
      .run();
  } catch (error) {
    return sleeperErrorResponse(error);
  }

  const next = await resolveSession(env.DB, request, now);
  if (!next) return authRequired(request);
  return withSetCookie(json(toMeResponse(next)), next.setCookie ?? session.setCookie);
}

export async function handleMyLeagues(
  request: Request,
  env: Env,
  now = Date.now(),
): Promise<Response> {
  const session = await resolveSession(env.DB, request, now);
  if (!session) return authRequired(request);
  if (!session.sleeper) {
    return withSetCookie(
      json(
        {
          error: "sleeper_link_required",
          message: "Link a Sleeper account to see your leagues.",
        },
        403,
      ),
      session.setCookie,
    );
  }

  try {
    const result = await discoverByUserId(new SleeperClient(), session.sleeper.userId);
    return withSetCookie(json(result), session.setCookie);
  } catch (error) {
    return withSetCookie(sleeperErrorResponse(error), session.setCookie);
  }
}
