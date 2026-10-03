# ADR-004: No User Authentication

Superseded by ADR-011 (accounts in D1)

## Status

Superseded for accounts by [ADR-011](./ADR-011-accounts-in-d1.md). Public league history still works without a login.

## Context

The product is a public statistics companion. Requiring accounts would add OAuth, session storage, and dashboard persistence that are explicitly out of scope.

## Decision

**No accounts, login, OAuth, or Sleeper account linking.** Entry is Sleeper username → public data → league selection. Public URLs may identify views.

## Consequences

- No saved authenticated personalization
- No commissioner controls or private data entry
- Shareable public routes are the persistence of “place in the app”
