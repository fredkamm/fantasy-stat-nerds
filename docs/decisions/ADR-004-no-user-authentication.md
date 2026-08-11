# ADR-004: No User Authentication

## Status

Accepted

## Context

The product is a public statistics companion. Requiring accounts would add OAuth, session storage, and dashboard persistence that are explicitly out of scope.

## Decision

**No accounts, login, OAuth, or Sleeper account linking.** Entry is Sleeper username → public data → league selection. Public URLs may identify views.

## Consequences

- No saved authenticated personalization
- No commissioner controls or private data entry
- Shareable public routes are the persistence of “place in the app”
