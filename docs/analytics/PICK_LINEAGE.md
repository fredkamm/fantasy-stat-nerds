# Pick Lineage Algorithm

Fantasy Stat Nerds reconstructs draft-pick movement from **Sleeper traded-pick edges only**. Transactions are not used in v1. Missing hops are never invented.

## Identity

Each lineage is keyed by:

`(season, round, originalRosterSlotId)`

where `originalRosterSlotId` is Sleeper `traded_pick.roster_id` (the franchise the pick originally belonged to).

## Edges

Union of:

- `GET /draft/{draft_id}/traded_picks`
- `GET /league/{league_id}/traded_picks`

Deduplicate identical edges. Each edge provides:

| Field | Meaning |
|---|---|
| `roster_id` | Original franchise |
| `previous_owner_id` | Prior owning roster (may equal original) |
| `owner_id` | Current owning roster after this transfer |
| `season` / `round` | Pick identity |
| `draft_id` | Optional link to a specific draft |

## Walk

1. Start at `originalRosterSlotId`.
2. Find edges where `previous_owner_id` (or original when previous is null) equals the current roster and `owner_id` differs.
3. If **zero** next hops: stop. Tip owner is current (complete) unless no continuous path from original could be proven while other edges exist → **unresolved**.
4. If **more than one** distinct next owner: stop → **unresolved** (ambiguous).
5. If a cycle is detected: stop → **unresolved**.
6. Otherwise append the hop and continue from the new owner.

Proven hops are always returned, even when the chain is unresolved later.

## Selected player

When the chain completes (not unresolved):

- Look for a draft pick with matching `round`, destination `roster_id` = tip owner, and season/draft alignment when known.
- If found, attach that player (name/position from pick metadata or player catalog).
- If not found, leave `selectedPlayer` null (future / unused pick).

## Display rules

- Show original franchise, transfer history, final drafting franchise (when proven), selected player (when proven).
- Label unresolved portions with a reason string.
- Do **not** declare trade winners.
- Do **not** attach external player values.

## Code

- Algorithm: `worker/analytics/draft.ts` (`buildPickLineages`)
- API assembly: `worker/league/draft.ts`
- Contracts: `shared/api/draft.ts`
