# Current Status

## Phase tracking

| Field | Value |
|---|---|
| Current phase | Phase 16 (complete) |
| Last completed phase | Phase 16 — Current-Season Playoff Implications |
| Next phase | Phase 17 — Refresh Logic, Async Work (if needed), Cloudflare Production Prep |
| Completed phases | Phase 00–13, Phase 15–16 (Phase 14 scope reduced earlier) |

## Repository state

- Full league player directory / ownership pages remain stubbed (too heavy)
- Manager profiles show **top 3 most-rostered players** by season roster snapshot count
- Draft history, manager draft aggregates, and pick lineage on Drafts nav
- League settings history phase **removed** (no product surface)
- Current-season playoff race on SeasonPage when format is supported

## Current working features

- Manager profiles with most-rostered top 3
- Season explorer, H2H/rivalries, overview, portfolio
- Manager draft history on Drafts page
- Future / moved pick lineage with unresolved labels
- Playoff implications (clinched / eliminated / own path / requires help) for supported current-season formats

## Current known limitations

- No per-player ownership / evidence pages
- No per-draft boards (intentionally removed)
- Draft assembly not loaded on manager profile (cost)
- Finish ranks beyond champion/runner-up are not invented
- Playoff implications skip divisions, median match, and non-current seasons
- Remaining-game ties and unfinished PF/PA are not projected into clinch math

## Cloudflare infrastructure state

Worker + SPA; Sleeper only from Worker; no app database.

Heavy league GETs (overview, seasons hub, H2H board, manager profile, drafts hub, **playoff implications**) use the Cache API (`caches.default`) with a **90s** TTL. Bypass with `?fresh=1`.

## Active risks

- Matchup/history walks remain the main cost for multi-season leagues on cold cache
- Aggressive Sleeper concurrency may hit 429 under load (retries with backoff)
- Large remaining schedules cap enumeration and fall back to conservative bounds

## Locked owner rules

- Manager identity = `user_id`; manager ≠ franchise; no app DB

## Unresolved decisions

- None blocking Phase 17

## Exact first task for the next phase

**Phase 17 first task:** Finalize refresh logic, introduce Cloudflare-native asynchronous work only if needed, and prepare the application for Cloudflare production deployment.
