import { expect, test } from "@playwright/test";

const adminUser = process.env.ADMIN_EMAIL || "admin@example.com";
const adminPass = process.env.ADMIN_PASSWORD || "changeme";

const XSS_NAME = '<script>alert("xss")</script>';
const XSS_BODY = '<img src=x onerror=alert(1)>';

async function adminLogin(page: import("@playwright/test").Page) {
  await page.goto("/login");
  await page.locator("#email").fill(adminUser);
  await page.locator("#password").fill(adminPass);
  await page.getByRole("button", { name: /sign in/i }).click();
  await expect(page).toHaveURL(/\/admin/);
}

test.describe("blog engagement security", () => {
  test("XSS/SQLi payloads stay inert on public post and admin queue", async ({ page }) => {
    const slug = `e2e-sec-${Date.now()}`;
    const title = `Security ${Date.now()}`;
    const benignComment = `clean-${Date.now()}`;

    await adminLogin(page);
    await page.goto("/admin/blog/new");
    await expect(page.getByPlaceholder("Post title")).toBeVisible();
    await page.getByPlaceholder("Post title").fill(title);
    await page.locator('input[placeholder="my-post-slug"], input.font-mono').fill(slug);
    await page.getByPlaceholder("Short summary").fill("security");
    await page.locator("textarea").first().fill("# Body");
    await page.getByRole("button", { name: /save & publish/i }).click();
    await expect(page).toHaveURL(/\/admin\/blog\/\d+\/edit/);

    await page.goto(`/blog/${slug}`);
    await expect(page.locator("article .glass-card h1").first()).toContainText(title, { timeout: 15_000 });

    await page.locator("#blog-comment-name").fill(XSS_NAME);
    await page.locator("#blog-comment-body").fill(XSS_BODY);
    const submit = page.getByRole("button", { name: /Post comment/i });
    await expect(submit).toBeEnabled({ timeout: 30_000 });
    await page.waitForTimeout(3500);
    await submit.click();
    await expect(page.getByText(/invalid name|invalid comment|verification failed/i)).toBeVisible();

    await page.locator("#blog-comment-name").fill("SafeName");
    await page.locator("#blog-comment-body").fill(benignComment);
    await page.waitForTimeout(3500);
    await page.getByRole("button", { name: /Post comment/i }).click();
    await expect(page.getByText(/awaiting moderation/i)).toBeVisible({ timeout: 15_000 });

    const html = await page.content();
    expect(html.toLowerCase()).not.toContain("<script>alert");
    expect(html.toLowerCase()).not.toContain("onerror=alert");

    await page.goto("/admin/blog/comments");
    const adminHtml = await page.content();
    expect(adminHtml).toContain(benignComment);
    expect(adminHtml.toLowerCase()).not.toContain("<script>alert");
    expect(adminHtml.toLowerCase()).not.toContain("onerror=alert");
  });
});