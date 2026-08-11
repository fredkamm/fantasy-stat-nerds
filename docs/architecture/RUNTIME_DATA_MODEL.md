# Runtime Data Model

This is **not** a database schema. Fantasy Stat Nerds has no application database. These are TypeScript/runtime concepts used while validating, normalizing, and calculating from Sleeper responses in memory.

Exact TypeScript interfaces will be introduced in later phases. This document locks the conceptual distinctions.

---

## Sleeper user

A person account on Sleeper.

- Stable identity: Sleeper `user_id`
- Username and display name are mutable labels, not identity keys
- Entry point for discovery (username search → user → leagues)

## Manager

A person participating in fantasy competition, identified by Sleeper `user_id`.

- Manager statistics belong to the person across seasons they actually played
- When a different person takes over a team slot, manager stats do **not** transfer

## League

A Sleeper league entity for a given context. Often discussed as a continuing community, but API data is season-scoped; continuity across seasons is modeled explicitly (see continuing league series).

## Continuing league series

The logical multi-season league identity formed by chaining related Sleeper league seasons (e.g. via prior league links). Used to assemble historical views for “this league over time.”

## League season

One season instance of a league (a specific Sleeper `league_id` / season year), including settings, status, and season-scoped membership.

## Season member

Participation of a manager in a specific league season (who was in the league that year), including former members when reconstructable.

## Franchise

A runtime historical concept for the **logical team slot** that may continue across seasons even when the managing person changes.

Example:

- Manager A owns roster 4 from 2022–2024
- Manager B takes over roster 4 in 2025
- Manager A’s stats end after 2024; Manager B’s begin in 2025
- The franchise may continue across all four seasons if continuity is reliable

Never merge Manager A and Manager B.

## Season roster

The roster state for a franchise/manager in a specific league season (players, starters, taxi/IR as applicable), as provided or reconstructable from Sleeper for that season.

## Ownership tenure

A period during which a manager (or franchise, depending on the analytic) rostered a specific player. Used for ownership history and “how often rostered” analytics. Only assert tenures that Sleeper data can defensibly support.

## Matchup source row

A raw or near-raw Sleeper matchup record for a week/season before pairing and normalization. Preserves source fields needed for debugging and reprocessing.

## Normalized matchup

A cleaned, paired representation of a contest between two sides for analytics:

- Season, week, playoff flag / round if known
- Participants (manager and/or roster/franchise references)
- Scores, outcomes (win/loss/tie), and data-quality flags
- Exclusions when source data is incomplete (do not invent winners)

## Player

An NFL player entity as referenced by Sleeper player IDs, used in portfolios, ownership, drafts, and roster views. Player catalog richness depends on Sleeper payloads available at fetch time.

## Draft

A draft event for a league season (startup or yearly), including type/status metadata from Sleeper.

## Draft pick

A single selection (or slot) in a draft: round/pick, selecting roster/manager, and player chosen when available.

## Future pick ownership / lineage

Tracking of draft picks that change hands (trades) before becoming a player selection, and the lineage from original slot → owners → eventual player when Sleeper data supports it. Mark uncertain lineage explicitly; do not invent.

## Sync run

A request-scoped (or future job-scoped) unit of work that fetches, validates, and normalizes a related set of Sleeper resources for a user action or route. Not a persisted ETL warehouse. May later relate to Queue-based jobs if Worker limits require async work; until then it is primarily an in-memory orchestration concept for tracing what was fetched and any data-quality notes.

---

## Cross-cutting rules

- Prefer `user_id` for people; never permanent-key on username/display/team name/roster ID
- Manager ≠ franchise
- Missing data → unavailable + limitation notes; never silent zero-filling
- Keep raw Sleeper JSON associated with major entities during processing when practical
