# Sleeper Field Mapping

Maps validated Sleeper DTO fields (Phase 03) to product concepts. Normalization into runtime domain models is Phase 04.

Identity rule: prefer `user_id` over username/display name.

| Sleeper field / resource | Product concept | Notes |
|---|---|---|
| `user.user_id` | Sleeper user / manager identity | Stable |
| `user.username` | Mutable handle | Discovery input only |
| `user.display_name` | Display label | Mutable |
| `user.avatar` | Avatar hash/id | May be null |
| `league.league_id` | League season id | Season-scoped |
| `league.previous_league_id` | Continuing league chain link | May be null |
| `league.season` | Season year string | |
| `league.settings` | League settings bag | Shape varies by season |
| `league.scoring_settings` | Scoring config | Record of numeric weights |
| `league.roster_positions` | Lineup slots | String codes |
| `league_user.user_id` | Season member | |
| `league_user.is_owner` | Commissioner flag | Optional |
| `roster.roster_id` | Season roster / franchise slot key | Not a person id |
| `roster.owner_id` | Managing user for that season | Nullable for empty slots |
| `roster.players` / `starters` / `reserve` / `taxi` | Roster composition | Player id strings |
| `matchup.roster_id` + `matchup_id` | Matchup side / pairing | Same `matchup_id` = opponents |
| `matchup.points` | Week score | May be 0 / null early season |
| `winners_bracket` / `losers_bracket` | Playoff bracket rows | Compact keys `r,m,t1,t2,w,l` |
| `draft.draft_id` | Draft event | |
| `draft_pick.player_id` / `picked_by` / `roster_id` | Pick result | |
| `traded_pick.*` | Pick lineage edges | `owner_id` / `previous_owner_id` are roster ids |
| `transaction.*` | Adds/drops/trades/waivers | `leg` ≈ week/round |
| `state.league_season` / `season` | Current season helper | Prefer `league_season` when present |
| `players` map | NFL player catalog | Large; keyed by `player_id` |

## Validation posture

- Required for identity: `user_id`, `league_id`, `roster_id` (where applicable)
- Optional / nullable: avatars, metadata, many historical extras
- Unknown keys retained via Zod `.passthrough()` on objects
