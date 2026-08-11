# Data Model

Fantasy Stat Nerds has no application database. Sleeper is the source of truth. Internal models exist only at runtime to transform and calculate Sleeper data.

This document is the short index for runtime data concepts. Detailed type tables live in:

- [`RUNTIME_DATA_MODEL.md`](./RUNTIME_DATA_MODEL.md)
- [`IDENTITY_AND_FRANCHISE.md`](./IDENTITY_AND_FRANCHISE.md)
- [`DATA_NORMALIZATION.md`](./DATA_NORMALIZATION.md)

## Layers

| Layer | Location | Persisted? |
|---|---|---|
| Sleeper DTOs | `worker/sleeper/schemas` | No |
| Domain models | `shared/domain` | No |
| Assembled history | `shared/api/history.ts` + `worker/history` | No |
| Membership resolution | `shared/domain/membership.ts` + `worker/resolve` | No |

## Phase 07 additions

- `ResolvedManager` / `ManagerSeasonSnapshot`
- `ResolvedFranchise` (continuity method + confidence + owner changes)
- `LeagueMembershipResolution` (current vs former vs vacant)
