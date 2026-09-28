import { execSync } from "node:child_process";
import { expect, test, type Page } from "@playwright/test";

test.describe.configure({ mode: "serial" });
test.use({ viewport: { width: 375, height: 812 } });

function clearRateLimits() {
  execSync(
    'npx wrangler d1 execute fsn-accounts --local --command "DELETE FROM auth_rate_limits"',
    { stdio: "pipe" },
  );
}

test.beforeEach(() => {
  clearRateLimits();
});

async function finishSignIn(page: Page, devLink: string) {
  await page.goto(devLink);
  await expect(page.getByRole("heading", { name: "You're almost in" })).toBeVisible();
  await page.getByRole("button", { name: "Sign in to Fantasy Stat Nerds" }).click();
}

function league(id: string, name: string) {
  return {
    leagueSeasonId: id,
    name,
    season: "2025",
    status: null,
    sport: "nfl",
    totalRosters: 12,
    avatar: null,
    avatarUrl: null,
    leagueType: "Redraft",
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
  };
}

test("signs in at phone width and signs out", async ({ page }) => {
  const email = `e2e+${Date.now()}@example.test`;
  await page.goto("/sign-in");
  await expect(page.getByText("Step 1 of 2")).toBeVisible();

  const responsePromise = page.waitForResponse(
    (response) =>
      response.url().includes("/api/auth/magic-link") &&
      response.request().method() === "POST",
  );
  await page.getByRole("textbox", { name: "Email" }).fill(email);
  await page.getByRole("button", { name: "Email me a link" }).click();
  const response = await responsePromise;
  const body = (await response.json()) as { devLink?: string };
  expect(body.devLink).toContain("/sign-in/verify#token=");

  await expect(page.getByText(email)).toBeVisible();
  await expect(page.getByText(/15 minutes/)).toBeVisible();

  await finishSignIn(page, body.devLink ?? "");
  await expect(page).toHaveURL(/\/link-sleeper$/);
  await expect(page.getByText("Step 2 of 2")).toBeVisible();

  await page.reload();
  await page.getByRole("button", { name: "Menu" }).click();
  await expect(page.getByRole("link", { name: /Free plan/ })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth <= 375);
  expect(overflow).toBe(true);

  await page.goto("/account");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.getByRole("button", { name: "Menu" }).click();
  await expect(
    page.getByRole("dialog", { name: "Menu" }).getByText("Not signed in"),
  ).toBeVisible();

  await finishSignIn(page, body.devLink ?? "");
  await expect(
    page.getByRole("heading", { name: "This link no longer works" }),
  ).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Email" })).toHaveValue(email);
});

test("keeps the link usable after a reload before tapping", async ({ page }) => {
  const email = `e2e+reload+${Date.now()}@example.test`;
  await page.goto("/sign-in");
  const responsePromise = page.waitForResponse((response) =>
    response.url().includes("/api/auth/magic-link"),
  );
  await page.getByRole("textbox", { name: "Email" }).fill(email);
  await page.getByRole("button", { name: "Email me a link" }).click();
  const sent = (await (await responsePromise).json()) as { devLink?: string };
  await page.goto(sent.devLink ?? "");
  await expect(page.getByRole("heading", { name: "You're almost in" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "You're almost in" })).toBeVisible();
  await page.getByRole("button", { name: "Sign in to Fantasy Stat Nerds" }).click();
  await expect(page).toHaveURL(/\/link-sleeper$/);
});

test("links Sleeper from the match card and lists leagues", async ({ page }) => {
  const email = `e2e+link+${Date.now()}@example.test`;
  const leagues = Array.from({ length: 7 }, (_, index) =>
    league(`league-${index + 1}`, `League ${index + 1}`),
  );
  const linkedMe = {
    user: { id: "user-e2e", email, plan: "free" },
    sleeper: { userId: "99", username: "statnerd", avatarUrl: null },
    session: { expiresAt: Date.now() + 86_400_000 },
  };

  await page.goto("/sign-in");
  const responsePromise = page.waitForResponse((response) =>
    response.url().includes("/api/auth/magic-link"),
  );
  await page.getByRole("textbox", { name: "Email" }).fill(email);
  await page.getByRole("button", { name: "Email me a link" }).click();
  const sent = (await (await responsePromise).json()) as { devLink?: string };
  await finishSignIn(page, sent.devLink ?? "");
  await expect(page.getByText("Step 2 of 2")).toBeVisible();

  await page.route("**/api/discovery/by-username/**", async (route) => {
    await route.fulfill({
      json: {
        user: {
          managerId: "99",
          username: "statnerd",
          displayName: "Stat Nerd",
          avatar: null,
          avatarUrl: null,
        },
        nflSeason: "2025",
        previousNflSeason: "2024",
        leagues,
        notes: [],
      },
    });
  });
  await page.route("**/api/me/sleeper-link", async (route) => {
    await route.fulfill({ json: linkedMe });
  });
  await page.route("**/api/me/leagues", async (route) => {
    await route.fulfill({
      json: {
        user: {
          managerId: "99",
          username: "statnerd",
          displayName: "Stat Nerd",
          avatar: null,
          avatarUrl: null,
        },
        nflSeason: "2025",
        previousNflSeason: "2024",
        leagues,
        notes: [],
      },
    });
  });
  await page.route(/\/api\/me$/, async (route) => {
    if (route.request().method() === "GET") {
      await route.fulfill({ json: linkedMe });
      return;
    }
    await route.continue();
  });

  await page.getByRole("textbox", { name: "Sleeper username" }).fill("statnerd");
  await page.getByRole("button", { name: "Find my leagues" }).click();
  await expect(page.getByText("7 leagues found")).toBeVisible();
  await page.getByRole("button", { name: "That's me, link it" }).click();
  await expect(page.getByRole("heading", { name: "My leagues" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "League 1" })).toBeVisible();

  await page.getByRole("button", { name: "Menu" }).click();
  await expect(page.getByRole("link", { name: "League 1" })).toBeVisible();
  await expect(page.getByRole("link", { name: "League 2" })).toBeVisible();
  await expect(page.getByRole("link", { name: "League 3" })).toBeVisible();
  await expect(page.getByRole("link", { name: "+4 more" })).toBeVisible();
});
