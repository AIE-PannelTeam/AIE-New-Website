import { expect, test } from "@playwright/test";
import { ENABLED } from "../../src/lib/site";

// Results page is switched off for now (ENABLED.results in src/lib/site.ts); these run again when it is back.
test.skip(!ENABLED.results, "Results page switched off");

/** Real build, nothing published yet: no exams, no toppers; the three built-in reviews. */
test.describe("Results", () => {
  test("SEO title; AIE exams only, no university or board links", async ({ page, request }) => {
    await page.goto("/results");
    await expect(page).toHaveTitle("AIE Exam Results and Toppers | Ahmed's Institute");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Results, without the hunting.");
    await expect(page.getByText("No exam results announced yet.")).toBeVisible();
    expect(await page.content()).not.toMatch(/Osmania|JNTU|SBTET|TG BIE|BSE Telangana/i);
    expect((await request.get("/api/results/boards")).status()).toBe(404);
    expect((await request.get("/api/results/exams")).status()).toBe(200);
  });

  test("toppers wait with empty places; reviews are read here, with no link to Google", async ({ page }) => {
    await page.goto("/results");
    await expect(page.getByRole("heading", { name: "AIE toppers" })).toBeVisible();
    // until the office publishes a topper the podium waits with 3 empty places; after that, real names
    const published = await page.getByRole("list", { name: / toppers$/ }).count();
    if (!published) await expect(page.getByText("To be announced")).toHaveCount(3);
    await expect(page.getByRole("heading", { name: "What students say on Google" })).toBeVisible();
    await expect(page.locator("ul:not([inert]) > li blockquote")).toHaveCount(3);
    await expect(page.getByText("The best institution in this area and well qualified staff at low fee").first()).toBeAttached();
    await expect(page.locator("ul:not([inert])").getByLabel("Rated 5 out of 5")).toHaveCount(3);
    const left = (sel: string) => page.locator(sel).first().evaluate((e) => Math.round(e.getBoundingClientRect().left));
    expect(await left("figure")).toBe(await left("#reviews-title")); // first card lines up with the heading
    await expect(page.locator('main a[href*="google"], main a[target="_blank"]')).toHaveCount(0);
  });

  test("reviews move on their own, stop with Pause, and loop without an empty end", async ({ page }) => {
    await page.goto("/results");
    test.skip(!(await page.evaluate(() => document.documentElement.dataset.motion === "full")), "needs full motion");
    const row = page.getByRole("group", { name: "Student reviews" });
    const at = () => row.evaluate((e) => e.scrollLeft);
    await row.scrollIntoViewIfNeeded();
    const start = await at();
    await expect.poll(at).toBeGreaterThan(start + 30);
    // put it just before the end of the first set: it must wrap back, with cards still filling the screen
    const end = await row.evaluate((e) => {
      const first = e.firstElementChild as HTMLElement;
      e.scrollLeft = first.offsetLeft + first.offsetWidth - 10;
      return e.scrollLeft;
    });
    await expect.poll(at).toBeLessThan(end - 200);
    expect(await row.evaluate((e) => e.scrollWidth - e.clientWidth)).toBeGreaterThan(end);
    await page.getByRole("button", { name: /^Pause/ }).click();
    const stopped = await at();
    await page.waitForTimeout(600);
    expect(Math.abs((await at()) - stopped)).toBeLessThan(2);
  });

  test("the ID alone never shows marks: step 2 asks for date of birth + last 4 digits", async ({ page }) => {
    await page.goto("/results");
    await page.getByLabel("AIE student ID or hall ticket number").fill("AIE-2026-001");
    await page.getByRole("button", { name: "Show my result" }).click();
    await expect(page.getByLabel("Date of birth")).toBeFocused();
    await expect(page.getByLabel("Last 4 digits of your registered mobile")).toBeVisible();
    await expect(page.locator("table")).toHaveCount(0);
    // empty details: checked in the browser, nothing sent
    await page.getByRole("button", { name: "Show my result" }).click();
    await expect(page.getByText("Enter your date of birth.")).toBeVisible();
    await expect(page).toHaveURL(/\/results$/);
  });

  test("lookup API: ID only is rejected, never cached", async ({ request }) => {
    const res = await request.post("/api/results/lookup", { data: { id: "AIE-2026-001" } });
    expect(res.status()).toBe(422);
    expect(res.headers()["cache-control"]).toContain("no-store");
    expect(await res.json()).toMatchObject({ status: "invalid" });
  });

  test("no horizontal scroll", async ({ page }) => {
    await page.goto("/results");
    const vw = page.viewportSize()!.width;
    expect(await page.evaluate(() => [window.innerWidth, document.documentElement.scrollWidth])).toEqual([vw, vw]);
  });
});

test.describe("Results: without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("the exam board, toppers and search label are in the HTML", async ({ page }) => {
    await page.goto("/results");
    await expect(page.getByText("No exam results announced yet.")).toBeVisible();
    await expect(page.getByRole("heading", { name: "AIE toppers" })).toBeVisible();
    await expect(page.getByLabel("AIE student ID or hall ticket number")).toBeVisible();
  });
});
