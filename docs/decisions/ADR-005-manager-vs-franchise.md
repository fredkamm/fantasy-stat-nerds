# ADR-005: Manager Versus Franchise Separation

## Status

Accepted

## Context

Long-running leagues often change managers while a team slot continues. Merging people who shared a roster ID across years corrupts career records and rivalries.

## Decision

Treat **manager** (Sleeper user / `user_id`) and **franchise** (logical continuing team slot) as distinct runtime concepts. Never merge different managers’ statistics. Continuity of franchise is asserted only when evidence is sufficiently reliable.

### Phase 07 continuity rule (initial)

- Same connected league series (`previous_league_id` chain)
- Same `roster_id` across seasons
- No contradictory evidence required beyond slot continuity
- **Do not** use team name as continuity evidence
- Emit `continuityMethod: "roster_slot_adjacent"` and a confidence score on the runtime franchise result

### Attribution

- Primary owner seasons drive default manager records
- Co-owner participation is displayed but must not duplicate wins
- Missing `owner_id` → vacant roster (no invented person)

## Consequences

- Analytics must choose person-scoped vs franchise-scoped metrics explicitly
- Roster IDs are season-scoped references, not permanent person keys
- Ownership/history UIs must label which concept they use
- See `docs/architecture/IDENTITY_AND_FRANCHISE.md` for operational detail
