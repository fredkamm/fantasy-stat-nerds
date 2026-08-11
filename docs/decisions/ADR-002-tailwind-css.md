# ADR-002: Tailwind CSS

## Status

Accepted

## Context

The UI must be responsive and consistent without a large bespoke CSS architecture or CSS-in-JS runtime cost.

## Decision

Use **Tailwind CSS** with **centralized CSS custom properties / design tokens** and a small global stylesheet for base/theme behavior.

## Consequences

- Utility-first styling in components
- Tokens live in something like `/src/styles/globals.css`
- No CSS-in-JS; no Sass unless a future ADR justifies it
- Exact visual palette is not locked by the build plan
