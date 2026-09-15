# Phase E — Lineup tool (Pro)

**Repo:** `fredkamm/fantasy-stat-nerds`  
**Prepared by:** FSN Head Dev  
**Date:** 2026-09-15  
**Depends on:** Phase D (`requirePro` + active entitlement)  
**CLI source of truth:** `/workspace/fsn-audit/premium-scripts/lineup_checker.py`, `sleeper.py`  
**Design:** `PREMIUM_LINEUP_HANDOFF.md`, `fsn-premium-lineup-*.png`, sidebar tools v2  
**Master:** `../CURSOR_MASTER_ACCOUNTS_PRO.md`

---

## End goal reminder

Lineup is the first paid tool: across the **linked** user's leagues, flag lineup problems (injuries, byes, wrong slots, better bench options — follow CLI). Other tools remain SOON.

---

## Phase goal

1. Port lineup evaluation into Worker TypeScript modules.  
2. `GET/POST /api/tools/lineup` behind `requirePro`.  
3. Build Lineup page UI per mocks (summary + per-league issue cards).  
4. Clear/empty states when no issues.

---

## Prerequisites

- Read CLI scripts fully before porting; list rules in PR description  
- Pro test user available  
- Design mocks for pro / clear / paywall states  

---

## Backend (detailed)

### Porting approach

- Do **not** call Python from Workers  
- Reimplement needed `sleeper.py` fetch helpers using existing Worker Sleeper client where possible  
- Pure functions for rule checks (unit-testable)  
- File split examples:  
  - `worker/tools/lineup/fetchContext.ts`  
  - `worker/tools/lineup/rules/*.ts`  
  - `worker/tools/lineup/assemble.ts`  
  - `worker/tools/lineup/types.ts`  

### API

`GET /api/tools/lineup`  

- Auth: `requirePro`  
- Uses linked `sleeper_user_id` only  
- Response sketch:

```json
{
  "week": 3,
  "summary": { "leaguesTotal": 7, "leaguesWithIssues": 3 },
  "leagues": [
    {
      "leagueId": "...",
      "name": "The Big Dynasty League",
      "issueCount": 2,
      "issues": [
        { "code": "RB_OUT", "severity": "...", "detail": "..." }
      ]
    }
  ]
}
```

Final shape may adapt to CLI output — document mapping.

### Honesty

- If Sleeper data incomplete → partial + warnings (same philosophy as history analytics)  
- Never invent injury designations  

### Caching

- Short TTL OK; must not serve another user's results  
- Cache keys include user id + week  

---

## Frontend (detailed)

- Route `/tools/lineup`  
- States: loading, error, clear (`fsn-premium-lineup-clear`), issues (`fsn-premium-lineup-pro`)  
- Header alert: "N of M leagues need attention"  
- League cards: name + issue summary line  
- Sidebar Tools: Lineup active; others SOON  
- Non-Pro → Phase D paywall; anon → sign-in  

---

## Out of scope

- Injuries / Scores / Gameday / Waivers full implementations  
- Push notifications  
- Auto-set lineups on Sleeper (read-only tool)  

---

## Acceptance criteria

- [ ] Pro linked user sees real evaluation vs CLI for at least one known account (Fred dogfood)  
- [ ] Non-Pro blocked  
- [ ] Unit tests for rules with fixtures  
- [ ] Modular files (no mega-file)  
- [ ] lint / typecheck / test:unit pass  
- [ ] Methodology / limitations blurb in docs or UI  

---

## Manual test script

1. Pro user → Lineup loads summary  
2. Compare one league's flags to running `lineup_checker.py` locally  
3. Free user → paywall  
4. SOON tools still not implemented  

---

## Handoff to Phase F

Lineup usable. Phase F polishes full funnel + production checklist.
