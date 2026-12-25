import { expect, test } from "@playwright/test";

const adminUser = process.env.ADMIN_EMAIL || "admin@example.com";
const adminPass = process.env.ADMIN_PASSWORD || "changeme";

test.describe("admin security", () => {
  test("unauthenticated media API returns 401", async ({ request }) => {
    const res = await request.get("/api/media");
    expect(res.status()).toBe(401);
  });

  test("admin login lockout after repeated failures", async ({ page }) => {
    test.setTimeout(60_000);
    await page.goto("/login");

    for (let i = 0; i < 6; i += 1) {
      await page.locator("#email").fill(adminUser);
      await page.locator("#password").fill("wrong-password-attempt");
      await page.getByRole("button", { name: /sign in/i }).click();
      await page.waitForTimeout(300);
    }

    await page.locator("#email").fill(adminUser);
    await page.locator("#password").fill(adminPass);
    await page.getByRole("button", { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/login/, { timeout: 5000 });
  });
});