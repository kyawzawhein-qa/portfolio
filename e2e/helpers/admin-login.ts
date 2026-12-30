import { expect, type Page } from "@playwright/test";

const adminUser = process.env.ADMIN_EMAIL || "admin@example.com";
const adminPass = process.env.ADMIN_PASSWORD || "changeme";

export async function loginAsAdmin(page: Page): Promise<void> {
  await page.goto("/login");
  const email = page.locator("#email");
  await expect(email).toBeVisible({ timeout: 15_000 });
  await email.fill(adminUser);
  await page.locator("#password").fill(adminPass);
  await page.getByRole("button", { name: /sign in/i }).click();
  await expect(page).toHaveURL(/\/admin/, { timeout: 15_000 });
}