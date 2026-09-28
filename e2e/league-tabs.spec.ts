import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 375, height: 812 } });

test.beforeEach(async ({ page }) => {
  await page.route("**/api/leagues/100", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        league: {
          leagueSeasonId: "100",
          name: "Dynasty Degenerates",
          season: "2026",
          status: "in_season",
          sport: "nfl",
          totalRosters: 12,
          avatar: null,
          avatarUrl: null,
          leagueType: "Dynasty",
          previousLeagueSeasonId: null,
          displayOrder: null,
          fromAdjacentSeason: false,
          seasonsParticipated: null,
          leagueAgeYears: null,
          championships: null,
          runnerUpFinishes: null,
          participationSeasons: null,
          receptionScoring: null,
          isSuperflex: null,
          isTePremium: null,
        },
        historyImport: { status: "assembled_on_request", message: "assembled" },
      }),
    });
  });
  await page.route("**/api/leagues/100/**", async (route) => {
    await route.fulfill({
      status: 404,
      contentType: "application/json",
      body: JSON.stringify({ error: "not_found", message: "not found" }),
    });
  });
});

test("league tabs show a full underline and an inset focus ring at 375px", async ({
  page,
}) => {
  await page.goto("/leagues/100");
  const overview = page
    .getByRole("navigation", { name: "League sections" })
    .getByRole("link", {
      name: "Overview",
    });
  await overview.focus();

  const box = await overview.evaluate((el) => {
    const style = getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    const scroller = el.parentElement!.getBoundingClientRect();
    const outlineWidth = Number.parseFloat(style.outlineWidth) || 0;
    const outlineOffset = Number.parseFloat(style.outlineOffset) || 0;
    const outside = Math.max(0, outlineOffset + outlineWidth);
    return {
      borderBottomWidth: Number.parseFloat(style.borderBottomWidth),
      outlineStyle: style.outlineStyle,
      outlineWidth,
      ringTop: rect.top - outside,
      ringBottom: rect.bottom + outside,
      scrollerTop: scroller.top,
      scrollerBottom: scroller.bottom,
      linkBottom: rect.bottom,
      navBottom: el.closest("nav")!.getBoundingClientRect().bottom,
    };
  });

  expect(box.borderBottomWidth).toBe(2);
  expect(box.linkBottom).toBeLessThanOrEqual(box.navBottom + 0.5);
  expect(box.outlineStyle).not.toBe("none");
  expect(box.outlineWidth).toBeGreaterThanOrEqual(2);
  expect(box.ringTop).toBeGreaterThanOrEqual(box.scrollerTop - 0.5);
  expect(box.ringBottom).toBeLessThanOrEqual(box.scrollerBottom + 0.5);
});
