# Cloudflare Deployment Plan

## Status

Production Worker + SPA is deployed. Workers Paid, origin cache, Workers Caching, and API rate limits are in place. Operational runbooks live beside this file.

## Implementation choices

| Item | Choice |
|---|---|
| Integration | `@cloudflare/vite-plugin` + Wrangler 4 |
| Config | `wrangler.jsonc` |
| Worker name | `fantasy-stat-nerds` |
| SPA routing | `assets.not_found_handling: single-page-application` |
| Compatibility date | `2026-08-11` + `nodejs_compat` |

## Commands

| Script | Purpose |
|---|---|
| `npm run dev` | Local Vite + Workers runtime |
| `npm run build` | Production build |
| `npm run preview` | Build + Vite preview in Workers runtime |
| `npm run deploy` | Build + `wrangler deploy` |
| `npm run deploy:preview` | Build + `wrangler versions upload` |
| `npm run cf-typegen` | Regenerate `worker-configuration.d.ts` |

## Workers plan

League pages assemble multi-season Sleeper history in one request (chain walk + weekly matchups). That exceeds **Workers Free** (50 subrequests / 10ms CPU). **Workers Paid** is required.

Sleeper origin caching (Cache API) cuts repeat Sleeper traffic. It does **not** by itself skip Worker invocations.

**Workers Caching** (`cache.enabled` in `wrangler.jsonc`, the Runtime → Cache toggle in the dashboard) is what saves the 10M included requests: Cloudflare serves a cached GET **without running the Worker**. Heavy `/api/*` routes already send `Cache-Control` / `s-maxage`. Health and discovery stay `no-store` so they are not cached.

Zone **Cache Rules** do not apply to this Worker cache. Flip the dashboard to Enabled if you want it immediately; `npm run deploy` after this config change keeps it on.

Bypass remains `?fresh=1` or `Cache-Control: no-cache` from the client.

## Environment handling

- `.env.example` — public `VITE_*` only
- `.dev.vars.example` — Worker-only local secrets template
- Never put secrets in `VITE_*` or commit `.env` / `.dev.vars`

## Principles

- Secrets via Cloudflare secrets in production
- Short-lived caching remains non-authoritative when added later

## Planned phases touching deployment

| Phase | Expectation |
|---|---|
| 01 | Local Cloudflare/Vite setup and quality gates (done) |
| 18 | Request efficiency, optional caching, production deployment hardening |
