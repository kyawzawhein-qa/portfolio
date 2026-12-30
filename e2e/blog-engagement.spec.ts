import { expect, test } from "@playwright/test";

const adminUser = process.env.ADMIN_EMAIL || "admin@example.com";
const adminPass = process.env.ADMIN_PASSWORD || "changeme";

async function adminLogin(page: import("@playwright/test").Page) {
  await page.goto("/login");
  await page.locator("#email").fill(adminUser);
  await page.locator("#password").fill(adminPass);
  await page.getByRole("button", { name: /sign in/i }).click();
  await expect(page).toHaveURL(/\/admin/);
}

test.describe("blog engagement", () => {
  test("reactions, comment moderation, and admin gating", async ({ page }) => {
    const slug = `e2e-engage-${Date.now()}`;
    const title = `Engagement ${Date.now()}`;
    const commentText = `E2E comment ${Date.now()}`;

    await adminLogin(page);
    await page.goto("/admin/blog/new");
    await page.getByPlaceholder("Post title").fill(title);
    await page.locator('input[placeholder="my-post-slug"], input.font-mono').fill(slug);
    await page.getByPlaceholder("Short summary").fill("Engagement regression");
    await page.locator("textarea").first().fill(`# ${title}\n\nBody`);
    await page.getByRole("button", { name: /save & publish/i }).click();
    await expect(page).toHaveURL(/\/admin\/blog\/\d+\/edit/);

    await page.goto(`/blog/${slug}`);
    await expect(page.locator("article .glass-card h1").first()).toContainText(title);

    const heart = page.getByRole("button", { name: /Love,\s*0 reactions/ });
    await heart.click();
    await expect(page.getByRole("button", { name: /Love,\s*1 reactions/ })).toBeVisible();

    await expect(page.getByRole("link", { name: "Share on LinkedIn" })).toBeVisible();
    await expect(page.getByRole("button", { name: /Copy link/ })).toBeVisible();

    await page.locator("#blog-comment-name").fill("Playwright");
    await page.locator("#blog-comment-body").fill(commentText);

    const submit = page.getByRole("button", { name: /Post comment/i });
    await expect(submit).toBeEnabled({ timeout: 30_000 });
    await page.waitForTimeout(3500);
    await submit.click();
    await expect(page.getByText(/awaiting moderation/i)).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(commentText)).toHaveCount(0);

    await page.goto("/admin/blog/comments");
    await expect(page.getByText(commentText)).toBeVisible();
    await page.getByRole("button", { name: "Approve" }).first().click();

    await page.goto(`/blog/${slug}`);
    await expect(page.getByText(commentText)).toBeVisible({ timeout: 10_000 });
  });

  test("moderation page requires login", async ({ page }) => {
    await page.goto("/admin/blog/comments");
    await expect(page).toHaveURL(/\/login/);
  });
});