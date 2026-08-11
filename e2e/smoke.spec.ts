import { expect, test } from "@playwright/test";

test("home route renders technical shell", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Technical app shell" })).toBeVisible();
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
