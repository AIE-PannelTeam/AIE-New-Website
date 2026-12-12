import { expect, test } from "@playwright/test";

/** Real build. Until the office adds subjects, every level offers "Tell us your subject". */
test.describe("Programs (no subjects in the database yet)", () => {
  test("SEO title and heading", async ({ page }) => {
    await page.goto("/programs");
    await expect(page).toHaveTitle("Coaching Programs: School, Inter, Diploma, B.Tech | AIE");
    await expect(page.getByRole("heading", { level: 1, name: "Build your own batch." })).toBeVisible();
  });

  test("a typed subject goes on the ticket with Fee on request, never a made-up fee", async ({ page, isMobile }) => {
    await page.goto("/programs?level=intermediate&stream=mec");
    await page.getByLabel("Tell us your subject").fill("Accountancy");
    await page.getByRole("button", { name: "Add to ticket" }).click();
    await expect(page).toHaveURL(/c=Accountancy/);
    if (isMobile) {
      await expect(page.getByText("1 subject", { exact: true })).toBeVisible();
      await page.getByRole("button", { name: "View ticket" }).click();
    }
    const t = isMobile
      ? page.getByRole("dialog", { name: "Your admission ticket" })
      : page.getByRole("complementary", { name: "Your admission ticket" });
    await expect(t.getByText("Intermediate · MEC")).toBeVisible();
    await expect(t.getByText("Accountancy", { exact: true })).toBeVisible();
    await expect(t.locator("p", { hasText: /^Fee on request$/ })).toBeVisible();
    await expect(t.getByText(/₹\d/)).toHaveCount(0);
  });

  test("no horizontal scroll", async ({ page }) => {
    await page.goto("/programs");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });
});
