import { expect, test } from "@playwright/test";

/** Test data: AutoCAD BIM has a 4-week syllabus, tools, eligibility, a dated batch; Civil branch published; step 1 has help. */
test.describe("Skills + Careers (test data)", () => {
  test("syllabus sheet shows weeks, tools, eligibility and next batch", async ({ page }) => {
    await page.goto("/skills/autocad-bim");
    const sheet = page.getByRole("dialog", { name: "AutoCAD BIM" });
    await expect(sheet.locator("ol li")).toHaveCount(4);
    await expect(sheet.getByText("Test topic A · Test topic B")).toBeVisible();
    await expect(sheet.getByText("Test tool")).toBeVisible();
    await expect(sheet.getByText("Test eligibility")).toBeVisible();
    await expect(sheet.getByText(/Test 6 pm · Test Branch/)).toBeVisible();
    await expect(sheet.getByText("Syllabus on request")).toHaveCount(0);
  });

  test("card shows the final-project week; certificate condition line", async ({ page }) => {
    await page.goto("/skills");
    await expect(page.locator('[data-course="autocad-bim"]').getByText("Week 4: Test final project")).toBeAttached();
    await expect(page.locator('[data-course="e-tabs"]').getByText(/Week \d/)).toHaveCount(0);
    await expect(page.getByText("Test certificate condition.")).toBeVisible();
  });

  test("published branch shows its chips; step help and official link", async ({ page, isMobile }) => {
    await page.goto("/careers?branch=civil");
    await expect(page.getByText("Test study").first()).toBeAttached();
    if (isMobile) {
      // on phones the branch opens in a sheet over the page: close it first
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toHaveCount(0);
    }
    await page.getByRole("button", { name: /^Pay fee/ }).click();
    await expect(page.getByText("Test help line for paying the fee.")).toBeVisible();
    await expect(page.getByRole("link", { name: "Official counselling website" })).toHaveAttribute("href", "https://example.org/test-counselling");
  });
});
