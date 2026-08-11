# ADR-010: Cloudflare Vite Plugin

## Status

Accepted

## Context

Phase 01 required a Cloudflare-compatible local runtime for a React + Vite SPA with a Worker API, without a traditional Node server.

## Decision

Use **`@cloudflare/vite-plugin`** with **Wrangler 4** and `wrangler.jsonc`, following Cloudflare’s React SPA + API guidance. SPA asset routing uses `not_found_handling: "single-page-application"`.

## Consequences

- `npm run dev` / `build` / `preview` / `deploy` share one Vite-centered workflow
- Worker code lives under `/worker` and runs in workerd locally
- No separate Express/Node API server
