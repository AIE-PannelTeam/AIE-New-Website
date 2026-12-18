import { expect, test } from "@playwright/test";

/** Real build, whatever the office has published (none, samples or real albums). */
test.describe("Events", () => {
  test("SEO title, heading, posters; albums or an honest empty state", async ({ page }) => {
    await page.goto("/events");
    await expect(page).toHaveTitle("Events at AIE: Workshops, Seminars and Celebrations | Hyderabad");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Moments from AIE.");
    await expect(page.getByRole("button", { name: /register/i })).toHaveCount(0);
    const deck = page.getByRole("list", { name: "Kinds of events" });
    expect(await deck.getByRole("listitem").count()).toBeGreaterThanOrEqual(7);
    const albums = page.getByRole("link", { name: /Open album/ });
    if ((await albums.count()) === 0) {
      await expect(page.getByText("No event photos yet.")).toBeVisible();
      await expect(deck.getByRole("button")).toHaveCount(0); // nothing to filter yet
      await expect(page.getByRole("link", { name: "See campus life" })).toHaveAttribute("href", "/campus");
    } else {
      await expect(albums.first()).toHaveAttribute("href", /^\/events\/[a-z0-9-]+$/);
    }
  });

  test("unknown album is 404", async ({ request }) => {
    expect((await request.get("/events/not-an-event")).status()).toBe(404);
  });

  test("no horizontal scroll", async ({ page }) => {
    await page.goto("/events");
    const vw = page.viewportSize()!.width;
    expect(await page.evaluate(() => [window.innerWidth, document.documentElement.scrollWidth])).toEqual([vw, vw]);
  });
});
