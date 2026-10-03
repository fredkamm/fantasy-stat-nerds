import {
  isLeagueIdentityPath,
  sleeperTtlForLeagueBody,
  sleeperTtlFromPath,
  type SleeperFetchOptions,
} from "./cachePolicy";
import {
  DEFAULT_MAX_RETRIES,
  DEFAULT_RETRY_BASE_MS,
  DEFAULT_TIMEOUT_MS,
  SLEEPER_API_BASE,
} from "./constants";
import {
  SleeperNotFoundError,
  SleeperRateLimitError,
  SleeperRequestError,
  SleeperUnavailableError,
  SleeperValidationError,
} from "./errors";
import {
  readOriginCache,
  resolveProductionCache,
  writeOriginCache,
  type SleeperOriginCache,
} from "./originCache";

export type SleeperHttpOptions = {
  fetchImpl?: typeof fetch;
  baseUrl?: string;
  timeoutMs?: number;
  maxRetries?: number;
  retryBaseMs?: number;
  logger?: (message: string, meta?: Record<string, unknown>) => void;
  /** Injected in tests. Production uses caches.default when fetchImpl is omitted. */
  originCache?: SleeperOriginCache | null;
};

export type { SleeperFetchOptions };

export type SleeperRequestResult<T> = {
  data: T;
  status: number;
  durationMs: number;
  endpoint: string;
  raw: unknown;
};

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryableStatus(status: number): boolean {
  return status === 408 || status === 425 || status === 429 || status >= 500;
}

export class SleeperHttpClient {
  private readonly fetchImpl: typeof fetch;
  private readonly baseUrl: string;
  private readonly timeoutMs: number;
  private readonly maxRetries: number;
  private readonly retryBaseMs: number;
  private readonly logger: (message: string, meta?: Record<string, unknown>) => void;
  private readonly originCache: SleeperOriginCache | null;

  constructor(options: SleeperHttpOptions = {}) {
    this.fetchImpl =
      options.fetchImpl ?? ((input, init) => globalThis.fetch(input, init));
    this.baseUrl = options.baseUrl ?? SLEEPER_API_BASE;
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.maxRetries = options.maxRetries ?? DEFAULT_MAX_RETRIES;
    this.retryBaseMs = options.retryBaseMs ?? DEFAULT_RETRY_BASE_MS;
    this.logger =
      options.logger ??
      ((message, meta) => {
        console.info(`[sleeper] ${message}`, meta ?? {});
      });
    this.originCache =
      options.originCache !== undefined
        ? options.originCache
        : resolveProductionCache(options.fetchImpl != null);
  }

  async getJson<T>(
    path: string,
    endpoint: string,
    parse: (raw: unknown) => T,
    init?: RequestInit & SleeperFetchOptions,
  ): Promise<SleeperRequestResult<T>> {
    const url = path.startsWith("https://")
      ? path
      : `${this.baseUrl}${path.startsWith("/") ? path : `/${path}`}`;
    const skipCache = Boolean(init?.skipCache);
    const cacheTtlSeconds = init?.cacheTtlSeconds ?? sleeperTtlFromPath(path);

    if (this.originCache && !skipCache) {
      const cachedText = await readOriginCache(this.originCache, url, cacheTtlSeconds);
      if (cachedText != null && cachedText.length > 0) {
        try {
          const raw = JSON.parse(cachedText) as unknown;
          const data = parse(raw);
          return { data, status: 200, durationMs: 0, endpoint, raw };
        } catch {
          // Invalid cache entry — fetch from Sleeper.
        }
      }
    }
    let attempt = 0;
    let lastError: unknown;

    while (attempt <= this.maxRetries) {
      const started = Date.now();
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), this.timeoutMs);

