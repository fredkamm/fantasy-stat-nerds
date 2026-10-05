const TOKEN_BYTES = 32;

export function createToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(TOKEN_BYTES));
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

export function isTokenShape(token: string): boolean {
  return /^[A-Za-z0-9_-]{43}$/.test(token);
}

/** Six digits, including leading zeros. Rejection sampling keeps the value uniform. */
export function createSignInCode(): string {
  const span = 1_000_000;
  const limit = Math.floor(0x1_0000_0000 / span) * span;
  const sample = new Uint32Array(1);
  let value = limit;
  while (value >= limit) {
    crypto.getRandomValues(sample);
    value = sample[0] ?? limit;
  }
  return String(value % span).padStart(6, "0");
}

export async function hashToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}
