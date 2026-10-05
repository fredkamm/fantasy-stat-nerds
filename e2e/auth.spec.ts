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
  const sendButton = page.getByRole("button", { name: "Email me a link" });
  await expect(sendButton).toBeEnabled();
  await sendButton.click();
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
  await expect(page.getByRole("link", { name: /^Account, / })).toBeVisible();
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
