import { expect, test, type Page } from "@playwright/test";

/**
 * Real build, whatever the office has published. With nothing yet: the design's frames with scene
 * names and nothing pretending to be a photo. With photos (samples or real): the same structure.
 */
const hasMedia = async (page: Page) => (await page.locator("main img").count()) > 0;
const motionFull = (page: Page) => page.evaluate(() => document.documentElement.dataset.motion === "full");
const dayProgress = (page: Page) =>
  page.evaluate(() => Number(document.querySelector<HTMLElement>("[data-sky]")!.closest<HTMLElement>("[style*='--p']")?.style.getPropertyValue("--p") ?? -1));
const stageSection = (page: Page) => page.getByRole("region", { name: "A day in train windows" });

test.describe("Campus", () => {
  test("SEO, heading, six windows, four day stops, moments; no photos claimed when there are none", async ({ page, request }) => {
    await page.goto("/campus");
    await expect(page).toHaveTitle("Campus Life, Labs and Events | AIE Hyderabad");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("A day at AIE");
    expect(await stageSection(page).locator("ul > li").count()).toBeGreaterThanOrEqual(6);
    await expect(stageSection(page).locator("ol > li")).toHaveCount(4);
    if (!(await hasMedia(page))) {
      await expect(page.locator("[data-tile]")).toHaveCount(5);
      await expect(page.getByText("Photos and videos from the institute are being added.")).toBeVisible();
    } else {
      expect(await page.locator("[data-tile]").count()).toBeGreaterThan(0);
    }
    expect(await (await request.get("/sitemap.xml")).text()).toContain("/campus");
  });

  test("desktop 1440: sizes and places from the design image", async ({ page, isMobile }) => {
    test.skip(isMobile, "desktop layout");
    await page.goto("/campus");
    test.skip(!(await motionFull(page)), "needs full motion");
    const boxes = await stageSection(page)
      .locator("ul > li")
      .evaluateAll((els) => els.slice(0, 4).map((e) => e.getBoundingClientRect()).map((b) => [b.x, b.width, b.height].map(Math.round)));
    const u = boxes[2]![1]! / 440; // windows shrink a little on short screens
    expect(boxes.map((b) => Math.round(b[2]! / u))).toEqual([420, 480, 520, 480]);
    if (await hasMedia(page)) return; // the placeholder grid below is only there without photos
    const tiles = await page.locator("[data-tile]").evaluateAll((els) => els.map((e) => e.getBoundingClientRect()).map((b) => [b.width, b.height].map(Math.round)));
    expect(tiles).toEqual([[420, 280], [260, 280], [340, 134], [340, 134], [256, 280]]);
  });

  test("desktop: the stage sticks, the train moves, and the page still reaches the footer", async ({ page, isMobile }) => {
    test.skip(isMobile, "desktop only");
    await page.goto("/campus");
    test.skip(!(await motionFull(page)), "needs full motion");
    const gate = stageSection(page).locator("ul > li").first();
    const x0 = (await gate.boundingBox())!.x;
    await page.mouse.move(700, 500);
    await page.mouse.wheel(0, 800);
    await expect.poll(async () => (await gate.boundingBox())!.x).toBeLessThan(x0 - 200);
    const top = (await stageSection(page).boundingBox())!.y;
    await page.mouse.wheel(0, 200);
    await expect.poll(async () => Math.round((await stageSection(page).boundingBox())!.y)).toBe(Math.round(top)); // stuck
    for (let i = 0; i < 12; i++) await page.mouse.wheel(0, 600);
    await expect(page.getByRole("contentinfo")).toBeInViewport();
    await expect.poll(() => dayProgress(page)).toBe(1);
  });

  test("phones: windows are a native swipe row and the day line follows", async ({ page, isMobile }) => {
    test.skip(!isMobile, "phones only");
    await page.goto("/campus");
    const row = stageSection(page).locator("div").first();
    expect(await row.evaluate((e) => getComputedStyle(e).overflowX)).toBe("auto");
    await expect.poll(() => dayProgress(page)).toBeLessThan(0.05);
    await row.evaluate((e) => e.scrollTo({ left: e.scrollWidth, behavior: "instant" }));
    await expect.poll(() => dayProgress(page)).toBeGreaterThan(0.95);
    expect(await stageSection(page).evaluate((e) => getComputedStyle(e).position)).toBe("relative");
  });

  test("filters: Events shows 3, Labs says it is empty (no photos yet)", async ({ page }) => {
    await page.goto("/campus");
    test.skip(await hasMedia(page), "with photos the counts are the office's; the test-data build checks filtering");
    await page.getByRole("button", { name: "Events", exact: true }).click();
    await expect(page.getByRole("button", { name: "Events", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("[data-tile]:visible")).toHaveCount(3);
    await page.getByRole("button", { name: "Labs", exact: true }).click();
    await expect(page.locator("[data-tile]:visible")).toHaveCount(0);
    await expect(page.getByText("Nothing here yet. Try another filter.")).toBeVisible();
    await page.getByRole("button", { name: "All", exact: true }).click();
    await expect(page.locator("[data-tile]:visible")).toHaveCount(5);
  });

  test("no horizontal scroll", async ({ page }) => {
    await page.goto("/campus");
    const vw = page.viewportSize()!.width;
    expect(await page.evaluate(() => [window.innerWidth, document.documentElement.scrollWidth])).toEqual([vw, vw]);
  });
});

test.describe("Campus: reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });
  test("nothing sticks and every window is on the page", async ({ page, isMobile }) => {
    test.skip(isMobile, "desktop layout");
    await page.goto("/campus");
    expect(await stageSection(page).evaluate((e) => getComputedStyle(e).position)).toBe("relative");
    const rights = await stageSection(page).locator("ul > li").evaluateAll((els) => els.map((e) => e.getBoundingClientRect().right));
    expect(Math.max(...rights)).toBeLessThanOrEqual(page.viewportSize()!.width);
  });
});
