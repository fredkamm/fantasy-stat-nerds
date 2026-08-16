const WORKER_LIMIT_MESSAGE =
  "Cloudflare Worker exceeded resource limits while assembling this league. Workers Free allows 50 subrequests and 10ms CPU per request; multi-season Sleeper history needs the Workers Paid plan. Enable Paid in the Cloudflare dashboard, then redeploy.";

export async function readResponseJson(response: Response): Promise<unknown> {
  const contentType = response.headers?.get("content-type") ?? "";
  if (typeof response.text !== "function") {
    return response.json() as Promise<unknown>;
  }
  const text = await response.text();

  if (contentType.includes("application/json")) {
    try {
      return JSON.parse(text) as unknown;
    } catch {
      throw new Error("API returned invalid JSON.");
    }
  }

  const looksLikeCfLimit =
    response.status === 1101 ||
    response.status === 1102 ||
    /worker exceeded resource limits|error 1102|error 1101|too many subrequests/i.test(
      text,
    );

  if (looksLikeCfLimit) {
    throw new Error(WORKER_LIMIT_MESSAGE);
  }

  throw new Error(
    text.trim()
      ? `Request failed (${response.status}).`
      : `Request failed (${response.status}) with an empty response.`,
  );
}
