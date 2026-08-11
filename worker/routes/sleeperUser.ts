import { SleeperClient, toPublicSleeperError } from "../sleeper";

/**
 * Optional Worker probe for the Sleeper client.
 * Not used by product UI pages in Phase 03.
 */
export async function handleSleeperUserLookup(username: string): Promise<Response> {
  try {
    const client = new SleeperClient();
    const user = await client.getUser(username);
    return Response.json(
      {
        user_id: user.user_id,
        username: user.username,
        display_name: user.display_name,
        avatar: user.avatar,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    const publicError = toPublicSleeperError(error);
    const status =
      publicError.error === "not_found"
        ? 404
        : publicError.error === "rate_limit"
          ? 429
          : publicError.error === "validation"
            ? 502
            : publicError.error === "unavailable"
              ? 503
              : 502;

    return Response.json(publicError, { status });
  }
}
