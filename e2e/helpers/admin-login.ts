import { expect, type Page } from "@playwright/test";

const adminUser = process.env.ADMIN_EMAIL || "admin@example.com";

function playwrightAdminPassword(): string {
  const fromEnv = process.env.ADMIN_PASSWORD;
  if (fromEnv) return fromEnv;
  if (process.env.CI === "true" || process.env.CI === "1") {
    throw new Error("ADMIN_PASSWORD must be set in CI for e2e tests");
  }
  return "changeme";
}

export async function loginAsAdmin(page: Page): Promise<void> {
  const adminPass = playwrightAdminPassword();
  await page.goto("/login");
  const email = page.locator("#email");
  await expect(email).toBeVisible({ timeout: 15_000 });
  await email.fill(adminUser);
  await page.locator("#password").fill(adminPass);
  await page.getByRole("button", { name: /sign in/i }).click();
  await expect(page).toHaveURL(/\/admin/, { timeout: 15_000 });
}

export function getPlaywrightAdminPassword(): string {
  return playwrightAdminPassword();
}