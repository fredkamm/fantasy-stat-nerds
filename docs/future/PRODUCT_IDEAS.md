# Future Product Ideas

**Status:** Speculative — not authorized for implementation.  
**Last updated:** 2026-09-01  
**App:** Fantasy Stat Nerds

Park detailed thinking here so phase work stays focused. When a phase picks one of these up, link back from the phase completion doc.

---

## 1. Playoff Machine (scenario simulator)

### Vision

An **interactive playoff scenario simulator** for the **current season**:

- Show each **remaining regular-season week** as a row of matchups.
- Let the user **pick a winner** (or tie, if we ever model it) for each game.
- **Recompute projected standings** after every pick — seeds, clinch/elimination, and “if the season ended today” playoff picture.

This is **interactive what-if**, not a passive clinch/elimination readout. Today we only ship the latter via [Playoff Implications](../analytics/PLAYOFF_IMPLICATIONS.md) (`/api/leagues/:id/playoff-implications`).

### UX sketch

| Area | Idea |
|---|---|
| Entry | League nav item: **Playoff Machine** (current season only; disabled with honest empty state when unsupported) |
| Week tabs / accordion | Weeks `completedWeek + 1` … `playoff_week_start - 1` |
| Matchup cards | Home vs away manager, current W-L-T, PF; tap to assign W/L (and clear pick) |
| Standings panel | Live projected table: rank, record, PF, PA, seed movement vs “actual today” |
| Reset | “Reset all picks” / per-week reset |
| Share | Optional deep link with encoded scenario (later; needs URL size limits) |

### League median / `league_average_match`

Sleeper leagues with **median scoring** add a synthetic opponent each week. Today we **do not model** median weeks in playoff implications ([KNOWN_LIMITATIONS](../KNOWN_LIMITATIONS.md)).

**Product direction to explore:**

- During **H2H matchup display** (season page, playoff machine row): show a **“vs league median”** column or sub-row when `settings.league_average_match === 1`.
- Median value for a week = average (or Sleeper-defined) score across active managers that week — **confirm exact Sleeper rule** before coding.
- Playoff machine must apply median outcomes in those weeks when the user sets H2H results, or standings will disagree with Sleeper.

**Open research:** Does Sleeper expose median matchup results per roster/week in API payloads, or must we recompute from all matchup scores?

### Technical approach (fits current architecture)

- **Pure client-side simulation** for v1: load assembled current-season matchups + settings once; recompute in browser on each pick. No app DB.
- Reuse playoff-implications **tiebreak disclosure** (PF, then PA) unless we document a different Sleeper rule per league.
- Scenario state: `Map<week-rosterPair, 'home' | 'away' | 'actual'>` — unset weeks use **actual results** where games are final, **unknown** where scores are still live.
- Enumeration cap from implications doc (`2^n` scenarios) becomes less critical if the user **assigns** outcomes directly instead of auto-enumerating all paths.
- **Worker endpoint optional:** `POST /api/leagues/:id/playoff-machine/projected-standings` with scenario body if client math gets heavy or we want one source of truth.

### Preconditions (likely same as implications)

- Current NFL season only.
- `playoff_teams`, `playoff_week_start` present.
- Single-table leagues first; **divisions deferred**.
- Median weeks: ship H2H UI support before claiming playoff-machine accuracy for those leagues.

### Risks / honesty

- Do not label projected seeds as “official” — **“projected from your scenario”**.
- Live weeks: actual scores may override user picks when we choose “hybrid” mode; state that clearly.
- Ties, custom tiebreakers, and fractional playoff slots need explicit “unsupported” gates.

### Open questions

- [ ] Hybrid vs pure scenario: do finished weeks stay locked to reality while only future weeks are editable?
- [ ] Show **probability** or only deterministic scenario? (Probability needs model or enumeration — much heavier.)
- [ ] Division winners / wild cards — required for some leagues?
- [ ] Mobile layout: one week at a time vs full scroll?

---

## 2. Current-roster season power rankings

### Vision

A **transparent ranking of managers by strength of their current roster** — not W-L record, not draft capital alone. Answers: “Who has the best team *right now*?”

Related to optional **Phase 19 — Power Rankings and Awards** but scoped here as **roster-strength–based** rankings.

### Why it is hard

- Sleeper gives **rosters and player IDs**, not a single “team strength” field.
- We have **no application database** and should not invent projections without labeling the source.
- Starters vs bench, injuries, bye weeks, and league scoring settings all matter.
- Dynasty vs redraft vs best ball change what “current roster” means.

### Algorithm directions to research

| Approach | Pros | Cons |
|---|---|---|
| **Season-to-date fantasy points** (starters only, last N weeks) | Grounded in actual scoring; explainable | Lagging; bench strength ignored |
| **Rolling average PF** of optimal/actual lineup | Uses league scoring settings | Optimal lineup = optimization problem; must not imply user actually started those players |
| **External valuation** (e.g. trade value charts, ADP) | Captures market view | Third-party data, stale, not league-specific scoring |
| **Sleeper player stats + simple weights** | No extra vendor | Requires mapping scoring settings to point formulas per position |
| **Elo / record-based** (not roster) | Easy | Not what we want for this idea |

