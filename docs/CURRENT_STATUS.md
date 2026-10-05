# Current Status

## Phase tracking

| Field | Value |
|---|---|
| Current phase | Phase F — free launch + deploy |
| Last completed phase | Phase E — Lineup tool |
| Next phase | Parked until Sleeper approval ([plans/phases/PHASE_F_FREE_LAUNCH_DEPLOY.md](./plans/phases/PHASE_F_FREE_LAUNCH_DEPLOY.md)) |
| Completed phases | Browser MVP (Phase 00–13, 15–18); accounts Phases A–E |

## Repository state

Browser MVP on Cloudflare Workers + SPA. League history is still fetched from Sleeper. Accounts on `accounts-pro` use D1. See [KNOWN_LIMITATIONS.md](./KNOWN_LIMITATIONS.md) and [RELEASE_CHECKLIST.md](./RELEASE_CHECKLIST.md).

## Current working features

- Username search → user profile → leagues → league overview and members
- Manager profiles, H2H/rivalries, playoffs, drafts/pick lineage, seasons/matchups
- Cross-league portfolio
- Playoff race when the format is supported
- Production cache, Workers Caching, API rate limits
- Accounts: magic-link sign-in, D1 sessions, Sleeper linking, My leagues, and an Account page
- Tools (Lineup, Injuries, Waivers, Gameday, Playoff Machine): free behind sign-in and a linked Sleeper account
- Pro billing: Stripe Checkout, Customer Portal, and webhook are built but **off** behind `PRO_BILLING_ENABLED`
- Terms and Privacy pages
- Lineup: empty slots, byes, injuries, bench upgrades, FLEX timing, and close-call ideas across the linked user's leagues, read-only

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

- Parked until Sleeper approval: flip `PRO_BILLING_ENABLED` and turn on live Stripe. See [plans/phases/PHASE_F_FREE_LAUNCH_DEPLOY.md](./plans/phases/PHASE_F_FREE_LAUNCH_DEPLOY.md).

## Exact first task for the next phase

**Phase F — free launch + deploy.** Follow [plans/phases/PHASE_F_FREE_LAUNCH_DEPLOY.md](./plans/phases/PHASE_F_FREE_LAUNCH_DEPLOY.md). Accounts, the three Pro plans, and all five tools are already built on `accounts-pro`. Pro stays off until Sleeper approves commercial use. The branch is not merged to `main` until the smoke checklist passes.

H2H / Rivalries and manager profiles show a public sneak peek. The full series, rivalry board, manager profile, and their APIs need a signed-in account.
