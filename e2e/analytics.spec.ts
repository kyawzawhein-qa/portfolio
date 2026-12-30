import { test, expect } from "@playwright/test";

test.describe("Analytics", () => {
  test("admin analytics requires authentication", async ({ page }) => {
    await page.goto("/admin/analytics");
    await expect(page).toHaveURL(/login/);
  });

  test("first-party tracker does not fire for DNT", async ({ page }) => {
    await page.context().addInitScript(() => {
      Object.defineProperty(navigator, "doNotTrack", { value: "1", configurable: true });
    });

    const collectCalls: string[] = [];
    await page.route("**/api/analytics/collect", (route) => {
      collectCalls.push(route.request().url());
      route.fulfill({ status: 200, body: JSON.stringify({ ok: true, viewId: 1 }) });
    });

    await page.goto("/");
    await page.waitForTimeout(500);
    expect(collectCalls).toHaveLength(0);
  });

  test("first-party tracker does not fire for bot user-agent", async ({ browser }) => {
    const context = await browser.newContext({
      userAgent: "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"
    });
    const page = await context.newPage();
    const collectCalls: string[] = [];
    await page.route("**/api/analytics/collect", (route) => {
      collectCalls.push(route.request().url());
      route.fulfill({ status: 200, body: JSON.stringify({ ok: false, reason: "bot" }) });
    });

    await page.goto("/");
    await page.waitForTimeout(500);
    expect(collectCalls).toHaveLength(0);
    await context.close();
  });

  test("privacy page describes first-party analytics", async ({ page }) => {
    await page.goto("/privacy");
    await expect(page.getByRole("heading", { level: 1, name: /privacy/i })).toBeVisible();
    await expect(page.getByText(/first-party analytics/i).first()).toBeVisible();
    await expect(page.getByText(/Do Not Track/i)).toBeVisible();
  });

  test("collect API rejects XSS/SQLi payloads", async ({ request }) => {
    const base = process.env.PLAYWRIGHT_BASE_URL || "http://127.0.0.1:3100";
    const res = await request.post(`${base}/api/analytics/collect`, {
      data: {
        event: "pageview",
        path: "/<script>alert(1)</script>",
        sessionKey: "validsession1",
        referrer: "javascript:alert(1)"
      }
    });
    expect(res.status()).toBe(400);
  });

  test("security headers present on HTML responses", async ({ request }) => {
    const base = process.env.PLAYWRIGHT_BASE_URL || "http://127.0.0.1:3100";
    const res = await request.get(`${base}/privacy`);
    expect(res.headers()["x-content-type-options"]).toBe("nosniff");
    expect(res.headers()["content-security-policy"]).toContain("default-src 'self'");
    expect(res.headers()["referrer-policy"]).toBeTruthy();
  });
});