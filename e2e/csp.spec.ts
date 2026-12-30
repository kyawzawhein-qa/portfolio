import { expect, test } from "@playwright/test";

test.describe("Content-Security-Policy (production server)", () => {
  test("page hydrates with nonce CSP and no violations", async ({ page }) => {
    const cspConsoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() !== "error") return;
      const text = msg.text();
      if (/content security policy|refused to (load|execute|connect)/i.test(text)) {
        cspConsoleErrors.push(text);
      }
    });

    await page.addInitScript(() => {
      window.__cspViolations = [];
      document.addEventListener("securitypolicyviolation", (event) => {
        window.__cspViolations?.push(`${event.violatedDirective}: ${event.blockedURI}`);
      });
    });

    await page.goto("/");
    await expect(page.getByRole("link", { name: "Blog" })).toBeVisible();
    await page.waitForTimeout(1500);

    await page.getByRole("button", { name: "Toggle theme" }).click();
    await expect
      .poll(() => page.evaluate(() => document.documentElement.classList.contains("dark")))
      .toBe(false);

    const violations = await page.evaluate(() => window.__cspViolations ?? []);
    expect(violations).toEqual([]);
    expect(cspConsoleErrors).toEqual([]);

    const res = await page.request.get("/");
    const csp = res.headers()["content-security-policy"] ?? "";
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("challenges.cloudflare.com");
    expect(csp).toMatch(/script-src[^;]*'nonce-/);
    expect(csp).toMatch(/frame-src[^;]*challenges\.cloudflare\.com/);
    expect(csp).not.toMatch(/script-src[^;]*'unsafe-inline'/);
  });
});

declare global {
  interface Window {
    __cspViolations?: string[];
  }
}