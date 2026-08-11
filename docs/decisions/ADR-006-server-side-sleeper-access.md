# ADR-006: Server-Side Sleeper Access Through Worker API

## Status

Accepted

## Context

The browser needs Sleeper data, but production architecture should centralize validation, aggregation, caching policy, and error mapping in one API boundary.

## Decision

The React app calls **Fantasy Stat Nerds Worker `/api/*`**, which calls the **official Sleeper public API** server-side.

## Consequences

- Sleeper client and runtime validation live with/behind the Worker
- Caching policy is enforced in one place
- Browser does not become the long-term home for multi-request orchestration secrets or cache rules (none required for public Sleeper today, but boundary remains)
