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

The current NFL week of the current season stays incomplete until Sleeper advances `nflState.week`. Live scores in that week do not count as a win, loss, tie, or median result.

Do not infer “unplayed” from a score of zero.

## Stage

| Stage | Rule |
|---|---|
| `regular` | `week < playoff_week_start` |
| `playoffs` | Playoff week **and** both sides appear together on a **championship-path** winners-bracket game (path to `p === 1`, walked via prior winners / `t*_from.w`) |
| `consolation` | Playoff week **and** both sides appear on a **losers** bracket game, **or** a winners-bracket game that is **not** on the championship path (post-elimination R2 games with `p` still null, 3rd/5th place, etc.) |
| `unknown` | `playoff_week_start` missing, or playoff week without a matching bracket pairing |

Playoff records / appearances use **`playoffs` only**. One loss eliminates a manager from the championship path — later winners-bracket games between eliminated teams do not inflate playoff W-L.

Missed playoffs = seasons participated − seasons with a playoff appearance (winners-bracket game or championship/runner-up).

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
- Regular vs playoff records separated (`playoffs` stage only — not consolation)
- `pointDifferentialForA` = pointsForA − pointsForB
- Streaks use chronological meetings (season then week)
- Current streak format: `W#` / `L#` / `T#`
- Series notables: closest game, biggest win each side, highest combined, most recent
- Chronological meetings link to season evidence (`/leagues/:id/seasons/:season?week=N`)

Replacement owners never inherit another person’s H2H — pairs are keyed by `managerId` only.

## Rivalry score

Rivalry is **not** “most meetings.” Frequent one-sided series should rank below competitive series with meaningful playoff history.

### Factors (each clamped to 0–1)

| Factor | Formula |
|---|---|
| Competitiveness | `1 − \|winsA − winsB\| / games` |
| Volume | `min(1, games / 12)` |
| Playoff presence | `min(1, playoffGames / 4)` where playoffGames comes from the H2H `playoff` record (winners bracket only) |
| Playoff competitiveness | If playoffGames ≥ 2: `1 − \|playoffWins − playoffLosses\| / playoffGames`; else `0` |
| Stakes | `min(1, championshipMeetings × 0.5 + max(0, eliminationMeetings − championshipMeetings) × 0.15)` |
| Score competitiveness | `max(0, 1 − min(1, avgMargin / 40))` |

Championship meetings: both managers appear in the winners-bracket `p === 1` final for a season (at most one tagged meeting per season). Elimination meetings: countable meetings with stage `playoffs` (not consolation).

### Weighted score

```
weightedScore =
  0.28 × competitiveness +
  0.14 × volume +
  0.24 × playoffPresence +
  0.18 × playoffCompetitiveness +
  0.10 × stakes +
  0.06 × scoreCompetitiveness
```

### Qualification

Default minimum meetings: **4** (`DEFAULT_MIN_RIVALRY_MEETINGS`).

A series also qualifies with **≥ 2** meetings when playoff stakes elevate the sample: ≥ 2 playoff games, ≥ 1 championship meeting, or ≥ 2 elimination meetings.

Unqualified series are labeled **Insufficient History** and capped at weightedScore ≤ 0.34 for board sorting.

### Labels (non-insulting; not every series is a rivalry)

| Label | Rule (after qualification) |
|---|---|
| Strong Rivalry | weightedScore ≥ 0.65 |
| Rivalry | weightedScore ≥ 0.50 |
| Competitive Series | competitiveness ≥ 0.75 and games ≥ 4, or weightedScore ≥ 0.35 |
| One-Sided Series | competitiveness < 0.45, or remaining low scores |
| Insufficient History | does not qualify |

UI always shows the factor breakdown / reason strings — no vague AI judgment.

## Season explorer / playoff history

Playoff hub and season detail pages are assembled request-scoped from the connected league chain (no app DB).

### Playoff hub (`/seasons`)

Person-scoped leaderboard only (no per-season directory — Sleeper already shows season history):

- Appearance % = playoff appearances / seasons participated in this league history
- Playoff games / W-L-T / win% use **playoff-stage** games only (not consolation)
- Championships / runner-up finishes use `findChampionshipGame` per season
- Default sample minimum for highlighting win%: **3** playoff games (`PLAYOFF_SAMPLE_MINIMUM`)

### Season detail (`/seasons/:season`)

