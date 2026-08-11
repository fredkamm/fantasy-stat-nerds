# Current Status

## Phase tracking

| Field | Value |
|---|---|
| Current phase | Phase 13 (complete); Phase 14 scope reduced |
| Last completed phase | Phase 13 — Playoff History and Season Explorer |
| Next phase | Phase 15 — Draft History and Pick Movement |
| Completed phases | Phase 00–13 |

## Repository state

- Full league player directory / ownership pages removed (too heavy)
- Manager profiles show **top 3 most-rostered players** by season roster snapshot count
- No draft/transaction ownership assembly on manager load

## Current working features

- Manager profiles with most-rostered top 3
- Season explorer, H2H/rivalries, overview, portfolio
- Tip roster on manager profile (catalog-cached names)

## Current known limitations

- No per-player ownership / evidence pages
- Draft board / pick lineage not built (Phase 15)
- Finish ranks beyond champion/runner-up are not invented

## Cloudflare infrastructure state

Worker + SPA; Sleeper only from Worker; no app database.

Heavy league GETs (overview, seasons hub, H2H board, manager profile) use the Cache API (`caches.default`) with a **90s** TTL. Bypass with `?fresh=1`.

## Active risks

- Matchup/history walks remain the main cost for multi-season leagues on cold cache
- Aggressive Sleeper concurrency may hit 429 under load (retries with backoff)

## Locked owner rules

- Manager identity = `user_id`; manager ≠ franchise; no app DB

## Unresolved decisions

- None blocking Phase 15

## Exact first task for the next phase

**Phase 15 first task:** Build draft history and reconstruct future draft-pick movement into eventual selected players where source data supports a complete chain.
