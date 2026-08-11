# Analytics Scope

## Product lens

Analytics should answer historical and comparative questions Sleeper does not surface well. Prefer trustworthy partial answers over invented precision.

## In scope (priority order mirrors product priorities)

- Cross-league player portfolio / share counts for a user
- League overview summaries
- Current and former membership
- Manager career profiles within a league series
- Current rosters
- Career head-to-head records
- Playoff head-to-head and league-wide playoff records
- Rivalry detection (frequent + meaningful opponents, not just volume alone — exact formula later)
- Season-by-season finishes and championships
- League-specific player ownership history (when reconstructable)
- Draft history, repeat drafting, pick lineage
- Historical league settings presentation
- Current-season playoff implications **only when calculations are trustworthy**

## Explicitly lower priority / defer

- Awards
- Power rankings
- Social cards
- Deep transaction / trade-winner analysis
- Hall of Fame systems

## Data-quality contract for every analytic

Each calculation introduced in later phases must document:

- Inputs required
- Assumptions
- Exclusions
- Behavior when data is missing or conflicting
- Whether results are exact, approximate, or unavailable

Formulas and exclusions belong in phase completion docs and, as they grow, under `/docs/analytics/` companion files.

## Phase 00

No formulas implemented yet.
