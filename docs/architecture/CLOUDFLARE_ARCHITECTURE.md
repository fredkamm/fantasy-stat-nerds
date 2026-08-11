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
           +--> (future) Sleeper public API
           +--> (future) optional short-lived cache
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

| Method | Path | Notes |
|---|---|---|
| GET | `/api/health` | Typed JSON health check |

## Environment

| Kind | Mechanism |
|---|---|
| Public (browser) | `VITE_*` via `.env` / `.env.example` |
| Worker vars | `wrangler.jsonc` `vars` (e.g. `APP_NAME`) |
| Worker secrets | `.dev.vars` locally; `wrangler secret` in production — never `VITE_` |

## Caching policy

- Cache is optional and short-lived
- Cached data expires
- Cache is never an authoritative historical store
- Prefer in-request deduplication before introducing distributed cache complexity
- Cloudflare KV is **not** default; add only if Cache API primitives cannot solve a concrete problem

## Background work

- Not required for core MVP request flows
- Architecture should allow Cloudflare Queues later for long multi-season imports, refresh jobs, player catalog updates, or analytics regeneration **if** Worker request limits force it
- Do not introduce Redis or BullMQ

## Explicit exclusions

- Traditional long-running Node servers
- D1 / application database as source of truth
- Persistent queue infrastructure until proven necessary
