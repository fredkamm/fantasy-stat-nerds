# ADR-007: No Database Persistence Layer

## Status

Accepted

## Context

Sleeper is the sole source of truth. Building D1/SQLite/Drizzle repositories would create a second historical store that can drift and implies migrations/ETL complexity not required for the product philosophy.

## Decision

**No application database** for Sleeper league data. Fetch → validate → normalize → calculate in memory → display. Short-lived cache may exist but is never authoritative.

## Consequences

- Do not use D1, Drizzle, SQLite persistence, or migration workflows for core data
- Multi-season views may need multiple Sleeper fetches; optimize with dedupe and optional short TTL cache
- “Sync run” is a runtime/orchestration concept, not a warehouse load
