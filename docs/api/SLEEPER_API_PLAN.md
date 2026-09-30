# Sleeper API Plan

## Status

Phase 03 implemented a Worker-side typed Sleeper client with Zod validation.

Base URL: `https://api.sleeper.app/v1`

## Verification (2026-08-11)

Official docs: [docs.sleeper.com](https://docs.sleeper.com/)  
Live-checked with username `fredkamm` (`user_id` `439262217636933632`) against current NFL state season `2026`.

| Wrapper | Path | Verified |
|---|---|---|
| `getUser` | `GET /user/{username_or_user_id}` | Yes (200 + body; missing user → `null` body with **200**) |
| `getUserLeagues` | `GET /user/{user_id}/leagues/nfl/{season}` | Yes (7 leagues for fredkamm / 2026) |
| `getLeague` | `GET /league/{league_id}` | Yes |
| `getLeagueUsers` | `GET /league/{league_id}/users` | Yes |
| `getLeagueRosters` | `GET /league/{league_id}/rosters` | Yes |
| `getLeagueMatchups` | `GET /league/{league_id}/matchups/{week}` | Yes |
| `getWinnersBracket` | `GET /league/{league_id}/winners_bracket` | Yes |
| `getLosersBracket` | `GET /league/{league_id}/losers_bracket` | Yes (docs typo elsewhere as `loses_bracket` — **use `losers_bracket`**) |
| `getLeagueDrafts` | `GET /league/{league_id}/drafts` | Yes |
| `getDraft` | `GET /draft/{draft_id}` | Yes |
| `getDraftPicks` | `GET /draft/{draft_id}/picks` | Yes |
| `getDraftTradedPicks` | `GET /draft/{draft_id}/traded_picks` | Yes |
| `getLeagueTradedPicks` | `GET /league/{league_id}/traded_picks` | Yes |
| `getLeagueTransactions` | `GET /league/{league_id}/transactions/{round}` | Yes |
| `getNflState` | `GET /state/nfl` | Yes |
| `getNflPlayers` | `GET /players/nfl` | Yes (large ~14MB payload — call sparingly) |
| `getWeekScores` | `GET /scores/nfl/regular/{season}/{week}` | Phase E. Schedule: opponent, kickoff, started. Origin cache 60s |
| `getWeekProjections` | `GET /projections/nfl/regular/{season}/{week}` | Phase E. Player id to stat line. Origin cache 6h |
| `getWeekStats` | `GET /stats/nfl/regular/{season}/{week}` | Phase E. Completed-week usage and defense vs position. Origin cache 12h |

### Intentionally not wrapped in Phase 03

Documented by Sleeper but not required by the Phase 03 prompt:

- `GET /user/{user_id}/drafts/nfl/{season}` (user drafts by season)
- `GET /players/nfl/trending/{add|drop}`

These can be added later if product flows need them.

## Principles

- Call Sleeper only from the Cloudflare Worker (`worker/sleeper`)
- React must not call `api.sleeper.app` directly
- Validate consumed fields; tolerate unknown extras (`.passthrough()`)
- Preserve raw JSON on successful HTTP reads inside the HTTP helper result (`raw`)
- Treat `null` JSON body as not found (important for user lookups)

## Client location

- `worker/sleeper/client.ts` — endpoint wrappers
- `worker/sleeper/http.ts` — timeout, abort, retries, logging, duration
- `worker/sleeper/schemas/*` — Zod schemas
- `worker/sleeper/errors.ts` — typed errors + `toPublicSleeperError`
- Optional Worker probe: `GET /api/sleeper/user/:username` (not used by product pages)

## Product Worker routes that call Sleeper

| Route | Sleeper usage |
|---|---|
| `GET /api/discovery/by-username/:username` | user, NFL state, user leagues |
| `GET /api/discovery/by-user-id/:userId` | user, NFL state, user leagues |
| `GET /api/leagues/:leagueId` | league identity |
| `GET /api/leagues/:leagueId/history` | chain walk + optional endpoint groups |

History assembly (`worker/history`) memoizes identical Sleeper paths inside one request and loads groups selectively (`leagueIdentityData`, `leagueMemberData`, `matchupHistoryData`, `playoffData`, `draftData`, `transactionHistoryData`, `settingsHistoryData`).

## Testing

- Unit fixtures in `worker/sleeper/__fixtures__`
- History assembly fixtures in `worker/history/history.test.ts`
- `npm run test:unit` (live smoke skipped)
- `SLEEPER_LIVE=1 npm run test:sleeper:live` optional network smoke
