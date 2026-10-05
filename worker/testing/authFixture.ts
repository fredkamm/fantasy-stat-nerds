import { afterAll, afterEach, beforeAll, beforeEach, vi } from "vitest";
import { handleMagicLink } from "../routes/accountAuth";
import { createAuthDb } from "./d1Harness";

type SentMail = { subject: string; text: string };

export function fetchAllowingTurnstile(
  fallback: (
    input: RequestInfo | URL,
    init?: RequestInit,
  ) => Promise<Response> = async () => new Response("{}", { status: 200 }),
): typeof fetch {
  return (async (input: RequestInfo | URL, init?: RequestInit) => {
    if (String(input).includes("challenges.cloudflare.com/turnstile")) {
      return new Response(JSON.stringify({ success: true }), {
        headers: { "Content-Type": "application/json" },
      });
    }
    return fallback(input, init);
  }) as typeof fetch;
}

export function installAuthFixture() {
  let env!: Env;
  let dispose: (() => Promise<void>) | undefined;
  const sent: SentMail[] = [];
  let sendCount = 0;

  beforeAll(async () => {
    const db = await createAuthDb();
    env = db.env;
    dispose = db.dispose;
  }, 60_000);

  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn(fetchAllowingTurnstile()));
  });

  afterAll(async () => {
    await dispose?.();
  });

  afterEach(() => {
    sent.length = 0;
    sendCount = 0;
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

  function recordingSend(): Env["EMAIL"]["send"] {
    return async (message) => {
      sendCount += 1;
      if ("subject" in message) {
        sent.push({ subject: message.subject, text: message.text ?? "" });
      }
      return { messageId: "test" };
    };
  }

  function withAuth(
    environment: string | undefined,
    options?: { send?: Env["EMAIL"]["send"]; omitEmail?: boolean },
  ): Env {
    const send = options?.send ?? recordingSend();
    return new Proxy(env, {
      get(target, prop, receiver) {
        if (prop === "ENVIRONMENT") return environment;
        if (prop === "TURNSTILE_SECRET_KEY") return "test-turnstile-secret";
        if (prop === "EMAIL") return options?.omitEmail ? undefined : { send };
        return Reflect.get(target, prop, receiver);
      },
    });
  }

  function sendLink(
    email: string,
    now: number,
    ip: string,
    environment: string | undefined = "production",
    options?: { send?: Env["EMAIL"]["send"]; omitEmail?: boolean },
  ) {
    return handleMagicLink(
      post("/api/auth/magic-link", { email, turnstileToken: "test-token" }, ip),
      withAuth(environment, options),
      now,
    );
  }

  async function issuedToken(): Promise<string> {
    const text = sent.at(-1)?.text ?? "";
    const line = text.split("\n").find((row) => row.includes("#token=")) ?? "";
    return line.split("#token=")[1] ?? "";
  }

  return {
    get env() {
      return env;
    },
    post,
    withAuth,
    sendLink,
    issuedToken,
    sentMail: () => sent.slice(),
    sendCount: () => sendCount,
  };
}
