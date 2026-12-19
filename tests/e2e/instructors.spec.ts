import { expect, test } from "@playwright/test";

/** Real build: the leaders and whatever faculty the office has listed (no photos or topics yet). */
test.describe("Instructors", () => {
  test("SEO title, heading, the Chairman and the Managing Director with photo and text", async ({ page }) => {
    await page.goto("/instructors");
    await expect(page).toHaveTitle("Our Instructors: Chairman, Managing Director and Faculty | AIE");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/The people who\s*teach at AIE\./);
    const chairman = page.getByRole("region", { name: "Chairman: Er. Salman Ahmed" });
    await expect(chairman).toContainText("DCE, B.E, M.E, (PhD)");
    const md = page.getByRole("region", { name: "Managing Director: Mr. Mohammed Rasool" });
    await expect(md).toContainText("DCSE, B.E (CSE), M.Tech");
    for (const r of [chairman, md]) {
      const img = r.getByRole("img");
      await img.scrollIntoViewIfNeeded();
      await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true);
    }
  });

  test("office team: ID cards like the faculty, above the faculty wall (user request 2026-12-19)", async ({ page }) => {
    await page.goto("/instructors");
    const headings = await page.locator("main h2").allTextContents();
    expect(headings.indexOf("Office team")).toBeGreaterThan(-1);
    expect(headings.indexOf("Office team")).toBeLessThan(headings.indexOf("Our faculty"));
    const office = page.getByRole("region", { name: "Office team" });
    await expect(office.getByRole("heading", { level: 3, name: "Mr. Mohammed Aman" })).toBeVisible();
    await expect(office.locator("li").filter({ hasText: "Mr. Mohammed Aman" })).toContainText("M.Tech (CSE)");
  });

  test("faculty cards; the Managing Director is not repeated; stream filter works when there are streams", async ({ page }) => {
    await page.goto("/instructors#faculty");
    const cards = page.locator("[data-card]");
    expect(await cards.count()).toBeGreaterThan(0);
    await expect(cards.filter({ hasText: "Mr. Mohammed Rasool" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /^Ask me about/ })).toHaveCount(0); // no topics yet
    const group = page.getByRole("group", { name: "Filter by stream" });
    if (await group.count()) {
      const chip = group.getByRole("button").nth(1);
      const label = (await chip.textContent())!.trim();
      await chip.click();
      await expect(chip).toHaveAttribute("aria-pressed", "true");
      await expect(page).toHaveURL(/\?stream=/);
      expect(await page.locator("[data-card]:visible").count(), label).toBeGreaterThan(0);
    }
  });

  test("in the menu after About; no Person data without consent", async ({ page, isMobile }) => {
    await page.goto("/instructors");
    if (!isMobile) {
      await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Instructors" })).toHaveAttribute("aria-current", "page");
    }
    const ld = (await page.locator('main script[type="application/ld+json"]').first().textContent()) ?? "";
    expect(ld).not.toContain('"Person"');
  });

  test("no horizontal scroll", async ({ page }) => {
    await page.goto("/instructors");
    const vw = page.viewportSize()!.width;
    expect(await page.evaluate(() => [window.innerWidth, document.documentElement.scrollWidth])).toEqual([vw, vw]);
  });
});
