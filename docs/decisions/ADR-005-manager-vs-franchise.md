# ADR-005: Manager Versus Franchise Separation

## Status

Accepted

## Context

Long-running leagues often change managers while a team slot continues. Merging people who shared a roster ID across years corrupts career records and rivalries.

## Decision

Treat **manager** (Sleeper user / `user_id`) and **franchise** (logical continuing team slot) as distinct runtime concepts. Never merge different managers’ statistics. Continuity of franchise is asserted only when evidence is sufficiently reliable.

## Consequences

- Analytics must choose person-scoped vs franchise-scoped metrics explicitly
- Roster IDs are season-scoped references, not permanent person keys
- Ownership/history UIs must label which concept they use
