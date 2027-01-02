import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import fs from "node:fs";
import path from "node:path";

const adminUser = process.env.ADMIN_EMAIL || "admin@example.com";
const adminPass = process.env.ADMIN_PASSWORD || "changeme";

const artifactsDir = "/opt/cursor/artifacts";

/** Same stabilization as e2e/site.spec.ts — axe must not read mid-transition colours. */
async function preparePageForContrast(page: import("@playwright/test").Page) {
  await page.addInitScript(() => {
    const style = document.createElement("style");
    style.textContent =
      "*, *::before, *::after { transition: none !important; animation-duration: 0s !important; }";
    document.documentElement.appendChild(style);
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
}

async function waitForThemeSettled(page: import("@playwright/test").Page, theme: "light" | "dark") {
  await expect
    .poll(async () =>
      page.evaluate((expected) => {
        const isDark = document.documentElement.classList.contains("dark");
        const stored = window.localStorage.getItem("theme");
        return expected === "dark" ? isDark && stored === "dark" : !isDark && stored === "light";
      }, theme)
    )
    .toBe(true);
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      })
  );
}

async function setTheme(page: import("@playwright/test").Page, theme: "light" | "dark") {
  await page.evaluate((mode) => {
    document.documentElement.classList.toggle("dark", mode === "dark");
    window.localStorage.setItem("theme", mode);
  }, theme);
  await waitForThemeSettled(page, theme);
}

async function adminLogin(page: import("@playwright/test").Page) {
  await page.goto("/login");
  await page.locator("#email").fill(adminUser);
  await page.locator("#password").fill(adminPass);
  await page.getByRole("button", { name: /sign in/i }).click();
  await expect(page).toHaveURL(/\/admin/, { timeout: 15_000 });
}

async function assertColorContrast(page: import("@playwright/test").Page, scope: string) {
  const results = await new AxeBuilder({ page }).include(scope).withRules(["color-contrast"]).analyze();
  expect(
    results.violations,
    results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length} nodes)`).join("\n")
  ).toEqual([]);
}

test.describe("admin color contrast", () => {
  test.beforeEach(async ({ page }) => {
    await preparePageForContrast(page);
  });

  test.beforeAll(() => {
    fs.mkdirSync(artifactsDir, { recursive: true });
    const beforeSrc = "/cursor/stores/bot/shared/admin-contrast-before.png";
    if (fs.existsSync(beforeSrc)) {
      fs.copyFileSync(beforeSrc, path.join(artifactsDir, "admin-contrast-before-light.png"));
    }
  });

  for (const theme of ["light", "dark"] as const) {
    test(`${theme} mode: login page meets contrast`, async ({ page }) => {
      await page.goto("/login");
      await setTheme(page, theme);
      await assertColorContrast(page, "main");
      await page.screenshot({
        path: path.join(artifactsDir, `admin-login-${theme}.png`),
        fullPage: true
      });
    });

    test(`${theme} mode: authenticated admin routes meet contrast`, async ({ page }) => {
      test.setTimeout(120_000);
      await adminLogin(page);
      await setTheme(page, theme);

      const routes = ["/admin", "/admin/blog", "/admin/blog/comments", "/admin/analytics"] as const;
      for (const route of routes) {
        await page.goto(route);
        await page.waitForLoadState("networkidle");
        await waitForThemeSettled(page, theme);
        await assertColorContrast(page, "main");
      }

      await page.goto("/admin");
      await page.waitForLoadState("networkidle");
      await page.screenshot({
        path: path.join(artifactsDir, `admin-contrast-after-${theme}.png`),
        fullPage: true
      });
    });
  }
});