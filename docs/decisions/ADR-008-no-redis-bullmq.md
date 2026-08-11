# ADR-008: No Redis / BullMQ

## Status

Accepted

## Context

Background job systems like Redis/BullMQ imply long-running Node infrastructure incompatible with the Cloudflare Workers-first architecture.

## Decision

Do **not** introduce Redis or BullMQ. Core flows are request-driven. If asynchronous work becomes necessary because of Worker limits, prefer **Cloudflare Queues** (later, only when justified).

## Consequences

- No Redis dependency or BullMQ workers
- Queue introduction requires documenting the concrete runtime limitation
- Keep imports and analytics within request-friendly designs where possible
