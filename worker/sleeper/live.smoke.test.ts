/**
 * Optional live smoke against api.sleeper.app.
 * Normal `npm run test:unit` skips this suite unless SLEEPER_LIVE=1.
 * Run explicitly with: npm run test:sleeper:live
 */
import { describe, expect, it } from "vitest";
import { SleeperClient } from "./client";

const live = process.env.SLEEPER_LIVE === "1";

describe.runIf(live)("Sleeper live smoke", () => {
  it("loads fredkamm and one league roster payload", async () => {
    const client = new SleeperClient({ timeoutMs: 20_000 });
    const user = await client.getUser("fredkamm");
    expect(user.user_id).toBeTruthy();

    const state = await client.getNflState();
    const season = state.league_season ?? state.season;
    expect(season).toBeTruthy();

    const leagues = await client.getUserLeagues(user.user_id, String(season));
    expect(leagues.length).toBeGreaterThan(0);

    const leagueId = leagues[0]?.league_id;
    expect(leagueId).toBeTruthy();

    const rosters = await client.getLeagueRosters(String(leagueId));
    expect(rosters.length).toBeGreaterThan(0);
  }, 60_000);
});
