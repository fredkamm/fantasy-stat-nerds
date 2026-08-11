# Future Provider Architecture

## Intent

Initial release is **Sleeper + NFL only**. The codebase should still avoid hard-wiring every domain concept to Sleeper-only naming in ways that make a second provider impossible.

## Boundaries to preserve

1. **Provider adapters** — Sleeper HTTP client, response types, and validation stay in a provider-specific layer
2. **Normalized domain models** — manager, league season, matchup, draft, player ownership, etc. should be provider-agnostic where practical
3. **Analytics** — pure functions operate on normalized models, not raw Sleeper JSON
4. **UI** — routes and copy may say “Sleeper” for MVP UX, but should call APIs that return normalized shapes

## Non-goals now

- Building ESPN or Yahoo adapters
- Abstracting prematurely into a heavy plugin system
- Multi-sport support

## When a second provider is added later

Expected work (future phases / post-MVP):

- New adapter implementing the same normalized outputs
- Provider identity mapping rules documented in ADRs
- Explicit data-quality differences between providers
- UI entry flows that select or detect provider

Until then, implement Sleeper thoroughly behind clean module boundaries.
