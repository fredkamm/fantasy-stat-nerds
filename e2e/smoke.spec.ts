import { expect, test } from "@playwright/test";

test("home route is username-first", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Fantasy Stat Nerds" })).toBeVisible();
  await expect(page.getByLabel("Sleeper username")).toBeVisible();
});

test("username lookup opens mock user profile", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Sleeper username").fill("statnerd42");
  await page.getByRole("button", { name: "Look up user" }).click();
  await expect(page).toHaveURL(/\/users\/statnerd42/);
  await expect(page.getByRole("heading", { name: "statnerd42" })).toBeVisible();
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
