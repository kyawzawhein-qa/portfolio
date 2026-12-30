import { test, expect } from "@playwright/test";

const adminUser = process.env.ADMIN_EMAIL || "admin@example.com";
const adminPass = process.env.ADMIN_PASSWORD || "changeme";
const base = () => process.env.PLAYWRIGHT_BASE_URL || "http://127.0.0.1:3100";

async function adminLogin(page: import("@playwright/test").Page) {
  await page.goto("/login");
  await page.locator("#email").fill(adminUser);
  await page.locator("#password").fill(adminPass || "changeme");
  await page.getByRole("button", { name: /sign in/i }).click();
  await expect(page).toHaveURL(/\/admin/);
}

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

  test("admin summary API and dashboard after pageview", async ({ page, request }) => {
    const collect = await request.post(`${base()}/api/analytics/collect`, {
      headers: {
        "user-agent":
          "Mozilla/5.0 (Windows NT 10.0; rv:128.0) Gecko/20100101 Firefox/128.0 PlaywrightAnalyticsE2E/1.0",
        "x-forwarded-for": "198.51.100.50",
        "x-forwarded-proto": "https",
        "x-forwarded-host": "test.kyawzawhein.com"
      },
      data: {
        event: "pageview",
        path: "/privacy",
        sessionKey: "e2esessionkey1",
        isLanding: true
      }
    });
    expect(collect.ok()).toBeTruthy();
    const collectBody = await collect.json();
    expect(collectBody.ok).toBe(true);

    await adminLogin(page);
    const today = new Date().toISOString().slice(0, 10);
    const summaryRes = await page.request.get(
      `/api/admin/analytics/summary?from=${today}&to=${today}`
    );
    expect(summaryRes.status()).toBe(200);
    const summary = await summaryRes.json();
    expect(summary.totals.pageviews).toBeGreaterThanOrEqual(1);
    expect(Array.isArray(summary.trafficByDay)).toBe(true);

    await page.goto("/admin/analytics");
    await expect(page.getByRole("heading", { name: /SEO & traffic/i })).toBeVisible();
    await expect(page.getByText("Pageviews")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(String(summary.totals.pageviews)).first()).toBeVisible();
  });

  test("collect accepts Caddy-style forwarded client IP", async ({ request }) => {
    const res = await request.post(`${base()}/api/analytics/collect`, {
      headers: {
        "user-agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120.0.0.0",
        "x-forwarded-for": "203.0.113.8",
        "x-forwarded-proto": "https",
        "x-forwarded-host": "kyawzawhein.com"
      },
      data: {
        event: "pageview",
        path: "/",
        sessionKey: "caddysession1",
        isLanding: true
      }
    });
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(body).toMatchObject({ ok: true });
    expect(body.viewId).toBeGreaterThan(0);
  });

  test("security headers present on HTML responses", async ({ request }) => {
    const res = await request.get(`${base()}/privacy`);
    expect(res.headers()["x-content-type-options"]).toBe("nosniff");
    expect(res.headers()["content-security-policy"]).toContain("default-src 'self'");
    expect(res.headers()["referrer-policy"]).toBeTruthy();
  });
});