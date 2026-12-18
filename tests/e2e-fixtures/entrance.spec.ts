import { expect, test } from "@playwright/test";
import { ENABLED } from "../../src/lib/site";

// Entrance page is switched off for now (ENABLED.entrance in src/lib/site.ts); these run again when it is back.
test.skip(!ENABLED.entrance, "Entrance page switched off");

/** Test data: EAPCET date ~40 days ahead + fee + priorities, ECET date passed, POLYCET no date. */
test.describe("Entrance: date states and priorities (test data)", () => {
  test("future date: live countdown with the year", async ({ page }) => {
    await page.goto("/entrance/eapcet");
    const timer = page.getByRole("timer", { name: "Time left until TG EAPCET" });
    await expect(timer).toBeVisible();
    await expect(timer).toContainText(/Days/i);
    await expect(page.getByText(/Countdown to TG EAPCET 20\d\d · date set by AIE office/)).toBeVisible();
    const days = Number((await page.locator("p.visually-hidden", { hasText: "days," }).textContent())?.match(/^(\d+)/)?.[1]);
    expect(days).toBeGreaterThanOrEqual(39);
    expect(days).toBeLessThanOrEqual(40);
  });

  test("past date: exam completed + counselling link", async ({ page }) => {
    await page.goto("/entrance/ecet");
    await expect(page.getByText("Exam completed. Counselling help is open.")).toBeVisible();
    await expect(page.getByRole("link", { name: /Get counselling help/ })).toHaveAttribute("href", "/careers");
  });

  test("no date: to be announced", async ({ page }) => {
    await page.goto("/entrance/polycet");
    await expect(page.getByText("Exam date to be announced")).toBeVisible();
  });

  test("fee and batch line come from the data", async ({ page }) => {
    await page.goto("/entrance/eapcet");
    await expect(page.getByRole("heading", { name: /Full course ₹ 12,345/ })).toBeVisible();
    await expect(page.getByText(/batches · Test Branch · 6 pm/)).toBeVisible();
  });

  test("priorities: biggest first, with FIRST / NEXT / LATER badges; sub-topics open", async ({ page }) => {
    await page.goto("/entrance/eapcet");
    const tiles = page.locator("[data-tile]");
    await expect(tiles).toHaveCount(3);
    await expect(tiles.nth(0)).toContainText("Test Chapter High");
    await expect(tiles.nth(0)).toContainText("FIRST");
    await expect(tiles.nth(1)).toContainText("NEXT");
    await expect(tiles.nth(2)).toContainText("LATER");
    await page.getByRole("button", { name: /Test Chapter High/ }).click();
    await expect(page.getByText("Test sub-topic 1")).toBeVisible();
    await expect(page.getByRole("link", { name: "Notes" })).toHaveAttribute("href", "/test-notes");
    await page.getByRole("radio", { name: "Physics" }).click();
    await expect(tiles).toHaveCount(1);
    await expect(page.getByRole("radio", { name: "Chemistry" })).toBeVisible();
    await page.getByRole("radio", { name: "Chemistry" }).click();
    await expect(page.getByText("Chemistry chapters are coming soon.")).toBeVisible();
  });

  test.describe("reduced motion", () => {
    test.use({ reducedMotion: "reduce" });
    test("countdown changes without flip animation", async ({ page }) => {
      await page.goto("/entrance/eapcet");
      await expect(page.locator("html")).toHaveAttribute("data-motion", "reduced");
      const secs = page.getByRole("timer").locator("> div").nth(3);
      const before = await secs.textContent();
      await expect(secs).not.toHaveText(before ?? "", { timeout: 3000 });
      await expect(page.locator("[class*='flapTop']")).toHaveCount(0);
    });
  });
});
