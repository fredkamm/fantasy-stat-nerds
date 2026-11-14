import { expect, test } from "@playwright/test";

test("home route is username-first", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Every league. Every season. Every trade." }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Fantasy Stat Nerds" })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Sleeper username" })).toBeVisible();
});

test("public league page loads", async ({ page }) => {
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
          wins: null,
          losses: null,
          ties: null,
          pointsFor: null,
          seed: null,
        },
        historyImport: {
          status: "assembled_on_request",
          message: "assembled",
        },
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

  await page.goto("/leagues/100");
  const sections = page.getByRole("navigation", { name: "League sections" });
  await expect(sections.getByRole("link", { name: "Overview" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await sections.getByRole("link", { name: "Seasons" }).click();
  await expect(page).toHaveURL(/\/leagues\/100\/seasons$/);
  await expect(sections.getByRole("link", { name: "Seasons" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(page.getByRole("link", { name: "Overview" })).toBeVisible();
});
