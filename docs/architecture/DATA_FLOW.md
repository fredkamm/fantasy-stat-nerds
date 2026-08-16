# Data Flow

Fantasy Stat Nerds has no application database. Sleeper is the source of truth. Internal models exist only at runtime to transform and calculate Sleeper data.

## Canonical flow

```text
User selects / requests data
        |
        v
Fantasy Stat Nerds Worker API (/api/*)
        |
        v
Sleeper public API
        |
        v
Runtime validation of external payloads
        |
        v
Normalize into TypeScript runtime domain models
        |
        v
Assemble league history / calculate statistics in memory
        |
        v
Return / render results (including unavailable / limited / partial states)
```

## League history assembly

History is assembled inside product routes (overview, H2H, seasons, drafts, manager). There is no separate public dump endpoint.

```text
GET /api/leagues/:leagueId/overview (and other league routes)
        |
        v
Walk previous_league_id (visited set, cycle + max-length guards)
        |
        v
Normalize each season identity
        |
        v
Load only requested endpoint groups (members, matchups, playoffs, drafts, transactions)
        |
        v
Return AssembledLeagueHistory (chronological seasons + warnings + requestSummary)
```

Nothing from this pipeline is written to D1, KV, Queues, or any other store.

## Fetch strategy

- Fetch only the Sleeper data needed for the current route or calculation
- Deduplicate identical requests within the same page / calculation flow (`RequestMemo`)
- Use bounded concurrency for season assembly and week/round fan-out
- Overlap independent season groups (matchups + playoff brackets) within a season
- Tip league, chain walk, and NFL state start in parallel (tip `getLeague` deduped)
- SPA prefetches league overview with the shell summary so Overview / Members / H2H share one assembly
- Heavy Worker GETs (overview, seasons hub, H2H board, manager profile) use `caches.default` for **90s** (`?fresh=1` bypasses)
- Endpoint-group helpers select payloads without calling unused Sleeper paths
- Do not build a persistence layer for Sleeper league history
- Optional short-lived Cloudflare cache may sit between the Worker and repeated identical Sleeper calls (not required for Phase 06)

## Type boundaries

| Layer | Role |
|---|---|
| Sleeper response types | Mirror / describe external JSON (untrusted) |
| Runtime domain models | Normalized, app-owned concepts after validation |
| Assembled history DTO | Request-scoped Worker → SPA contract for season chains |
| View models (optional) | UI-shaped projections derived from domain + analytics |

Keep API response types separate from normalized domain models. Parsing and validation stay outside visual components.

## Identity and continuity

- Resolve people by Sleeper `user_id`
- Resolve season team slots via roster IDs and documented franchise continuity rules
- Do not treat usernames, display names, team names, or roster IDs as permanent person keys
- Historical continuity uses `previous_league_id` only as a runtime link

## Missing or weak data

When Sleeper data is incomplete:

1. Surface “unavailable” / “partial” in the UI
2. Record warnings on the assembled history
3. Do not coerce missing values to zero
4. Do not invent exact results from weak evidence
5. A failure in one older season must not erase newer seasons already retrieved

## Raw payload preservation

Where practical, keep raw Sleeper JSON alongside normalized entities during a calculation/request lifecycle for debugging, schema evolution, reprocessing, and verification. This is in-memory / request-scoped — not a second database.

## Request inspectability

`requestSummary` on assembled history reports total calls, unique keys, and dedupe hits for the current Worker request (development / debugging aid).
