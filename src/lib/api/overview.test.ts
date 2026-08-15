import { afterEach, describe, expect, it, vi } from "vitest";
import {
  clearLeagueOverviewCache,
  fetchLeagueOverview,
  peekLeagueOverview,
} from "./overview";

afterEach(() => {
  vi.unstubAllGlobals();
  clearLeagueOverviewCache();
});

const payload = {
  league: { leagueSeasonId: "100" },
  managers: [],
  seasonTimeline: [],
  membershipCounts: { current: 0, former: 0 },
  leaderboards: {},
};

describe("fetchLeagueOverview cache", () => {
  it("reuses a completed overview without a second network call", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => payload,
    });
    vi.stubGlobal("fetch", fetchMock);

    await fetchLeagueOverview("100");
    await fetchLeagueOverview("100");

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(peekLeagueOverview("100")?.league.leagueSeasonId).toBe("100");
  });

  it("shares one in-flight request", async () => {
    let resolveFetch: (value: { ok: boolean; json: () => Promise<unknown> }) => void =
      () => {};
    const fetchMock = vi.fn().mockReturnValue(
      new Promise((resolve) => {
        resolveFetch = resolve;
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const first = fetchLeagueOverview("100");
    const second = fetchLeagueOverview("100");
    resolveFetch({
      ok: true,
      json: async () => payload,
    });
    await Promise.all([first, second]);

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
