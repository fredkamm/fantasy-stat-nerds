# Current Status

## Phase tracking

| Field | Value |
|---|---|
| Current phase | Browser MVP Ready |
| Last completed phase | Phase 18 — Full QA, Performance, Accessibility, and MVP Release Audit |
| Next phase | Optional Phase 19 — Power Rankings and Awards (only if chosen) |
| Completed phases | Phase 00–13, Phase 15–18 (Phase 14 scope reduced earlier) |

## Repository state

Browser MVP on Cloudflare Workers + SPA. League history is still fetched from Sleeper. Accounts on `accounts-pro` use D1. See [KNOWN_LIMITATIONS.md](./KNOWN_LIMITATIONS.md) and [RELEASE_CHECKLIST.md](./RELEASE_CHECKLIST.md).

## Current working features

- Username search → user profile → leagues → league overview and members
- Manager profiles, H2H/rivalries, playoffs, drafts/pick lineage, seasons/matchups
- Cross-league portfolio
- Playoff race when the format is supported
- Production cache, Workers Caching, API rate limits
- Phase D adds Stripe Checkout, the Customer Portal and a verified webhook that sets `users.plan`. Lineup needs Pro (monthly, 6-month or yearly).
- Phase E adds Lineup (Pro): empty slots, byes, injuries, bench upgrades, FLEX timing and close-call ideas across the linked user's leagues, read-only.

## Current known limitations

Summarized in [KNOWN_LIMITATIONS.md](./KNOWN_LIMITATIONS.md). Highlights: no player directory, no invented finish ranks, playoff implications skip divisions/median, cold dynasty walks are heavy.

## Cloudflare infrastructure state

Workers Paid; Sleeper origin cache; Workers Caching; rate limits. Runbook: [OPERATIONS_RUNBOOK.md](./OPERATIONS_RUNBOOK.md).

## Active risks

- Cold multi-season Sleeper walks
- Per-colo rate limits
- Cache staleness (documented TTLs)

## Locked owner rules

- Manager identity = `user_id`; manager ≠ franchise; no Sleeper history database

## Unresolved decisions

- None blocking MVP use

## Exact first task for the next phase

**Phase 19 (optional):** Only if the owner wants transparent power rankings/awards after trusting historical math. Do not start automatically.

## Accounts + Pro (`accounts-pro` branch)

Phase B on `accounts-pro` adds magic-link sign-in, D1 accounts, Sleeper linking, My leagues, and an Account page. It is not merged to `main` and not deployed. Stripe and Lineup come in later phases.

H2H / Rivalries and manager profiles show a public sneak peek. The full series, rivalry board, manager profile, and their APIs need a signed-in account.
