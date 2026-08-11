# Phase 15 Completion

## Status

- Phase: 15 — Draft History, Repeat Drafting, and Pick Lineage
- Result: Complete
- Date: 2026-08-11

## Objective

Create historical draft analysis from Sleeper data: draft list/board, manager repeat drafting, and future pick lineage without fabricating missing links.

## What Was Implemented

- Draft hub (`/leagues/:id/draft`): manager draft history and future pick lineage with unresolved labels
- Pick lineage from traded-pick edges only; partial chains labeled unresolved
- Player identity via pick metadata + cached catalog when needed for lineage/selected players
- **Removed product surfaces:** per-season draft boards, draft detail routes, and league-wide repeat-drafted player lists

## How It Was Implemented

Lightweight `assembleLeagueDraftContext` loads identity + members + `draftData` (including traded picks) without matchup fan-out. Analytics in `worker/analytics/draft.ts`; public API `GET /api/leagues/:id/drafts` with Cache API (90s).

## Files Created

- `shared/api/draft.ts`
- `worker/analytics/draft.ts`, `draft.test.ts`
- `worker/league/draft.ts`, `draft.test.ts`
- `worker/routes/draft.ts`
- `src/lib/api/draft.ts`
- `src/pages/league/draft.hub.test.tsx`
- `docs/analytics/PICK_LINEAGE.md`
- `docs/phases/PHASE-15-COMPLETION.md`

## Files Modified

- `shared/domain/player.ts` (draft order/slot maps; pick name/position)
- `worker/normalize/draft.ts`, `normalize.test.ts`
- `worker/league/assembleContext.ts` (`assembleLeagueDraftContext`)
- `worker/analytics/index.ts`
- `worker/index.ts`
- `src/pages/league/DraftPage.tsx`
- `src/app/router.tsx`
- `docs/analytics/ANALYTICS_DEFINITIONS.md`
- `docs/CURRENT_STATUS.md`

## Commands Run

| Command | Result |
|---|---|
| `npm run typecheck` | Pass |
| `npm run test:unit` | Pass |
| `npm run lint` | Pass |
| `npm run build` | Pass |

## Acceptance Criteria

| Criterion | Met |
|---|---|
| Manager draft history works | Yes |
| Pick lineage works where supported | Yes |
| Unresolved lineage is visible | Yes |
| Draft boards / season list removed (product choice) | Yes |
| Repeat-drafted players list removed (product choice) | Yes |
| Tests pass | Yes |

## Remaining Gaps / Follow-ups

- Manager profile still does not load draft assembly (cost decision from reduced Phase 14)
- Transaction-based lineage edges not used in v1
- Player directory / ownership evidence pages remain stubbed
- Per-draft boards are intentionally out of product scope after Phase 15 trim

## First task for Phase 16

Build playoff implications only for league formats where standings, remaining schedule, tiebreak inputs, and playoff structure are reliable enough to produce defensible outputs.

## Stop

Phase 16 not started.
