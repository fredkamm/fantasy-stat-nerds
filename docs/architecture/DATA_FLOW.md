# Data Flow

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
Calculate statistics in memory (pure functions)
        |
        v
Return / render results (including unavailable / limited states)
```

## Fetch strategy

- Fetch only the Sleeper data needed for the current route or calculation
- Deduplicate identical requests within the same page / calculation flow
- Do not build a persistence layer for Sleeper league history
- Optional short-lived Cloudflare cache may sit between the Worker and repeated identical Sleeper calls

## Type boundaries

| Layer | Role |
|---|---|
| Sleeper response types | Mirror / describe external JSON (untrusted) |
| Runtime domain models | Normalized, app-owned concepts after validation |
| View models (optional) | UI-shaped projections derived from domain + analytics |

Keep API response types separate from normalized domain models. Parsing and validation stay outside visual components.

## Identity and continuity

- Resolve people by Sleeper `user_id`
- Resolve season team slots via roster IDs and documented franchise continuity rules
- Do not treat usernames, display names, team names, or roster IDs as permanent person keys

## Missing or weak data

When Sleeper data is incomplete:

1. Surface “unavailable” (or equivalent) in the UI
2. Record a data-quality limitation where analytics depend on it
3. Do not coerce missing values to zero
4. Do not invent exact results from weak evidence
5. Do not silently drop incomplete records if that changes interpretation

## Raw payload preservation

Where practical, keep raw Sleeper JSON alongside normalized entities during a calculation/request lifecycle for debugging, schema evolution, reprocessing, and verification. This is in-memory / request-scoped unless a later phase documents otherwise — not a second database.
