# Current Status

## Phase tracking

| Field | Value |
|---|---|
| Current phase | Browser MVP Ready |
| Last completed phase | Phase 18 — Full QA, Performance, Accessibility, and MVP Release Audit |
| Next phase | Optional Phase 19 — Power Rankings and Awards (only if chosen) |
| Completed phases | Phase 00–13, Phase 15–18 (Phase 14 scope reduced earlier) |

## Repository state

Browser MVP on Cloudflare Workers + SPA. No application database. See [KNOWN_LIMITATIONS.md](./KNOWN_LIMITATIONS.md) and [RELEASE_CHECKLIST.md](./RELEASE_CHECKLIST.md).

## Current working features

- Username search → user profile → leagues → league overview and members
- Manager profiles, H2H/rivalries, playoffs, drafts/pick lineage, seasons/matchups
- Cross-league portfolio
- Playoff race when the format is supported
- Production cache, Workers Caching, API rate limits

## Current known limitations

Summarized in [KNOWN_LIMITATIONS.md](./KNOWN_LIMITATIONS.md). Highlights: no player directory, no invented finish ranks, playoff implications skip divisions/median, cold dynasty walks are heavy.

## Cloudflare infrastructure state

Workers Paid; Sleeper origin cache; Workers Caching; rate limits. Runbook: [OPERATIONS_RUNBOOK.md](./OPERATIONS_RUNBOOK.md).

## Active risks

- Cold multi-season Sleeper walks
- Per-colo rate limits
- Cache staleness (documented TTLs)

## Locked owner rules

- Manager identity = `user_id`; manager ≠ franchise; no app DB

## Unresolved decisions

- None blocking MVP use

## Exact first task for the next phase

**Phase 19 (optional):** Only if the owner wants transparent power rankings/awards after trusting historical math. Do not start automatically.

## Accounts + Pro (`accounts-pro` branch)

Phase A sidebar shell is on `accounts-pro` only. It is not merged to `main` and not deployed. Sign-in, My leagues, and Lineup are visual placeholders until later phases.
