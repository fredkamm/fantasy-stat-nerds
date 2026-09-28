import { expect, test } from "@playwright/test";

test("home route is username-first", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Fantasy Stat Nerds" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Fantasy Stat Nerds" })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Sleeper username" })).toBeVisible();
  await expect(
    page.getByText("Not affiliated with Sleeper", { exact: true }),
  ).toBeVisible();
});

test("username lookup navigates to stable user id route", async ({ page }) => {
  await page.route("**/api/discovery/by-username/statnerd42", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        user: {
          managerId: "191269850474094592",
          username: "statnerd42",
          displayName: "Stat Nerd",
          avatar: null,
          avatarUrl: null,
        },
        nflSeason: "2026",
        previousNflSeason: "2025",
        leagues: [
          {
            leagueSeasonId: "1312088528309481472",
            name: "Mock Dynasty",
            season: "2026",
            status: "in_season",
            sport: "nfl",
            totalRosters: 12,
            avatar: null,
            avatarUrl: null,
            leagueType: "Dynasty",
            previousLeagueSeasonId: null,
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
        ],
        notes: [],
      }),
    });
  });

  await page.goto("/");
  await page.getByRole("textbox", { name: "Sleeper username" }).fill("statnerd42");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page).toHaveURL(/\/users\/191269850474094592/);
});

test("league sections switch from the in-page tabs", async ({ page }) => {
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

test("GET /api/health returns expected JSON", async ({ request }) => {
  const response = await request.get("/api/health");
  expect(response.ok()).toBeTruthy();

  const body = await response.json();
  expect(body).toMatchObject({
    status: "ok",
    service: "Fantasy Stat Nerds",
  });
  expect(typeof body.timestamp).toBe("string");
});
