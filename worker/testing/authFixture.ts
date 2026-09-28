import { afterAll, afterEach, beforeAll, vi } from "vitest";
import { handleMagicLink } from "../routes/accountAuth";
import { createAuthDb } from "./d1Harness";

export function installAuthFixture() {
  let env!: Env;
  let dispose: (() => Promise<void>) | undefined;

  beforeAll(async () => {
    const db = await createAuthDb();
    env = db.env;
    dispose = db.dispose;
  }, 60_000);

  afterAll(async () => {
    await dispose?.();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  function post(
    pathname: string,
    body: unknown,
    ip: string,
    origin = "https://fsn.test",
  ): Request {
    return new Request(`https://fsn.test${pathname}`, {
      method: "POST",
      headers: {
        Origin: origin,
        "Content-Type": "application/json",
        "CF-Connecting-IP": ip,
      },
      body: JSON.stringify(body),
    });
  }

  function withAuth(environment: string | undefined, resendApiKey = "test-key"): Env {
    return new Proxy(env, {
      get(target, prop, receiver) {
        if (prop === "ENVIRONMENT") return environment;
        if (prop === "RESEND_API_KEY") return resendApiKey;
        return Reflect.get(target, prop, receiver);
      },
    });
  }

  function sendLink(
    email: string,
    now: number,
    ip: string,
    environment: string | undefined = "production",
  ) {
    return handleMagicLink(
      post("/api/auth/magic-link", { email }, ip),
      withAuth(environment),
      now,
    );
  }

  async function issuedToken(): Promise<string> {
    const call = vi.mocked(fetch).mock.calls.at(-1)?.[1] as RequestInit | undefined;
    const payload = JSON.parse(String(call?.body)) as { text: string };
    return (payload.text.split("\n")[1] ?? "").split("#token=")[1] ?? "";
  }

  return {
    get env() {
      return env;
    },
    post,
    withAuth,
    sendLink,
    issuedToken,
  };
}
