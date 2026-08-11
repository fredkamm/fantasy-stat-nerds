# ADR-003: Cloudflare Workers

## Status

Accepted

## Context

The app needs a production host and a server-side place to call Sleeper, validate responses, and optionally cache briefly—without running a traditional Node server.

## Decision

Host on **Cloudflare** and implement the API as **Cloudflare Workers**, using the Cloudflare-supported Vite/Workers integration available at implementation time.

## Consequences

- `/api/*` runs on Workers
- Design within Worker CPU/time limits; Queues only if a concrete limit forces async work
- No default long-running Node process
