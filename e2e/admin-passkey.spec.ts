import { expect, test } from "@playwright/test";

const adminUser = process.env.ADMIN_EMAIL || "admin@example.com";
const adminPass = process.env.ADMIN_PASSWORD || "changeme";

test.describe("admin passkey (WebAuthn)", () => {
  test("register passkey with virtual authenticator and sign in", async ({ page }) => {
    test.setTimeout(120_000);

    const cdp = await page.context().newCDPSession(page);
    await cdp.send("WebAuthn.enable");
    await cdp.send("WebAuthn.addVirtualAuthenticator", {
      options: {
        protocol: "ctap2",
        transport: "internal",
        hasResidentKey: true,
        hasUserVerification: true,
        isUserVerified: true
      }
    });

    await page.goto("/login");
    await page.locator("#email").fill(adminUser);
    await page.locator("#password").fill(adminPass);
    await page.getByRole("button", { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/admin/, { timeout: 15_000 });

    await page.goto("/admin/security");
    await expect(page.getByRole("heading", { name: "Security" })).toBeVisible();

    await page.getByRole("button", { name: "Add passkey" }).click();
    await page.locator('input[name="password"]').fill(adminPass);
    await page.getByRole("button", { name: /confirm password/i }).click();

    await expect(page.getByText(/passkey added/i)).toBeVisible({ timeout: 20_000 });

    await page.getByRole("button", { name: /sign out/i }).click();
    await expect(page).toHaveURL(/\/login/);

    await page.getByRole("button", { name: /unlock with face id \/ passkey/i }).click();
    await expect(page).toHaveURL(/\/admin/, { timeout: 20_000 });
  });
});