**Recommended v1 hypothesis:** Rank by **average starter fantasy points over the last 3–5 completed weeks** (or full season), weighted equally, with:

- Lineup = **actual starters** from Sleeper matchup payloads (honest).
- Tie-breakers documented.
- Badge: **“Based on recent starter production, not projections.”**

**v2:** Optional toggle “**Bench included**” using top-N flex-eligible scores per week — label as **hypothetical optimal**, not historical fact.

### Data we likely need

- Current rosters per manager (`rosters` endpoint).
- Matchup starters + scores per week (`matchups`).
- Player catalog for names/positions (`players/nfl`).
- League scoring settings (`scoring_settings` / roster positions).

### UX sketch

- League overview or dedicated **Power Rankings** tab.
- Table: rank, manager, trend (↑↓ vs prior week), metric breakdown (expand row).
- Methodology link — same standard as other analytics docs.

### Risks / honesty

- Never present as **Vegas odds** or Sleeper official rank.
- Missing player stats → partial rank with warning, not zero.
- Trade deadline roster changes: snapshot “as of data fetch time.”

### Open questions

- [ ] Redraft only first, or dynasty “contender rank” separately from pick capital?
- [ ] Do we need **positional strength** (RB room vs WR room) or one number only?
- [ ] Is Phase 19 “awards” separate from this, or merged?

---

## 3. Dynasty draft & pick lineage — expansion ideas

### What exists today

- **Drafts hub** — historical drafts, repeat-drafted players.
- **Pick lineage** — reconstructs traded pick chains from Sleeper `traded_picks` edges ([PICK_LINEAGE.md](../analytics/PICK_LINEAGE.md)).
- **Limitations:** unresolved when Sleeper graph is ambiguous; no standalone per-draft pick board; transactions not used in lineage v1.

### Ideas to explore

#### A. Richer lineage visualization

- **Timeline / tree view** per pick slot `(season, round, original franchise)`.
- Show **each hop** with date if derivable from draft/league traded_picks metadata.
- Highlight **unresolved** branches in UI (already computed; needs better UX than text warnings).

#### B. “Who owns this pick?” lookup

- Search or filter: “2027 1st originally Team X” → current owner + full chain.
- Cross-season **pick inventory** per manager: all owned future picks with rounds/years.

#### C. Draft class / pick value (careful)

- **Pick trade value** charts are opinionated — if added, source and date must be visible.
- Safer: **historical hit rate** by draft slot in *this league only* (e.g. “1.01 became top-12 QB X% of time”) — only when sample size allows.

#### D. Draft board replay

- Reconstruct **full draft order** per year with picks, trades during draft, and keeper flags if Sleeper exposes them.
- Removed standalone pick board once; a **read-only replay** inside Drafts hub may be enough.

#### E. Transaction-assisted lineage (v2)

- Today: traded_picks edges only.
- v2: use **transactions** to fill gaps when Sleeper pick records are incomplete — high effort, needs ADR on trust boundaries.

#### F. Dynasty “contender vs rebuilder” lens

- Combine **win-now roster rank** (idea #2) with **future pick capital** (count/round of owned picks).
- Simple 2×2 quadrant chart per manager — speculative but compelling for dynasty Twitter crowd.

#### G. League pick economy summary

- League-wide: picks traded most, hoarders, pick-rich teams, stale picks (unchanged owner 2+ years).

### Technical notes

- All still **in-memory** from Sleeper; cache TTLs apply.
- Long dynasty chains already stress cold loads — consider **lazy load** per season for draft/lineage tabs.
- Cloudflare Queues only if assembly exceeds Worker limits (see [future README](./README.md)).

### Open questions

- [ ] Which visualization is highest value: **tree**, **table**, or **manager inventory**?
- [ ] Do users want **notifications** when picks change hands? (Probably out of scope without accounts.)
- [ ] Commissioner **custom picks** / compensatory picks — does Sleeper model them consistently?

---

## Suggested priority (owner to confirm)

| Priority | Idea | Rationale |
|---|---|---|
| 1 | Playoff machine (single-table, no median) | Clear user ask; builds on existing implications math |
| 2 | Median matchup display + machine support | Unblocks a common Sleeper format |
| 3 | Roster-based power rankings (transparent starter-PF model) | Phase 19 overlap; ship with methodology doc |
| 4 | Dynasty pick inventory + lineage UX | Data mostly exists; polish and discovery |
| 5 | Draft replay / transaction-assisted lineage | Heavier; depends on Sleeper data quality |

---

## Related docs

- [PLAYOFF_IMPLICATIONS.md](../analytics/PLAYOFF_IMPLICATIONS.md)
- [PICK_LINEAGE.md](../analytics/PICK_LINEAGE.md)
- [ANALYTICS_SCOPE.md](../analytics/ANALYTICS_SCOPE.md)
- [KNOWN_LIMITATIONS.md](../KNOWN_LIMITATIONS.md)
- [future README](./README.md)
