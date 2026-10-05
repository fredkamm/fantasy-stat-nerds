const SITEVERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

export async function verifyTurnstile(input: {
  secret: string;
  token: string;
  remoteIp: string;
  fetchImpl?: typeof fetch;
}): Promise<boolean> {
  const send = input.fetchImpl ?? fetch;
  try {
    const response = await send(SITEVERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        secret: input.secret,
        response: input.token,
        remoteip: input.remoteIp,
      }),
    });
    if (!response.ok) return false;
    const payload = (await response.json()) as { success?: boolean };
    return payload.success === true;
  } catch {
    return false;
  }
}
