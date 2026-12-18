import { expect, test } from "@playwright/test";

test.describe("Careers", () => {
  test("SEO title; CSE selected with the prompt's content in the HTML", async ({ page }) => {
    const html = await (await page.request.get("/careers")).text();
    expect(html).toContain("Data Structures");
    expect(html).toContain("M.Tech (GATE)");
    await page.goto("/careers");
    await expect(page).toHaveTitle("Engineering Branch and EAPCET Counselling Guide | AIE");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Pick a star. See the life behind it.");
  });

  test("every branch opens by keyboard (desktop map) and an empty branch says Guide coming soon", async ({ page, isMobile }) => {
    test.skip(isMobile, "desktop map");
    await page.goto("/careers");
    const civil = page.getByRole("button", { name: "Civil", exact: true });
    await civil.focus();
    await page.keyboard.press("Enter");
    await expect(civil).toHaveAttribute("aria-pressed", "true");
    const panel = page.getByRole("complementary", { name: "Selected branch" });
    await expect(panel.getByRole("heading", { name: "Civil Engineering" })).toBeVisible();
    await expect(panel.getByText("Guide coming soon")).toBeVisible();
    await expect(panel.getByRole("button", { name: "Get 1-to-1 guidance" })).toBeVisible();
    await expect(page).toHaveURL(/\?branch=civil/);
  });

  test("list view and filters", async ({ page, isMobile }) => {
    test.skip(isMobile, "desktop toggle");
    await page.goto("/careers");
    await page.getByRole("button", { name: "View as list" }).click();
    await page.getByRole("radio", { name: "Emerging Tech" }).click();
    const tiles = page.locator("ul[role=list] button[aria-pressed]");
    await expect(tiles).toHaveText([/Artificial Intelligence/, /Data Science/, /Internet of Things/]);
    await page.getByRole("radio", { name: "All Branches" }).click();
    await page.getByRole("searchbox", { name: "Search branches" }).fill("dbms");
    await expect(tiles).toHaveCount(1);
  });

  test("?branch= deep link; on phones the sheet opens", async ({ page, isMobile }) => {
    await page.goto("/careers?branch=ece");
    if (isMobile) {
      await expect(page.getByRole("dialog", { name: "Electronics & Communication" })).toBeVisible();
    } else {
      await expect(page.getByRole("complementary", { name: "Selected branch" }).getByRole("heading", { name: "Electronics & Communication" })).toBeVisible();
    }
  });

  test("steps and documents are remembered after refresh; Reset clears", async ({ page }) => {
    await page.goto("/careers");
    await page.getByRole("button", { name: /^Pay fee/ }).click();
    await expect(page.getByRole("button", { name: /^Pay fee/ })).toHaveAttribute("aria-pressed", "true");
    await page.getByLabel("Aadhaar card").check();
    await expect(page.getByText(/1\s*of 12 packed/i)).toBeVisible();
    await page.reload();
    await expect(page.getByRole("button", { name: /^Pay fee/ })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByLabel("Aadhaar card")).toBeChecked();
    await page.getByRole("button", { name: "Reset", exact: true }).click();
    await expect(page.getByText(/0\s*of 12 packed/i)).toBeVisible();
    await expect(page.getByLabel("Aadhaar card")).not.toBeChecked();
  });

  test("all 12 documents ticked: Bag ready; no file upload anywhere", async ({ page }) => {
    await page.goto("/careers");
    for (const cb of await page.locator("[data-print-area] input[type=checkbox]").all()) await cb.check();
    await expect(page.getByText("Bag ready")).toBeVisible();
    await expect(page.locator("input[type=file]")).toHaveCount(0);
  });

  test("no horizontal scroll", async ({ page }) => {
    await page.goto("/careers");
    const vw = page.viewportSize()!.width;
    // phones widen the layout viewport to fit wide content, so compare with the real screen width
    expect(await page.evaluate(() => [window.innerWidth, document.documentElement.scrollWidth])).toEqual([vw, vw]);
  });
});
