import { expect, test } from "@playwright/test";

/** Test data: Test Workshop (7 photos, 2026), Test Seminar (no photos, 2026), Test Fest (4 photos + 1 video, 2025). */
test.describe("Events (test data)", () => {
  test("album cards newest first, with date, type and photo count", async ({ page }) => {
    await page.goto("/events");
    const cards = page.locator("[data-album] a");
    await expect(cards).toHaveCount(3);
    await expect(cards.nth(0)).toContainText("Test Workshop");
    await expect(cards.nth(0)).toContainText("14–16 Nov 2026");
    await expect(cards.nth(0)).toContainText("7 photos");
    await expect(cards.nth(1)).toContainText("Photos coming soon");
    await expect(cards.nth(2)).toContainText("Test Fest");
    await expect(cards.nth(2)).toContainText("4 photos · 1 video");
  });

  test("posters filter by type, and year; a poster without albums is not a button; ?type= deep link", async ({ page }) => {
    await page.goto("/events");
    await expect(page.getByRole("button", { name: /^Sports/ })).toHaveCount(0);
    const poster = page.getByRole("button", { name: /^Celebrations/ });
    await poster.click();
    await expect(poster).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("heading", { level: 2, name: "Celebrations" })).toBeInViewport();
    await expect(page.locator("[data-album]:visible")).toHaveCount(1);
    await expect(page).toHaveURL(/\?type=celebration/);
    await page.getByRole("button", { name: "Show all events" }).click();
    await page.getByLabel("Year").selectOption("2026");
    await expect(page.locator("[data-album]:visible")).toHaveCount(2);
    await page.getByRole("button", { name: /^Celebrations/ }).click();
    await expect(page.getByText("Nothing here for 2026. Try another year.")).toBeVisible();
    await page.goto("/events?type=workshop");
    await expect(page.locator("[data-album]:visible")).toHaveCount(1);
  });

  test("the line fills and every album has arrived by the end of the page", async ({ page }) => {
    await page.goto("/events");
    test.skip(!(await page.evaluate(() => document.documentElement.dataset.motion === "full")), "needs full motion");
    const fill = () => page.locator("ol").evaluate((e) => Number(getComputedStyle(e).getPropertyValue("--fill")));
    expect(await fill()).toBeLessThan(0.5);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect.poll(fill).toBe(1);
    await expect(page.locator("[data-anim='pending']")).toHaveCount(0);
    await expect(page.locator("[data-album][data-on]")).toHaveCount(3);
  });

  test("poster drawings stop by themselves", async ({ page }) => {
    await page.goto("/events");
    test.skip(!(await page.evaluate(() => document.documentElement.dataset.motion === "full")), "needs full motion");
    const deck = page.getByRole("list", { name: "Kinds of events" });
    await expect(deck).toHaveAttribute("data-play", "");
    await expect(deck).not.toHaveAttribute("data-play", "", { timeout: 8000 });
  });

  test("album page: photos open the viewer; arrows, count, Esc returns focus", async ({ page }) => {
    await page.goto("/events");
    await page.getByRole("link", { name: /Test Workshop/ }).click();
    await expect(page).toHaveURL(/\/events\/test-workshop$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Test Workshop");
    await expect(page.getByText("Test summary of the workshop.")).toBeVisible();
    const tiles = page.getByRole("button", { name: /^Test Workshop: photo \d of 7$/ });
    await expect(tiles).toHaveCount(7);
    await tiles.nth(1).click();
    const viewer = page.getByRole("dialog", { name: "Test Workshop photos" });
    await expect(viewer).toBeVisible();
    await expect(viewer.getByText("2 / 7")).toBeVisible();
    await expect(page).toHaveURL(/\?photo=2/);
    await page.keyboard.press("ArrowRight");
    await expect(viewer.getByText("3 / 7")).toBeVisible();
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    await expect(viewer.getByText("1 / 7")).toBeVisible();
    await page.keyboard.press("ArrowLeft");
    await expect(viewer.getByText("7 / 7")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(viewer).toHaveCount(0);
    await expect(page).toHaveURL(/\/events\/test-workshop$/);
    await expect(tiles.nth(6)).toBeFocused();
  });

  test("?photo= opens that photo directly", async ({ page }) => {
    await page.goto("/events/test-fest?photo=3");
    await expect(page.getByRole("dialog", { name: "Test Fest photos" }).getByText("3 / 5")).toBeVisible();
  });

  test("a video tile plays in the viewer", async ({ page }) => {
    await page.goto("/events/test-fest");
    await page.getByRole("button", { name: "Play Test Fest: video 5 of 5" }).click();
    const viewer = page.getByRole("dialog", { name: "Test Fest photos" });
    await expect(viewer.locator("video")).toHaveAttribute("src", "/test-video.mp4");
    await expect(viewer.getByText("5 / 5")).toBeVisible();
  });

  test("album without photos says so; Event data for search engines", async ({ page }) => {
    await page.goto("/events/test-no-photos");
    await expect(page.getByText("Photos coming soon.")).toBeVisible();
    await page.goto("/events/test-workshop");
    const ld = (await page.locator('main script[type="application/ld+json"]').textContent()) ?? "";
    expect(ld).toContain('"@type":"Event"');
    expect(ld).toContain('"startDate":"2026-11-14"');
  });

  test("no horizontal scroll on the wall and the album", async ({ page }) => {
    for (const path of ["/events", "/events/test-workshop"]) {
      await page.goto(path);
      const vw = page.viewportSize()!.width;
      expect(await page.evaluate(() => [window.innerWidth, document.documentElement.scrollWidth]), path).toEqual([vw, vw]);
    }
  });
});
