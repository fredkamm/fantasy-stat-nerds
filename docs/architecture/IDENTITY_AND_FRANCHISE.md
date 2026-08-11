# Identity and Franchise Resolution

Fantasy Stat Nerds has no application database. Sleeper is the source of truth. Manager and franchise resolution exist only at runtime over an assembled league-history request.

## Manager identity

- Durable key: Sleeper `user_id` → `managerId`
- Mutable labels: username, display name, team name, avatar
- Season snapshots preserve labels for that year without changing identity
- Primary owner seasons are used for default manager record attribution
- Co-owner seasons are preserved for display and **must not duplicate wins**

## Franchise identity

- Separate from manager (see ADR-005)
- Continuity method (Phase 07): `roster_slot_adjacent` — same connected league series + same `roster_id` across seasons
- Team name is **never** continuity evidence
- Result includes `confidence` (`high` | `medium` | `low`) and `ownerChanges`

## Owner replacement

Example: roster 4 → Mike (2022–2023), Tony (2024)

- Mike’s manager history: 2022, 2023 (former if tip is 2024)
- Tony’s manager history: 2024+ (current if tip owner)
- One franchise may span 2022–2024
- Managers are never merged

## Membership status

| Status | Meaning |
|---|---|
| `current` | Primary owner or co-owner on the requested tip season |
| `former` | Participated historically, not on tip |
| `unresolved` | Appears without clear roster ownership |

## Missing owners

- Preserve roster + franchise link when possible
- Emit `vacantRosters`
- Do not invent a fake person

## Code

- Domain: `shared/domain/membership.ts`
- Resolver: `worker/resolve/membership.ts`
- Attached to history assembly when `leagueMemberData` loads: `AssembledLeagueHistoryResponse.membership`
