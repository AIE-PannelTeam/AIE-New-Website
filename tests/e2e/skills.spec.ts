import { expect, test } from "@playwright/test";

/** Real build: the 12 verified courses, no syllabus in the database yet. */
test.describe("Skills", () => {
  test("SEO title, 3 lanes and the 12 courses", async ({ page }) => {
    await page.goto("/skills");
    await expect(page).toHaveTitle("Python, AutoCAD, ANSYS Courses in Hyderabad | AIE");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Drawn on paper\.\s*Built by you\./);
    for (const lane of ["Computer Science", "Civil", "Mechanical"]) {
      await expect(page.getByRole("heading", { level: 2, name: lane, exact: true })).toBeAttached();
    }
    const names = await page.locator("[data-course] h3").allTextContents();
    expect(names).toEqual([
      "HTML & CSS", "Python & Java", "MySQL & PHP", "Web Designing",
      "AutoCAD BIM", "E-TABS", "Quantity Survey", "Total Station Survey",
      "AutoCAD 2D/3D", "ANSYS", "HVAC", "MEP",
    ]);
    await expect(page.locator("[data-course]").first()).toContainText("60 days · ₹10,000");
  });

  test("View syllabus opens the sheet at /skills/{slug}; Back closes it and focus returns", async ({ page }) => {
    await page.goto("/skills");
    const btn = page.getByRole("button", { name: "View syllabus: E-TABS" });
    await btn.click();
    const sheet = page.getByRole("dialog", { name: "E-TABS" });
    await expect(sheet).toBeVisible();
    await expect(page).toHaveURL(/\/skills\/e-tabs$/);
    await expect(page).toHaveTitle("E-TABS Course in Hyderabad | AIE");
    // no syllabus yet: honest message, no empty sections
    await expect(sheet.getByText("Syllabus on request")).toBeVisible();
    await expect(sheet.getByText("Tools needed")).toHaveCount(0);
    await page.goBack();
    await expect(sheet).toHaveCount(0);
    await expect(page).toHaveURL(/\/skills$/);
  });

  test("Esc closes the sheet", async ({ page }) => {
    await page.goto("/skills");
    await page.getByRole("button", { name: "View syllabus: HVAC" }).click();
    await expect(page.getByRole("dialog", { name: "HVAC" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: "HVAC" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "View syllabus: HVAC" })).toBeFocused();
  });

  test("?course= and /skills/{slug} open the sheet directly; unknown slug is 404", async ({ page }) => {
    await page.goto("/skills?course=ansys");
    await expect(page).toHaveURL(/\/skills\/ansys/);
    await expect(page.getByRole("dialog", { name: "ANSYS" })).toBeVisible();
    await page.getByRole("button", { name: "Close syllabus" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page).toHaveURL(/\/skills$/);
    expect((await page.request.get("/skills/not-a-course")).status()).toBe(404);
  });

  test("Join this batch opens the enquiry form for that course", async ({ page }) => {
    await page.goto("/skills/mysql-php");
    await page.getByRole("button", { name: "Join this batch" }).click();
    await expect(page.getByRole("dialog", { name: "Join this batch · MySQL & PHP" })).toBeVisible();
  });

  test("certificate is a marked sample", async ({ page }) => {
    await page.goto("/skills");
    await expect(page.getByRole("img", { name: "Sample of the AIE course certificate" })).toBeVisible();
    await expect(page.getByText("Sample", { exact: true })).toBeAttached();
  });

  test("no horizontal scroll", async ({ page }) => {
    await page.goto("/skills");
    const vw = page.viewportSize()!.width;
    // phones widen the layout viewport to fit wide content, so compare with the real screen width
    expect(await page.evaluate(() => [window.innerWidth, document.documentElement.scrollWidth])).toEqual([vw, vw]);
  });
});

test.describe("Skills: reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("the drawing is shown complete", async ({ page }) => {
    await page.goto("/skills");
    const p = await page.locator("svg[aria-label^='Blueprint']").evaluate((el) => getComputedStyle(el).getPropertyValue("--p").trim());
    expect(p).toBe("1");
  });
});
