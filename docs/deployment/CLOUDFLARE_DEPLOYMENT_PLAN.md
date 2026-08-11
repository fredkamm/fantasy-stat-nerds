# Cloudflare Deployment Plan

## Status

Local Cloudflare Vite + Worker foundation is in place (Phase 01). Production deploy has not been executed from this repo yet; scripts are ready.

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
