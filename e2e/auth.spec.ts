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

async function enterCode(page: Page, code: string) {
  for (let index = 0; index < code.length; index += 1) {
    await page
      .getByRole("textbox", { name: `Digit ${index + 1} of 6` })
      .fill(code[index] ?? "");
  }
  await page.getByRole("button", { name: "Verify code" }).click();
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
  const sendButton = page.getByRole("button", { name: "Email me a code" });
  await expect(sendButton).toBeEnabled();
  await sendButton.click();
  const response = await responsePromise;
  const body = (await response.json()) as { devCode?: string };
  expect(body.devCode).toMatch(/^\d{6}$/);

  await expect(page.getByText(email)).toBeVisible();
  await expect(page.getByText(/15 minutes/)).toBeVisible();

  await enterCode(page, body.devCode ?? "");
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

  await page.goto("/sign-in/check-email");
  await enterCode(page, body.devCode ?? "");
  await expect(
    page.getByText("This code no longer works. Send a new one."),
  ).toBeVisible();
});
