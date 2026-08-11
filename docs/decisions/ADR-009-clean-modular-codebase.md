# ADR-009: Clean, Modular Codebase Layout

## Status

Accepted

## Context

The owner requires a professionally organized repository. Large monolithic files and unclear directories make phased Cursor work and human review harder.

## Decision

Maintain a **clean, modular codebase**:

- Directory layout by responsibility
- Focused files with one primary job where practical
- Split modules before they become difficult to scan (“no miles of lines”)
- Avoid catch-all dumping grounds (`utils.ts` / `helpers.ts` with unrelated concerns)
- Apply equally to frontend, Worker/API, normalization, and analytics code

## Consequences

- Slightly more files and folders early on
- Easier phase handoffs, reviews, and testing
- Refactors to split growing files are expected and preferred over letting modules bloat
