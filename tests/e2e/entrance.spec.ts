import { expect, test } from "@playwright/test";
import { ENABLED } from "../../src/lib/site";

// Entrance page is switched off for now (ENABLED.entrance in src/lib/site.ts); these run again when it is back.
test.skip(!ENABLED.entrance, "Entrance page switched off");

/**
 * Real build, before the office enters dates, fees or priorities:
 * every exam is "to be announced", fee on request, tiles have no ranking.
 */
test.describe("Entrance (no dates, fees or priorities yet)", () => {
  test("SEO title, per-exam URL and ?exam= redirect", async ({ page }) => {
    await page.goto("/entrance");
    await expect(page).toHaveTitle("TG EAPCET, ECET and POLYCET Coaching in Hyderabad | AIE");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Every day counts.");
    await page.goto("/entrance?exam=ecet");
    await expect(page).toHaveURL(/\/entrance\/ecet/);
    await expect(page).toHaveTitle("TG ECET Coaching in Hyderabad | AIE");
    expect((await page.request.get("/entrance/neet")).status()).toBe(404);
  });

  test("no date: 'to be announced' instead of a countdown, and no made-up fee", async ({ page }) => {
    await page.goto("/entrance");
    await expect(page.getByText("Exam date to be announced")).toBeVisible();
    await expect(page.getByRole("timer")).toHaveCount(0);
    await expect(page.getByRole("heading", { name: /Book a demo class/ })).toBeVisible();
    await expect(page.getByText(/₹\s*\d/)).toHaveCount(0);
  });

  test("the |adj A| question can be solved without login: 4 is correct", async ({ page }) => {
    await page.goto("/entrance");
    const options = page.getByRole("group", { name: "Answer options" }).getByRole("button");
    await expect(options).toHaveCount(4);
    for (const o of await options.all()) await expect(o).not.toHaveAttribute("data-state");
    await options.nth(1).click();
    await expect(options.nth(1)).toHaveAttribute("data-state", "right");
    await expect(options.nth(1)).toContainText("Correct");
    await expect(page.getByText(/^Solution:/)).toBeVisible();
  });

  test("wrong twice: hint first, then the answer is shown", async ({ page }) => {
    await page.goto("/entrance");
    const options = page.getByRole("group", { name: "Answer options" }).getByRole("button");
    await options.nth(0).click();
    await expect(page.getByText(/^Hint:/)).toBeVisible();
    await options.nth(2).click();
    await expect(options.nth(1)).toHaveAttribute("data-state", "right");
    await expect(page.getByText("Not quite. The answer is B.")).toBeAttached();
  });

  test("heat map: equal tiles, no FIRST/NEXT/LATER badge while priority is empty", async ({ page }) => {
    await page.goto("/entrance");
    await expect(page.getByRole("button", { name: "Integration" })).toBeVisible();
    await expect(page.getByText(/^(FIRST|NEXT|LATER)$/)).toHaveCount(0);
    await page.getByRole("button", { name: "Integration" }).click();
    await expect(page.getByRole("button", { name: "Integration" })).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: "Integration" })).toHaveAttribute("aria-expanded", "false");
  });

  test("switching exam changes the URL without a reload and keeps the scroll", async ({ page }) => {
    await page.goto("/entrance");
    await page.evaluate(() => ((window as unknown as { __marker: boolean }).__marker = true));
    await page.getByRole("radio", { name: "POLYCET" }).click();
    await expect(page).toHaveURL(/\/entrance\/polycet$/);
    await expect(page.getByText("Practice paper coming soon")).toBeVisible();
    await expect(page).toHaveTitle("POLYCET Coaching in Hyderabad | AIE");
    expect(await page.evaluate(() => (window as unknown as { __marker?: boolean }).__marker)).toBe(true);
    await page.goBack();
    await expect(page.getByRole("radio", { name: "TG EAPCET" })).toHaveAttribute("aria-checked", "true");
  });

  test("Book a demo opens the enquiry form with the exam filled in", async ({ page }) => {
    await page.goto("/entrance/ecet");
    await page.getByRole("button", { name: "Book a demo" }).click();
    const dialog = page.getByRole("dialog", { name: "Book a demo · TG ECET" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText(/Exam: TG ECET/)).toBeVisible();
  });

  test("no horizontal scroll", async ({ page }) => {
    await page.goto("/entrance");
    const vw = page.viewportSize()!.width;
    expect(await page.evaluate(() => [window.innerWidth, document.documentElement.scrollWidth])).toEqual([vw, vw]);
  });
});

test.describe("Entrance: without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("question, chapters and track are in the HTML", async ({ page }) => {
    await page.goto("/entrance");
    await expect(page.getByText("Today's DPP · Free · No login")).toBeVisible();
    await expect(page.getByText("Integration")).toBeVisible();
    await expect(page.getByText("Counselling", { exact: true })).toBeVisible();
  });
});
