import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import fs from "node:fs";
import path from "node:path";

import { getPlaywrightAdminPassword, loginAsAdmin } from "./helpers/admin-login";

const artifactsDir = "/opt/cursor/artifacts";

async function setTheme(page: import("@playwright/test").Page, theme: "light" | "dark") {
  await page.evaluate((mode) => {
    document.documentElement.classList.toggle("dark", mode === "dark");
    window.localStorage.setItem("theme", mode);
  }, theme);
}

async function assertColorContrast(page: import("@playwright/test").Page, scope: string) {
  const results = await new AxeBuilder({ page }).include(scope).withRules(["color-contrast"]).analyze();
  expect(
    results.violations,
    results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length} nodes)`).join("\n")
  ).toEqual([]);
}

test.describe("admin color contrast", () => {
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
      await loginAsAdmin(page);
      await setTheme(page, theme);

      const routes = [
        "/admin",
        "/admin/blog",
        "/admin/blog/comments",
        "/admin/analytics",
        "/admin/security"
      ] as const;
      for (const route of routes) {
        await page.goto(route);
        await page.waitForLoadState("networkidle");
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