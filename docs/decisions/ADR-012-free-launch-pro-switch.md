# ADR-012: Free launch, Pro behind a switch

## Status

Accepted

## Context

The five tools (Lineup, Injuries, Waivers, Gameday, Playoff Machine) are ready, and Stripe Checkout, the Customer Portal, and the webhook are already built. Sleeper has not given written approval for commercial API use, so the site cannot launch as a paid product yet.

## Decision

Tools launch free behind a magic-link session and a linked Sleeper account. Pro billing stays in the code behind the Worker var `PRO_BILLING_ENABLED`.

- The only reader is `isProBillingEnabled`. It is on only when the value is exactly `"true"`.
- When the flag is off, tool routes require a session (the Sleeper link check is unchanged) and billing routes return 404.
- `/api/me` exposes `proBillingEnabled`. The client hides prices, PRO badges, and billing only when that field is false.
- Stripe code is kept. Turning the flag on restores today's paid behavior.

## Consequences

- Signed-out visitors never see Pro labels, because they have no `/api/me` payload.
- Turning Pro back on is a config change and a deploy, after Sleeper's written approval. Existing `plan` and `billing` rows are kept either way.
