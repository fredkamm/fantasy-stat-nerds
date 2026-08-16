# Cache and Runtime Notes

Sleeper remains the source of truth. Caches expire and may be discarded. The app must work with an empty cache.

## Refresh

- Assembled heavy routes (`/overview`, H2H, seasons, drafts, manager, portfolio, playoff implications): **90s** Cache API + `Cache-Control` / `s-maxage`.
- Bypass assembled cache only with `?fresh=1` or request `Cache-Control: no-cache`.
- There is **no** public “refresh every Sleeper endpoint” control. Do not add one.

## Sleeper origin cache

| Kind | TTL |
|---|---|
| Current / live season payloads | 60s |
| Completed historical seasons | 24h |
| User discovery | 120s |
| NFL state | 60s |
| Player catalog | 7d |

Completed `GET /league/{id}` bodies (`status: complete`) use the historical TTL. Errors are never stored. Tests that inject `fetchImpl` skip origin cache.

## Workers Caching

`cache.enabled: true` lets Cloudflare serve cacheable Worker GET responses **without running the Worker**. That is what stretches the included request quota. Zone Cache Rules do not apply to this cache.

## Rate limits

Per Cloudflare location; fail open if the binding errors.

- 60 / 60s per IP on `/api/*` except health
- 20 / 60s per IP+league on heavy assemblies

## Queues / KV / D1

**Not used.** Direct request + Cache API is sufficient. Do not add Cloudflare Queues, KV, or D1 unless a concrete request can no longer finish after cache is warm.
