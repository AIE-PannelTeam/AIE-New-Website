import { expect, test } from "@playwright/test";

/** Real build: the About page is about the institute (its own words); the people are on /instructors. */
test.describe("About AIE", () => {
  test("SEO title, promise, who we are, mission and vision", async ({ page }) => {
    await page.goto("/about");
    await expect(page).toHaveTitle("About Ahmed's Institute of Excellence | Hyderabad");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Since 2015, one promise:\s*move up\./);
    await expect(page.getByRole("heading", { name: "Who we are" })).toBeVisible();
    await expect(page.getByText(/Since 2015, AIE has guided the careers/)).toBeVisible();
    await expect(page.getByRole("heading", { name: "Our mission" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Our vision" })).toBeVisible();
    // the leaders and the faculty are not here any more
    await expect(page.getByRole("region", { name: /^Chairman:/ })).toHaveCount(0);
    await expect(page.locator("[data-card]")).toHaveCount(0);
  });

  test("how we teach, what we teach, and the way to the instructors", async ({ page }) => {
    await page.goto("/about");
    const how = page.getByRole("region", { name: "How we teach" });
    await expect(how.getByRole("listitem")).toHaveCount(4);
    await expect(how).toContainText("Weekly tests and quizzes");
    const what = page.getByRole("region", { name: "What we teach" });
    expect(await what.getByRole("link").count()).toBeGreaterThanOrEqual(4);
    await expect(page.getByRole("link", { name: "Meet our instructors" })).toHaveAttribute("href", "/instructors");
    await expect(page.getByRole("link", { name: "Visit a branch" })).toHaveAttribute("href", "/admission#visit");
    const ld = await page.locator('main script[type="application/ld+json"]').first().textContent();
    expect(ld).toContain("EducationalOrganization");
    expect(ld).not.toContain('"Person"');
  });

  test("no horizontal scroll", async ({ page }) => {
    await page.goto("/about");
    const vw = page.viewportSize()!.width;
    expect(await page.evaluate(() => [window.innerWidth, document.documentElement.scrollWidth])).toEqual([vw, vw]);
  });
});
