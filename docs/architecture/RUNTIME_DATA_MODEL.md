# Runtime Data Model

Fantasy Stat Nerds has no application database. Sleeper is the source of truth. Internal models exist only at runtime to transform and calculate Sleeper data.

This document describes the TypeScript domain concepts in `shared/domain`. They are **not** persisted rows, migrations, or repositories.

External Sleeper Zod DTOs live in `worker/sleeper/schemas` and stay separate from these domain types.

---

## Core identity

| Concept | Stable key | Notes |
|---|---|---|
| Sleeper user / Manager | Sleeper `user_id` → `managerId` | Username, display name, team name, roster ID are **not** identity |
| League season | Sleeper `league_id` → `leagueSeasonId` | Season-scoped |
| League history | Synthetic `leagueHistoryId` | Assembled at runtime by walking `previous_league_id` (see `worker/history`, `shared/api/history.ts`) — never persisted |
| Franchise | Synthetic `franchiseId` | Inferred from roster-slot continuity; **not** a stored row |
| Player | Sleeper `player_id` | Catalog richness depends on fetch |

## Domain types (code)

| Domain type | Module |
|---|---|
| `SleeperUser`, `Manager` | `shared/domain/user.ts` |
| `LeagueSummary`, `LeagueSeason`, `LeagueHistory`, `SeasonMember`, `SeasonRoster`, `Franchise`, `OwnershipTenure` (tenure in matchup module) | `shared/domain/league.ts`, `matchup.ts` |
| `MatchupEntry`, `NormalizedMatchup`, `PlayoffBracketMatch`, `OwnershipTenure` | `shared/domain/matchup.ts` |
| `Player`, `Draft`, `DraftPick`, `TradedPick`, `Transaction` | `shared/domain/player.ts` |
| `UserPortfolio`, `PlayerShare`, `ManagerCareerStats`, `PlayoffStats`, `RivalryResult` | `shared/domain/stats.ts` |
| `ResolvedManager`, `ResolvedFranchise`, `LeagueMembershipResolution` | `shared/domain/membership.ts` |
| `DataAvailability`, `MaybeValue` | `shared/domain/availability.ts` |

## Manager vs franchise

**Manager** = person (`managerId`).

**Franchise** = logical team slot across seasons when roster continuity is defensible.

Owner replacement example:

- 2022 roster 4 → Mike
- 2023 roster 4 → Mike
- 2024 roster 4 → Tony

Interpretation:

- Mike’s manager history: 2022, 2023
- Tony’s manager history begins 2024
- One franchise may span 2022–2024
- Mike and Tony remain separate managers; never merge career stats

## Data availability

Missing / malformed / unsupported / partial history / API failure use explicit `DataAvailability` or `MaybeValue` states.

**Do not** silent-fill numeric stats with zeros at the domain boundary.

## Raw payloads

Raw Sleeper JSON may hang off domain objects as optional request-scoped `raw` for debugging and data-quality inspection. It is never written to an application database (there is none).

## Sync / calculation foundation

`UserPortfolio`, `ManagerCareerStats`, `PlayoffStats`, and `RivalryResult` are runtime shapes for later analytics. Phase 04 provides types plus light portfolio / empty-stats helpers; full calculation engines arrive in later phases.

## Cross-cutting rules

- Prefer `user_id` for people
- Manager ≠ franchise
- External DTO ≠ internal domain model
- No Drizzle, D1, migrations, repositories, or CRUD persistence layers
