import type { PublicApiError } from "../../shared/api/discovery";

const API_RATE_LIMIT_PERIOD_SECONDS = 60;

const HEAVY_PATH =
  /^\/api\/(leagues\/[^/]+\/(overview|h2h|seasons|drafts|managers)(?:\/|$)|users\/[^/]+\/portfolio|tools\/(?:lineup|injuries|waivers|gameday|playoff-machine))/;

export function clientIp(request: Request): string {
  const cf = request.headers.get("CF-Connecting-IP")?.trim();
  if (cf) return cf;
  const forwarded = request.headers.get("X-Forwarded-For")?.split(",")[0]?.trim();
  if (forwarded) return forwarded;
  return "unknown";
}

export function isHeavyApiPath(pathname: string): boolean {
  return HEAVY_PATH.test(pathname);
}

export function heavyScopeKey(pathname: string): string {
  const league = pathname.match(/^\/api\/leagues\/([^/]+)/);
  if (league?.[1]) return `league:${league[1]}`;
  const user = pathname.match(/^\/api\/users\/([^/]+)/);
  if (user?.[1]) return `user:${user[1]}`;
  return "heavy";
}

type RateLimitBinding = {
  limit: (options: { key: string }) => Promise<{ success: boolean }>;
};

export type RateLimitEnv = {
  API_RATE_LIMIT?: RateLimitBinding;
  HEAVY_RATE_LIMIT?: RateLimitBinding;
};

function limiterFromEnv(
  env: RateLimitEnv,
  name: "API_RATE_LIMIT" | "HEAVY_RATE_LIMIT",
): RateLimitBinding | null {
  const binding = env[name];
  if (binding && typeof binding.limit === "function") return binding;
  return null;
}

async function takeToken(limiter: RateLimitBinding, key: string): Promise<boolean> {
  try {
    const { success } = await limiter.limit({ key });
    return success;
  } catch {
    // Binding unavailable or local stub — do not take the app down.
    return true;
  }
}

function rateLimitResponse(): Response {
  const body = {
    error: "rate_limit",
    message: "Too many requests. Wait a minute and try again.",
  } satisfies PublicApiError;

  return Response.json(body, {
    status: 429,
    headers: {
      "Cache-Control": "no-store",
      "Retry-After": String(API_RATE_LIMIT_PERIOD_SECONDS),
    },
  });
}

/**
 * Per-IP cap on all /api/* (except health), plus a tighter per-IP+league cap
 * on expensive assemblies. Missing bindings fail open.
 */
export async function enforceApiRateLimits(
  request: Request,
  env: RateLimitEnv,
  url: URL,
): Promise<Response | null> {
  if (!url.pathname.startsWith("/api/") || url.pathname === "/api/health") {
    return null;
  }

  const ip = clientIp(request);
  const apiLimiter = limiterFromEnv(env, "API_RATE_LIMIT");
  if (apiLimiter && !(await takeToken(apiLimiter, `ip:${ip}`))) {
    return rateLimitResponse();
  }

  if (isHeavyApiPath(url.pathname)) {
    const heavyLimiter = limiterFromEnv(env, "HEAVY_RATE_LIMIT");
    if (
      heavyLimiter &&
      !(await takeToken(heavyLimiter, `ip:${ip}:${heavyScopeKey(url.pathname)}`))
    ) {
      return rateLimitResponse();
    }
  }

  return null;
}
