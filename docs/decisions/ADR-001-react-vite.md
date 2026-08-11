# ADR-001: React + Vite

## Status

Accepted

## Context

Fantasy Stat Nerds needs a responsive browser SPA with a modern TypeScript toolchain. The owner locked the frontend stack; Cursor must not substitute frameworks.

## Decision

Use **React** with **Vite** and **TypeScript (strict)** plus **React Router**.

## Consequences

- Fast local DX and straightforward SPA deployment to Cloudflare
- No Next.js / CRA / Vue / Angular / Svelte unless the owner revises this ADR
- SSR is out of scope unless explicitly approved later
