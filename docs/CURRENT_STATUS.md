# Current Status

## Phase tracking

| Field | Value |
|---|---|
| Current phase | Phase 15 (complete) |
| Last completed phase | Phase 15 — Draft History and Pick Lineage |
| Next phase | Phase 16 — Current-Season Playoff Implications |
| Completed phases | Phase 00–13, Phase 15 (Phase 14 scope reduced earlier) |

## Repository state

- Full league player directory / ownership pages remain stubbed (too heavy)
- Manager profiles show **top 3 most-rostered players** by season roster snapshot count
- Draft history, manager draft aggregates, and pick lineage on Drafts nav
- League settings history phase **removed** (no product surface; nav/route stub deleted)
- Former phases 17–20 renumbered to 16–19 in `docs/phases/PHASES.md`

## Current working features

- Manager profiles with most-rostered top 3
- Season explorer, H2H/rivalries, overview, portfolio
- Manager draft history on Drafts page
- Future / moved pick lineage with unresolved labels

## Current known limitations

- No per-player ownership / evidence pages
- No per-draft boards (intentionally removed)
- Draft assembly not loaded on manager profile (cost)
- Finish ranks beyond champion/runner-up are not invented
- Playoff implications not built (Phase 16)

## Cloudflare infrastructure state

Worker + SPA; Sleeper only from Worker; no app database.

Heavy league GETs (overview, seasons hub, H2H board, manager profile, **drafts hub**) use the Cache API (`caches.default`) with a **90s** TTL. Bypass with `?fresh=1`.

## Active risks

- Matchup/history walks remain the main cost for multi-season leagues on cold cache
- Aggressive Sleeper concurrency may hit 429 under load (retries with backoff)

## Locked owner rules

- Manager identity = `user_id`; manager ≠ franchise; no app DB

## Unresolved decisions

- None blocking Phase 16

## Exact first task for the next phase

**Phase 16 first task:** Build playoff implications only for league formats where standings, remaining schedule, tiebreak inputs, and playoff structure are reliable enough to produce defensible outputs.
