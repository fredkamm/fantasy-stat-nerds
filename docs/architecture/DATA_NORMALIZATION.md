# Data Normalization

Fantasy Stat Nerds has no application database. Sleeper is the source of truth. Internal models exist only at runtime to transform and calculate Sleeper data.

Normalization converts validated Sleeper DTOs (`worker/sleeper/schemas`) into domain models (`shared/domain`). Logic lives in `worker/normalize` — **not** in React components.

---

## Pipeline position

```text
Sleeper HTTP → Zod DTO → normalize*() → domain model → (later) calculators → UI/API
```

React never calls Sleeper. The Worker fetches and validates; normalization is a pure, deterministic step on those DTOs.

## Functions

| Function | Input | Output |
|---|---|---|
| `normalizeSleeperUser` | user DTO | `SleeperUser` |
| `normalizeLeague` | league DTO | `LeagueSeason` |
| `normalizeLeagueUsers` | league users | `SeasonMember[]` |
| `normalizeRosters` / `normalizeRoster` | roster DTOs | `SeasonRoster[]` |
| `normalizeMatchupEntries` | matchup DTOs | `MatchupEntry[]` |
| `pairNormalizedMatchups` | entries | `NormalizedMatchup[]` |
| `normalizeBracketGames` | bracket DTOs | `PlayoffBracketMatch[]` |
| `normalizeDraft` | draft DTO | `Draft` |
| `normalizeDraftPicks` | pick DTOs | `DraftPick[]` |
| `normalizeTradedPicks` | traded pick DTOs | `TradedPick[]` |
| `normalizeTransactions` | transaction DTOs | `Transaction[]` |
| `normalizePlayerCatalog` | players map | `Player[]` |
| `buildLeagueHistory` | seasons | `LeagueHistory` |
| `inferFranchisesFromRosterContinuity` | season roster slices | `Franchise[]` |
| `buildUserPortfolio` | manager + rosters | `UserPortfolio` |

Entry: `worker/normalize/index.ts`.

## Identity rules applied during normalize

- Manager identity = Sleeper `user_id` only
- Labels (`username`, `display_name`, team metadata) copy through as display fields
- Co-owners are listed on `SeasonRoster.coOwnerIds`; they do not replace `managerId`
- Missing `owner_id` → `managerId: null` + partial availability (not a fake user)

## Franchise inference

`inferFranchisesFromRosterContinuity` links the same `rosterSlotId` across seasons in a league history. Continuity is a heuristic for analytics grouping; it does not invent shared manager identity.

## Unavailable / partial handling

| Situation | Typical status |
|---|---|
| Required id missing | `unavailable` / `missing_field` |
| Vacant roster | `partial` |
| Broken `previous_league_id` chain | `partial` / `partial_historical_chain` |
| Malformed matchup row | `unavailable` / `malformed_source_group` |
| Unpaired matchup | `partial` |
| Numeric score absent | `MaybeValue` unavailable — **not** `0` |

## Raw payload policy

Callers may pass `{ includeRaw: true }` to attach the DTO on the domain object for the current request. Do not persist raw payloads.

## Testing

Fixture-style unit tests: `worker/normalize/normalize.test.ts` (username/display change, owner replacement, missing owner, co-owner, unusual roster count, malformed matchups, unknown fields, missing optionals).
