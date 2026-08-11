# Analytics Definitions

Fantasy Stat Nerds has no application database. All analytics are computed in memory from normalized Sleeper data for the current request.

Every product UI formula and exclusion rule should be documented here.

## Matchup effective score

1. If Sleeper supplies `custom_points` (including **0**), that value is the effective score.
2. Otherwise use `points` when present.
3. If neither is a finite number, the score is **unavailable** (not coerced to 0).

`0` is a valid score. Missing is not the same as zero.

## Pairing

Rows that share the same finite `matchup_id` form a group.

| Kind | Rule | Counts as game? |
|---|---|---|
| `two_team` | Exactly two rows, both effective scores available | Yes |
| `bye` | Exactly one row with a `matchup_id` | No |
| `incomplete` | Two rows but one/both scores unavailable | No |
| `malformed` | Group size ≠ 1 or 2, or invalid roster id | No |
| `unknown` | Missing `matchup_id` | No |

Malformed / incomplete / bye / unknown are **never** ordinary W/L/T games.

## Completion

A matchup is `completed` only when it is a two-team pair with both effective scores present.

Do not infer “unplayed” from a score of zero.

## Stage

| Stage | Rule |
|---|---|
| `regular` | `week < playoff_week_start` |
| `playoffs` | `week >= playoff_week_start` and not classified consolation |
| `consolation` | Playoff week and roster appears in losers bracket data |
| `unknown` | `playoff_week_start` missing |

## Ties

Compare full stored floating-point precision. **Do not round before deciding win / loss / tie.**

## Manager attribution

- Games are attributed by `managerId` (Sleeper `user_id`) on each side.
- Owner replacements do not transfer games between people.
- Missing owner (`managerId` null) → side does not increment any manager record.
- Co-owners are not given duplicate W/L from the primary owner’s side (Phase 07).

## Manager career stats

From countable games only:

- `games` = wins + losses + ties
- `winningPercentage` = `(wins + 0.5 * ties) / games` (null if games = 0)
- `regularSeason` / `playoff` / `consolation` records separated by stage
- `pointsFor` / `pointsAgainst` sum effective scores
- `pointsPerGame` = pointsFor / games
- `averageMargin` = mean(pointsFor − pointsAgainst) per countable game

## Head-to-head

Between managers A and B:

- Only completed two-team games where both sides have those manager ids
- Regular vs playoff(+consolation) records separated
- `pointDifferentialForA` = pointsForA − pointsForB
- Streaks use chronological meetings (season then week)
- Current streak format: `W#` / `L#` / `T#`

## Season finish

When winners bracket is available:

- Championship: manager’s roster is `w` on the maximum round game
- Runner-up: manager’s roster is `l` on that game
- Otherwise finish is null / undetermined

## Notable matchups

Among countable two-team games:

- Closest = smallest absolute margin (ties included as margin 0)
- Largest margin = largest absolute margin
- Highest combined = max(sum)
- Highest losing score = max(min(side scores))
- Lowest winning score = min(max(side scores))

## Code

- Normalize: `worker/normalize/matchup.ts`
- Engine: `worker/analytics/**`