- Season label, league size (`total_rosters`), playoff size (`settings.playoff_teams` when present)
- Champion / runner-up via the championship rules below
- Bracket availability = winners and/or losers bracket games present
- Standings, weeks, notables for evidence links from H2H

### Matchup evidence

H2H chronological meetings link to:

`/leagues/:leagueId/seasons/:season/matchups/:week/:matchupPairId`

when `matchupPairId` is known; otherwise `/leagues/:leagueId/seasons/:season?week=N`.

## Season finish / championships

Only the **winners bracket** is used. Losers / toilet-bowl brackets never award a league championship.

Sleeper bracket rows include optional `p` (placement contested):

- Championship: manager’s roster is `w` on the game with **`p === 1`**
- Runner-up: manager’s roster is `l` on that same game
- 3rd/5th-place games (`p: 3`, `p: 5`, …) are **not** championships

When `p` is missing: only treat the final round as the title game if that round has **exactly one** matchup. If the final round has multiple games and no `p` tags, championship is left undetermined (do not invent).

Otherwise finish is null / undetermined — never invent 3rd–Nth placements.

## League manager awards

Badges next to a manager name on the member directory and manager profile. League-scoped only.

| Award | Rule |
|---|---|
| Champion | Same as championships above (`p === 1` winner). One mark per title. |
| Runner-up | Same as runner-up above (`p === 1` loser). One mark per second-place finish. |
| Top scorer | Highest **regular-season** points for in a **completed** season. In-progress current seasons are excluded. Compare full stored precision; **ties both earn** the award. Seasons where nobody scored (`max PF ≤ 0`) award nobody. |

UI shows one custom mark per award kind, with a count when earned more than once.

## Notable matchups

Among countable two-team games:

- Closest = smallest absolute margin (ties included as margin 0)
- Largest margin = largest absolute margin
- Highest combined = max(sum)
- Highest losing score = max(min(side scores))
- Lowest winning score = min(max(side scores))

## Cross-league player portfolio (current)

Scope is **current_rosters only** — not historical ownership across past seasons.

1. Discover the user’s current NFL leagues (same rules as username discovery).
2. For each league, load rosters and find the roster owned by that Sleeper `user_id`.
3. Collect unique player IDs on that roster (**dedupe within a league**).
4. Aggregate across leagues: **one league = one share**.
5. Portfolio percentage = `shareCount / leaguesDiscovered`.
6. If some league roster fetches fail, disclose **“Portfolio based on X of Y leagues.”** Do **not** treat a failed league as zero ownership of any player — the denominator stays Y (discovered).

Player metadata comes from a **single** short-lived cached `GET /players/nfl` catalog (Worker isolate TTL ~1 hour, plus inflight dedupe). Never call `/players/nfl` once per player.

## Draft history and pick lineage

See [PICK_LINEAGE.md](./PICK_LINEAGE.md) for the full algorithm.

Summary:

- Draft boards and manager draft aggregates use normalized Sleeper picks (metadata for name/position; catalog fallback).
- Pick lineage walks traded-pick edges keyed by `(season, round, originalRosterSlotId)`.
- Unresolved chains keep proven hops and label the gap — never fabricate.
- Product UI exposes manager draft history + future pick lineage (not per-draft boards).

## Current-season playoff implications

See [PLAYOFF_IMPLICATIONS.md](./PLAYOFF_IMPLICATIONS.md).

Summary:

- Current season only; requires `playoff_teams` + `playoff_week_start`; rejects divisions and league-average match.
- Clinch / elimination / own-path / requires-help from remaining **win/loss** scenarios (ties not enumerated).
- Remaining scores are **not** projected; PF/PA tiebreak is disclosed, not used for clinch certainty.
- Unsupported formats return an explicit disable reason.

## Code

- Normalize: `worker/normalize/matchup.ts`
- Engine: `worker/analytics/**`
- Rivalry: `worker/analytics/rivalry.ts`
- H2H API: `worker/league/h2h.ts`, `worker/routes/h2h.ts`
- Seasons / playoffs: `worker/league/seasons.ts`, `worker/routes/seasons.ts`
- Drafts / lineage: `worker/analytics/draft.ts`, `worker/league/draft.ts`, `worker/routes/draft.ts`
- Portfolio: `worker/normalize/portfolio.ts`, `worker/portfolio/service.ts`
- Player catalog cache: `worker/sleeper/playerCatalog.ts`
