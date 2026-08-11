# Sleeper API Plan

## Status

No Sleeper endpoints are called yet (Phase 00 documentation only).

## Principles

- Access Sleeper from the Cloudflare Worker API, not as the long-term browser-direct production pattern
- Validate all responses at runtime
- Fetch only what the current route/calculation needs
- Deduplicate identical in-flight / in-flow requests
- Optional short-lived Cloudflare cache only to reduce duplicate traffic
- Sleeper remains sole source of truth

## Planned endpoint families (to implement in later phases)

Exact paths and payloads will be confirmed against Sleeper’s public API docs during Phase 03+. Expected categories:

| Category | Typical use |
|---|---|
| User by username / user id | Discovery, profile |
| User leagues for a season | League list |
| League | Overview, settings, status |
| League users / rosters | Members, current rosters |
| Matchups by week | H2H, records, playoffs |
| Winners bracket / playoff bracket | Playoff analytics |
| Drafts / draft picks | Draft history, lineage |
| Traded picks | Pick lineage |
| Players | Player catalog / enrichment |
| Transactions (as needed) | Ownership reconstruction where trustworthy |

## Client requirements (Phase 03+)

- Typed request helpers
- Runtime validation (schema library TBD in implementation phase)
- Clear mapping of HTTP/ upstream errors to API error responses
- Separation of Sleeper DTO types vs normalized domain models

## Out of scope

- Mutating Sleeper resources
- Storing Sleeper responses in an application database as authoritative history
- Calling Sleeper before Phase 03 client work is authorized

## Tracking

As endpoints are implemented, update this document and `/docs/CURRENT_STATUS.md` with the concrete list.
