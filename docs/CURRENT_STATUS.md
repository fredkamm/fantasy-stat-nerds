# Current Status

## Phase tracking

| Field | Value |
|---|---|
| Current phase | Phase 04 (complete) |
| Last completed phase | Phase 04 — Runtime Data Models, Normalization, and Calculation Foundation |
| Next phase | Phase 05 — Username-First League Discovery |
| Completed phases | Phase 00–04 |

## Repository state

- Design system + mock product UI (fixture-backed)
- Worker Sleeper client with Zod validation
- Runtime domain models (`shared/domain`) + normalization (`worker/normalize`)
- Optional `/api/sleeper/user/:username` probe
- Product pages still do not call Sleeper / discovery still mock

## Current working features

- Mock username → profile → league UI flows
- `GET /api/health`
- Worker Sleeper client wrappers
- In-memory normalize + franchise inference helpers
- `GET /api/sleeper/user/:username` (dev/probe)

## Current known limitations

- UI not connected to live Sleeper data
- Discovery flow not yet using client + normalize (Phase 05)
- Full analytics calculators not built

## Cloudflare infrastructure state

Local Worker + SPA; Sleeper called only from Worker code. No application database / D1.

## Sleeper endpoints implemented

See `docs/api/SLEEPER_API_PLAN.md` (Phase 03 wrappers). Normalization consumes those DTO types.

## Active risks

- Multi-season request volume / rate limits
- Historical payload variance
- Franchise continuity is heuristic (roster slot across seasons)

## Locked owner rules

- Clean modular files; Tailwind token conventions
- No React → Sleeper direct calls
- No app DB; Sleeper is source of truth
- Manager identity = `user_id` only; manager ≠ franchise

## Unresolved decisions

- None blocking Phase 05

## Exact first task for the next phase

**Phase 05 first task:** Use the Sleeper client and runtime normalization layer to implement the real username-first league discovery flow.
