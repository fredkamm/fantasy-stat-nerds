# Cloudflare Architecture

## Role

Cloudflare is the production host and API runtime.

## Implemented shape (Phase 01)

```text
Vite + @cloudflare/vite-plugin (local + build)
   |
   +--> Client SPA (React) → static assets
   |
   +--> Worker (worker/index.ts) handles /api/*
           |
           +--> Sleeper public API (origin-cached)
```

- Config: `wrangler.jsonc` (`name`: `fantasy-stat-nerds`)
- `assets.not_found_handling`: `single-page-application` so React Router paths do not collide with the Worker
- Worker returns JSON for `/api/*`; unknown API routes → 404 JSON; non-API misses fall through to SPA assets
- Local/dev: `npm run dev` (Vite + Workers runtime via plugin)
- Production build: `npm run build` → `dist/client` + Worker bundle
- Deploy scripts: `npm run deploy`, `npm run deploy:preview` (`wrangler versions upload`)

## Worker API responsibilities

- Accept browser requests under `/api/*`
- Call Sleeper on the server side (later phases)
- Validate Sleeper responses
- Optionally normalize or aggregate before returning
- Apply short-lived caching only where it materially reduces duplicate Sleeper calls
- Return clear error payloads for not found, rate limits, and upstream failures

## Current endpoints

Product routes under `/api/` (all GET): health, discovery, league summary/overview, members-related manager profiles, H2H, seasons/matchups, playoff implications, drafts, user portfolio. Unused Phase 03 probe (`/api/sleeper/user/...`) and raw `/history` dump routes were removed.

## Environment

| Kind | Mechanism |
|---|---|
| Public (browser) | `VITE_*` via `.env` / `.env.example` |
| Worker vars | `wrangler.jsonc` `vars` (e.g. `APP_NAME`) |
| Worker secrets | `.dev.vars` locally; `wrangler secret` in production — never `VITE_` |

## Caching policy

- Cache expires and is never an authoritative historical store
- In-request memoization still dedupes identical Sleeper paths inside one Worker invocation
- **Sleeper origin cache** (Cache API `caches.default`, plus `cf.cacheTtl` on subrequests):
  - current / live season payloads: 60s
  - completed historical season payloads: 24h
  - user discovery: 120s
  - NFL state: 60s
  - NFL player catalog: 7d
  - completed `GET /league/{id}` bodies (`status: complete`) use the historical TTL
  - errors are never stored; `?fresh=1` still bypasses assembled-page cache
- **Assembled page cache** (`withJsonCache`): 90s on overview, H2H, seasons, manager, drafts, portfolio, playoff implications
- KV is **not** used; add only if Cache API cannot share bodies across regions
- **Workers Caching** (`cache.enabled`) so repeat cacheable GETs can skip the Worker
- **Rate limits:** 60 API requests / minute / IP; 20 heavy league assemblies / minute / IP+league

## Background work

- Not required for core MVP request flows
- Architecture should allow Cloudflare Queues later for long multi-season imports, refresh jobs, player catalog updates, or analytics regeneration **if** Worker request limits force it
- Do not introduce Redis or BullMQ

## Explicit exclusions

- Traditional long-running Node servers
- D1 / application database as source of truth
- Persistent queue infrastructure until proven necessary
