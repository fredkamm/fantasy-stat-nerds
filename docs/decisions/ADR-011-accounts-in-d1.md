# ADR-011: Accounts live in D1

## Status

Accepted

## Context

Public league history stays a live read of Sleeper. Accounts still need a place to store a magic-link session, the linked Sleeper user, and later a plan. [ADR-004](./ADR-004-no-user-authentication.md) ruled out accounts. [ADR-007](./ADR-007-no-database-persistence.md) ruled out an application database. Both were about not warehousing Sleeper history.

## Decision

D1 (`fsn-accounts`, binding `DB`) stores accounts only: users, sessions, magic-link token hashes, Sleeper links, and send-link rate limits.

- Magic links are single-use, last 15 minutes, and only their SHA-256 hash is stored.
- The session cookie is `fsn_session`: HttpOnly, Secure, SameSite=Lax, Path=/, 30 days, no Domain.
- League history is still fetched from Sleeper per request. D1 is not a Sleeper warehouse.
- History routes stay public. Sign-in does not gate them.

## Consequences

- ADR-004 is superseded for accounts. Public history still works without login.
- ADR-007 is narrowed: no Sleeper history database. D1 is allowed for accounts, sessions, and later entitlements.
- Apply `worker/db/migrations` locally for development. Do not apply the remote migration until the release that ships accounts.
- `RESEND_API_KEY` is a Worker secret. Development prints the sign-in link instead of sending mail.

See [Phase B](../plans/phases/PHASE_B_AUTH_D1_SLEEPER_LINK.md).
