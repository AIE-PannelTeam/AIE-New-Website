import { expect, test } from "@playwright/test";

/** Test data: photos in windows 1-5, 26 moments (the 5th is a video), a title photo. */
test.describe("Campus (test data)", () => {
  test("photo viewer: caption + date, arrow keys, back button closes it and stays on the page", async ({ page }) => {
    await page.goto("/campus");
    const tile = page.getByRole("button", { name: "Test campus photo 2", exact: true }).last();
    await tile.click();
    const viewer = page.getByRole("dialog", { name: "Campus photos and videos" });
    await expect(viewer).toBeVisible();
    await expect(viewer.getByText("2 / 24")).toBeVisible();
    await expect(viewer.getByText("Test caption 2")).toBeVisible();
    await expect(viewer.getByText("14 Nov 2026")).toBeVisible();
    await page.keyboard.press("ArrowRight");
    await expect(viewer.getByText("3 / 24")).toBeVisible();
    await page.keyboard.press("ArrowLeft");
    await expect(viewer.getByText("2 / 24")).toBeVisible();
    await page.goBack();
    await expect(viewer).toHaveCount(0);
    await expect(page).toHaveURL(/\/campus$/);
    await expect(tile).toBeFocused();
  });

  test("Esc closes; opening again works; Back then leaves the page as usual", async ({ page }) => {
    await page.goto("/events");
    await page.goto("/campus");
    const viewer = page.getByRole("dialog", { name: "Campus photos and videos" });
    for (let i = 0; i < 2; i++) {
      await page.getByRole("button", { name: "Test campus photo 3", exact: true }).last().click();
      await expect(viewer).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(viewer).toHaveCount(0);
    }
    await page.goBack();
    await expect(page).toHaveURL(/\/events$/);
  });

  test("Next keeps keyboard focus on the Next button", async ({ page }) => {
    await page.goto("/campus");
    await page.getByRole("button", { name: "Test campus photo 1", exact: true }).last().click();
    const next = page.getByRole("button", { name: "Next photo" });
    await next.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByText("2 / 24")).toBeVisible();
    await expect(next).toBeFocused();
  });

  test("Load more: 24, then all 26", async ({ page }) => {
    await page.goto("/campus");
    await expect(page.locator("[data-tile]:visible")).toHaveCount(24);
    await page.getByRole("button", { name: "Load more" }).click();
    await expect(page.locator("[data-tile]:visible")).toHaveCount(26);
    await expect(page.getByRole("button", { name: "Load more" })).toHaveCount(0);
  });

  test("filter shuffle: the footer never jumps up behind the moving tiles; quick taps end right", async ({ page }) => {
    await page.goto("/campus");
    const gap = () =>
      page.evaluate(() => document.querySelector("footer")!.getBoundingClientRect().top - document.querySelector("#moments ul")!.getBoundingClientRect().bottom);
    const heights = await page.evaluate(async () => {
      const grid = document.querySelector<HTMLElement>("#moments ul")!;
      const chip = (t: string) => [...document.querySelectorAll<HTMLElement>("#moments [aria-pressed]")].find((b) => b.textContent === t)!;
      const seen: number[] = [];
      for (const t of ["Classes", "Labs", "Classes"]) {
        chip(t).click();
        for (let i = 0; i < 4; i++) {
          await new Promise((r) => requestAnimationFrame(r));
          seen.push(grid.offsetHeight);
        }
      }
      return seen;
    });
    expect(Math.min(...heights)).toBeGreaterThan(300);
    await page.waitForTimeout(700);
    await expect(page.locator("[data-tile]:visible")).toHaveCount(8);
    expect(await page.locator("#moments ul").evaluate((e) => e.style.minHeight)).toBe("");
    expect(await gap()).toBeGreaterThan(0);
  });

  test("video: file only requested near the tile; opens with controls", async ({ page }) => {
    const asked: string[] = [];
    page.on("request", (r) => r.url().includes("test-video") && asked.push(r.url()));
    await page.goto("/campus");
    await page.waitForTimeout(500);
    expect(asked).toEqual([]);
    const tile = page.getByRole("button", { name: /Play video, 1:15/ });
    await expect(tile).toBeAttached();
    await tile.scrollIntoViewIfNeeded();
    if (await page.evaluate(() => document.documentElement.dataset.motion === "full")) {
      await expect.poll(() => asked.length).toBeGreaterThan(0);
      expect(await page.locator("[data-tile] video").evaluate((v: HTMLVideoElement) => v.muted)).toBe(true);
    }
    await tile.click();
    await expect(page.getByRole("dialog").locator("video")).toHaveAttribute("controls", "");
  });

  test("desktop keyboard: Tab to a train window brings it into view", async ({ page, isMobile }) => {
    test.skip(isMobile, "desktop only");
    await page.goto("/campus");
    const win5 = page.getByRole("region", { name: "A day in train windows" }).getByRole("button").nth(4);
    await page.getByRole("link", { name: "Skip the train windows" }).focus();
    for (let i = 0; i < 5; i++) await page.keyboard.press("Tab");
    await expect(win5).toBeFocused();
    await expect
      .poll(async () => {
        const b = (await win5.boundingBox())!;
        return b.x >= 0 && b.x + b.width <= 1440;
      })
      .toBe(true);
  });
});
