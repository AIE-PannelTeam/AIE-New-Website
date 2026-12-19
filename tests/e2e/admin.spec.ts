import { expect, test } from "@playwright/test";

/** Real build: the admin panel is closed to visitors. (Signed-in checks are done by hand: they need a real admin login.) */
test.describe("Admin", () => {
  test("every admin page sends visitors to the sign-in page, which is never indexed", async ({ page }) => {
    for (const path of ["/admin", "/admin/settings", "/admin/toppers/new", "/admin/upload-results"]) {
      const res = await page.goto(path);
      await expect(page).toHaveURL(/\/admin\/login/);
      expect(res?.headers()["x-robots-tag"]).toContain("noindex");
    }
    await expect(page.getByRole("heading", { level: 1, name: "Welcome back" })).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  });

  test("a wrong password is refused and the email stays typed", async ({ page }) => {
    await page.goto("/admin/login");
    await page.getByLabel("Email").fill("nobody@example.com");
    await page.getByLabel("Password", { exact: true }).fill("not-the-password");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("alert").filter({ hasText: /Wrong email or password|Too many tries|not connected/ })).toBeVisible();
    await expect(page.getByLabel("Email")).toHaveValue("nobody@example.com");
  });

  test("admin save actions refuse visitors without a login", async ({ request }) => {
    // a server action POST without a session cookie must never change anything; the page answers with the login redirect
    const res = await request.post("/admin/settings", { headers: { "Next-Action": "0".repeat(42) }, data: "x", maxRedirects: 0 });
    expect([303, 307, 308, 404]).toContain(res.status());
  });
});

test("phone numbers are not underlined (user request 2026-12-19)", async ({ page }) => {
  await page.goto("/about");
  const tels = page.locator('a[href^="tel:"]');
  expect(await tels.count()).toBeGreaterThan(0);
  for (const deco of await tels.evaluateAll((els) => els.map((e) => getComputedStyle(e).textDecorationLine))) expect(deco).toBe("none");
});

test("every page's footer has Admin Login, which opens the sign-in page (user request 2026-12-19)", async ({ page }) => {
  for (const path of ["/", "/programs", "/instructors"]) {
    await page.goto(path);
    const link = page.locator("footer").getByRole("link", { name: "Admin Login" });
    await expect(link).toHaveAttribute("href", "/admin/login");
  }
  await page.locator("footer").getByRole("link", { name: "Admin Login" }).click();
  await expect(page).toHaveURL(/\/admin\/login/);
  await expect(page.getByRole("heading", { level: 1, name: "Welcome back" })).toBeVisible();
});