      try {
        const {
          cacheTtlSeconds: _ignoredTtl,
          skipCache: _ignoredSkip,
          ...fetchInit
        } = init ?? {};
        const cfInit =
          this.originCache != null && !skipCache
            ? {
                cf: {
                  cacheTtl: cacheTtlSeconds,
                  cacheEverything: true as const,
                },
              }
            : {};
        const response = await this.fetchImpl(url, {
          ...fetchInit,
          ...cfInit,
          method: "GET",
          signal: init?.signal ?? controller.signal,
          headers: {
            Accept: "application/json",
            ...(init?.headers ?? {}),
          },
        } as RequestInit);

        const durationMs = Date.now() - started;
        const text = await response.text();
        let raw: unknown = null;

        if (text.length > 0) {
          try {
            raw = JSON.parse(text) as unknown;
          } catch {
            throw new SleeperValidationError({
              endpoint,
              status: response.status,
              durationMs,
              causeMessage: "Response was not valid JSON",
            });
          }
        }

        if (attempt > 0 || durationMs >= 2_000) {
          this.logger("request complete", {
            endpoint,
            status: response.status,
            durationMs,
            attempt,
          });
        }

        if (response.status === 404 || raw === null) {
          throw new SleeperNotFoundError({
            endpoint,
            status: response.status,
            durationMs,
          });
        }

        if (response.status === 429) {
          if (attempt < this.maxRetries) {
            attempt += 1;
            await sleep(this.retryBaseMs * 2 ** (attempt - 1));
            continue;
          }
          throw new SleeperRateLimitError({ endpoint, status: 429, durationMs });
        }

        if (response.status >= 500) {
          if (attempt < this.maxRetries && isRetryableStatus(response.status)) {
            attempt += 1;
            await sleep(this.retryBaseMs * 2 ** (attempt - 1));
            continue;
          }
          throw new SleeperUnavailableError({
            endpoint,
            status: response.status,
            durationMs,
          });
        }

        if (!response.ok) {
          throw new SleeperRequestError({
            endpoint,
            status: response.status,
            durationMs,
            causeMessage: `Unexpected status ${response.status}`,
          });
        }

        try {
          const data = parse(raw);
          if (this.originCache && !skipCache && text.length > 0) {
            const putTtl = isLeagueIdentityPath(path)
              ? sleeperTtlForLeagueBody(raw, cacheTtlSeconds)
              : cacheTtlSeconds;
            await writeOriginCache(this.originCache, url, text, putTtl);
          }
          return { data, status: response.status, durationMs, endpoint, raw };
        } catch (error) {
          throw new SleeperValidationError({
            endpoint,
            status: response.status,
            durationMs,
            causeMessage: error instanceof Error ? error.message : "Validation failed",
          });
        }
      } catch (error) {
        lastError = error;
        const durationMs = Date.now() - started;

        if (error instanceof SleeperNotFoundError) {
          throw error;
        }

        if (
          error instanceof SleeperRateLimitError ||
          error instanceof SleeperUnavailableError ||
          error instanceof SleeperValidationError ||
          error instanceof SleeperRequestError
        ) {
          throw error;
        }

        const aborted =
          (error instanceof DOMException && error.name === "AbortError") ||
          (error instanceof Error && error.name === "AbortError");

        if (aborted || attempt < this.maxRetries) {
          if (attempt < this.maxRetries) {
            attempt += 1;
            this.logger("retrying request", {
              endpoint,
              attempt,
              reason: aborted ? "timeout_or_abort" : "transient",
              durationMs,
              causeMessage: error instanceof Error ? error.message : String(error),
            });
            await sleep(this.retryBaseMs * 2 ** (attempt - 1));
            continue;
          }
        }

        this.logger("request failed", {
          endpoint,
          durationMs,
          causeMessage: error instanceof Error ? error.message : String(error),
        });

        throw new SleeperRequestError({
          endpoint,
          durationMs,
          causeMessage:
            error instanceof Error ? error.message : "Unknown request failure",
        });
      } finally {
        clearTimeout(timeout);
      }
    }

    throw new SleeperRequestError({
      endpoint,
      causeMessage:
        lastError instanceof Error
          ? lastError.message
          : "Exhausted retries without result",
    });
  }
}
