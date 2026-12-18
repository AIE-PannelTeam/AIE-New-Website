import { expect, test } from "@playwright/test";

const routeTitle = (page: import("@playwright/test").Page) => page.locator("[data-route-title]");

test.describe("Home: route finder", () => {
  test("all five chips + the MPC / CEC toggle show the right route", async ({ page }) => {
    await page.goto("/");
    const chips = page.getByRole("radiogroup", { name: "Where are you now" });
    await expect(chips.getByRole("radio", { name: "I'm in Diploma" })).toHaveAttribute("aria-checked", "true");
    await expect(routeTitle(page)).toHaveText("Diploma → ECET → B.E");

    const cases: Array<[string, string]> = [
      ["I finished Class 10", "Class 10 → Inter or Diploma"],
      ["I'm in Intermediate", "Inter → EAPCET → B.E"],
      ["I'm doing B.E / B.Tech", "Subjects → Skills → Career"],
      ["I want a job skill", "Skill course → Career"],
    ];
    for (const [chip, title] of cases) {
      await chips.getByRole("radio", { name: chip }).click();
      await expect(routeTitle(page)).toHaveText(title);
    }

    await chips.getByRole("radio", { name: "I'm in Intermediate" }).click();
    await page.getByRole("radio", { name: "CEC", exact: true }).click();
    await expect(routeTitle(page)).toHaveText("Inter → Degree → Career");
    await expect(page).toHaveURL(/stage=intermediate&stream=mec-cec/);
  });

  test("?stage= link opens that route, and the URL wins over localStorage", async ({ page }) => {
    await page.goto("/?stage=be");
    await expect(routeTitle(page)).toHaveText("Subjects → Skills → Career");
    await page.goto("/?stage=skill");
    await expect(routeTitle(page)).toHaveText("Skill course → Career");
    await page.goto("/");
    await expect(routeTitle(page)).toHaveText("Skill course → Career"); // remembered
  });

  test("keyboard: arrow keys move the chip selection", async ({ page }) => {
    await page.goto("/?stage=diploma");
    await page.getByRole("radio", { name: "I'm in Diploma" }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("radio", { name: "I'm doing B.E / B.Tech" })).toBeFocused();
    await expect(routeTitle(page)).toHaveText("Subjects → Skills → Career");
  });

  test("no horizontal scroll", async ({ page }) => {
    await page.goto("/");
    const vw = page.viewportSize()!.width;
    expect(await page.evaluate(() => [window.innerWidth, document.documentElement.scrollWidth])).toEqual([vw, vw]);
  });
});

test.describe("Home: desktop map", () => {
  test.skip(({ viewport }) => (viewport?.width ?? 0) < 768, "map is desktop/tablet only");

  test("stations open a popover from the keyboard", async ({ page }) => {
    await page.goto("/");
    const station = page.getByRole("button", { name: /^TG ECET/ });
    await station.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog", { name: "TG ECET" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: "TG ECET" })).toBeHidden();
  });

  test("the map tours every route by itself until a chip is clicked", async ({ page }) => {
    await page.goto("/");
    await expect(routeTitle(page)).toHaveText("Diploma → ECET → B.E");
    await expect(page.getByRole("button", { name: "Pause tour" })).toBeVisible();
    await expect(routeTitle(page)).toHaveText("Subjects → Skills → Career", { timeout: 8000 });

    await page.getByRole("radio", { name: "I'm in Intermediate" }).click();
    await page.getByRole("radio", { name: "CEC", exact: true }).click();
    await expect(routeTitle(page)).toHaveText("Inter → Degree → Career");
    await expect(page.getByRole("button", { name: "Play tour" })).toBeVisible();
    await page.waitForTimeout(6000);
    await expect(routeTitle(page)).toHaveText("Inter → Degree → Career");
    await expect(page.locator('[data-station="degree"]')).toHaveAttribute("data-on", "true");
    await expect(page.locator('[data-station="eapcet"]')).not.toHaveAttribute("data-on", "true");
  });

  test("a shared ?stage= link does not tour", async ({ page }) => {
    await page.goto("/?stage=be");
    await expect(routeTitle(page)).toHaveText("Subjects → Skills → Career");
    await expect(page.getByRole("button", { name: "Play tour" })).toBeVisible();
  });
});

test.describe("Home: ticket to Admission", () => {
  test("follows the chosen chip, can be changed on the ticket, and fills in the form", async ({ page }) => {
    await page.goto("/?stage=be");
    const from = page.getByRole("combobox", { name: "I am at" });
    const next = page.locator("[data-next-stop]");
    const go = page.getByRole("link", { name: "Start my admission" });
    await expect(next).toHaveText("Job skills");
    await expect(page.getByRole("link", { name: /^You are here/ })).toContainText("Diploma, B.E & Degree");

    await from.selectOption({ label: "Inter CEC" });
    await expect(next).toHaveText("Degree");
    await expect(routeTitle(page)).toHaveText("Inter → Degree → Career"); // the map follows
    await expect(page).toHaveURL(/stage=intermediate&stream=mec-cec/);

    await from.selectOption({ label: "Class 10" });
    await expect(next).toHaveText("Inter or Diploma");
    await go.click();
    await expect(page).toHaveURL(/\/admission\?level=class-10/);
    await expect(page.getByRole("combobox", { name: "and I study" })).toContainText("Class 10");
  });

  test("last section links to Results, Events, Campus and Instructors; the clock shows the date", async ({ page }) => {
    await page.goto("/");
    const look = page.getByRole("region", { name: "Get off and look around." });
    for (const href of ["/results", "/events", "/campus", "/instructors"]) await expect(look.locator(`a[href="${href}"]`)).toHaveCount(1);
    await expect(page.locator("[data-clock]")).toContainText(/\d\d:\d\d/);
  });
});

test("header stays on screen while scrolling down", async ({ page }) => {
  await page.goto("/");
  await page.mouse.wheel(0, 1500);
  await page.waitForTimeout(500);
  const box = await page.locator("header").first().boundingBox();
  expect(box?.y ?? -1).toBeGreaterThanOrEqual(0);
  await expect(page.getByRole("link", { name: "Admission", exact: true }).first()).toBeInViewport();
});

test.describe("Home: reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("route is drawn immediately and the numbers are real", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-motion", "reduced");
    await expect(page.getByLabel("AIE in numbers")).toContainText("2015");
  });
});

test.describe("Home: without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("headline, chips, header links and footer are visible", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Where are you now\?\s*We know your next station\./);
    await expect(page.getByText("Four lines. One destination.")).toBeVisible();
    await expect(page.getByText("Today at AIE")).toBeVisible();
  });
});
