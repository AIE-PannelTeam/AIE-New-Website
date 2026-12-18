import { expect, test } from "@playwright/test";

/** Real build: Diploma, School and Intermediate have their subjects built in; B.E and Degree ask "Tell us your subject". */
test.describe("Programs (no subjects in the database yet)", () => {
  test("SEO title and heading", async ({ page }) => {
    await page.goto("/programs");
    await expect(page).toHaveTitle("Coaching Programs: School, Inter, Diploma, B.Tech | AIE");
    await expect(page.getByRole("heading", { level: 1, name: "Build your own batch." })).toBeVisible();
  });

  test("a typed subject goes on the ticket with Fee on request, never a made-up fee", async ({ page, isMobile }) => {
    await page.goto("/programs?level=engineering&stream=civil");
    await page.getByLabel("Tell us your subject").fill("Accountancy");
    await page.getByRole("button", { name: "Add to ticket" }).click();
    await expect(page).toHaveURL(/c=Accountancy/);
    if (isMobile) {
      await expect(page.getByText("1 subject", { exact: true })).toBeVisible();
      await page.getByRole("button", { name: "View ticket" }).click();
    }
    const t = isMobile
      ? page.getByRole("dialog", { name: "Your admission ticket" })
      : page.getByRole("complementary", { name: "Your admission ticket" });
    await expect(t.getByText("B.E / B.Tech · Civil")).toBeVisible();
    await expect(t.getByText("Accountancy", { exact: true })).toBeVisible();
    await expect(t.locator("p", { hasText: /^Fee on request$/ })).toBeVisible();
    await expect(t.getByText(/₹\d/)).toHaveCount(0);
  });

  test("choosing a branch ticks its step, changes the ticket, and goes along to the admission form", async ({ page, isMobile }) => {
    await page.goto("/programs?level=diploma&sch=c24&stream=cse");
    await page.getByRole("radio", { name: "Civil" }).click();
    if (!isMobile) await expect(page.getByRole("complementary", { name: "Your admission ticket" }).getByText("Diploma · Civil")).toBeVisible();
    const go = page.getByRole("link", { name: "Go to admission" });
    await expect(go).toHaveAttribute("href", "/admission?level=diploma&stream=civil");
    await go.click();
    await expect(page.getByRole("combobox", { name: "and I study" })).toContainText("Diploma Civil");
  });

  test("Diploma, step by step: scheme, branch, semester; the student taps the subjects", async ({ page, isMobile }) => {
    await page.goto("/programs?level=diploma");
    await expect(page.getByText("Choose your scheme first.")).toBeVisible();
    await page.getByRole("radio", { name: /^C24/ }).click();
    await page.getByRole("radio", { name: "CSE" }).click();
    await page.getByRole("radio", { name: "Semester 3" }).click();
    await expect(page).toHaveURL(/sch=c24/);
    await expect(page).toHaveURL(/sem=3/);
    await expect(page.locator('button[aria-pressed="true"]')).toHaveCount(0); // nothing ticked for the student
    await expect(page.locator("button[aria-pressed]")).toHaveCount(6);
    await expect(page.getByRole("button", { name: /Lab/ })).toHaveCount(0); // subjects only
    await page.getByRole("button", { name: /^Applied Engineering Mathematics/ }).click();
    await expect(page.getByRole("button", { name: /^Applied Engineering Mathematics/ })).toHaveAttribute("aria-pressed", "true");
    // semesters on one line
    const sems = page.getByRole("radiogroup", { name: "Semester" }).getByRole("radio");
    const tops = await sems.evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().top)));
    expect(new Set(tops).size).toBe(1);

    // C26 is year-wise: Civil 1st year
    await page.getByRole("radio", { name: /^C26/ }).click();
    await page.getByRole("radio", { name: "Civil" }).click();
    await page.getByRole("radio", { name: "1st Year", exact: true }).click();
    await page.getByRole("button", { name: "Select all" }).click();
    await expect(page.getByRole("button", { name: /^Building Materials and Construction Practice/ })).toHaveAttribute("aria-pressed", "true");
    if (isMobile) await page.getByRole("button", { name: "View ticket" }).click();
    const t = isMobile ? page.getByRole("dialog", { name: "Your admission ticket" }) : page.getByRole("complementary", { name: "Your admission ticket" });
    await expect(t.getByText("C26 · 1st Year")).toBeVisible();
    await expect(t.getByText("Total · 6 subjects")).toBeVisible();
  });

  test("Diploma semester 6 is industrial training; C26 has semesters 3 to 6", async ({ page }) => {
    await page.goto("/programs?level=diploma&sch=c26&stream=ece");
    await expect(page.getByRole("radiogroup", { name: "Semester" }).getByRole("radio")).toHaveText(["1st Year", "Semester 3", "Semester 4", "Semester 5", "Semester 6"]);
    await page.getByRole("radio", { name: "Semester 6" }).click();
    await page.getByRole("button", { name: /^Industrial Training/ }).click();
    await expect(page.getByRole("button", { name: /^Industrial Training/ })).toHaveAttribute("aria-pressed", "true");
  });

  test("Job Skills: the Skills page courses, with their fee", async ({ page, isMobile }) => {
    await page.goto("/programs");
    await page.getByRole("tab", { name: "Job Skills" }).click();
    await page.getByRole("radio", { name: "Mechanical" }).click();
    await page.getByRole("button", { name: /^ANSYS/ }).click();
    if (isMobile) await page.getByRole("button", { name: "View ticket" }).click();
    const t = isMobile ? page.getByRole("dialog", { name: "Your admission ticket" }) : page.getByRole("complementary", { name: "Your admission ticket" });
    await expect(t.getByText("Job Skills · Mechanical")).toBeVisible();
    await expect(t.getByText(/Job-skill batch/)).toBeVisible();
    await expect(t.getByText("₹10,000", { exact: true }).first()).toBeAttached();
  });

  test("timing: only Degree asks (day college or tuition); the other levels have tuition", async ({ page }) => {
    await page.goto("/programs?level=engineering");
    await expect(page.getByRole("radiogroup", { name: "Timing" })).toHaveCount(0);
    await expect(page.getByRole("radio", { name: /Job-skill/ })).toHaveCount(0);
    await page.goto("/programs?level=degree");
    await expect(page.getByRole("radiogroup", { name: "Timing" }).getByRole("radio")).toHaveText([/^Tuition/, /^Day college/]);
    await expect(page.getByRole("radiogroup", { name: "Course" }).getByRole("radio")).toHaveText(["BCA", "B.Sc Computer Science", "B.Sc Data Science", "B.Sc AI & ML", "B.Com Computers"]);
    await page.getByRole("radio", { name: "B.Sc Data Science" }).click();
    await page.getByRole("radio", { name: "Semester 4" }).click();
    await expect(page).toHaveURL(/stream=bsc-ds&sem=4/);
    await expect(page.getByLabel("Tell us your subject")).toBeVisible();
  });

  test("School and Intermediate list their board's subjects", async ({ page }) => {
    await page.goto("/programs?level=school&stream=cbse");
    await expect(page.locator("button[aria-pressed]")).toHaveText([/^English/, /^Hindi/, /^Mathematics/, /^Science/, /^Social Science/]);
    await page.goto("/programs?level=intermediate&stream=bipc");
    await page.getByRole("button", { name: /^Botany/ }).click();
    await expect(page.getByRole("button", { name: /^Botany/ })).toHaveAttribute("aria-pressed", "true");
    await expect(page).toHaveURL(/s=\d+/);
  });

  test("one tap asks for all subjects", async ({ page }) => {
    await page.goto("/programs?level=engineering");
    await page.getByRole("button", { name: "I want all subjects" }).click();
    await expect(page).toHaveURL(/c=All\+subjects/);
    await expect(page.getByLabel("Tell us your subject")).toHaveValue("All subjects");
  });

  test("the ticket stays beside the builder while scrolling (wide screens)", async ({ page, viewport }) => {
    test.skip((viewport?.width ?? 0) < 1200, "the ticket is beside the builder from 1200px");
    await page.goto("/programs");
    await page.mouse.wheel(0, 400);
    await page.waitForTimeout(1200);
    const box = await page.getByRole("complementary", { name: "Your admission ticket" }).boundingBox();
    expect(Math.round(box!.y)).toBe(104);
  });

  test("no horizontal scroll", async ({ page }) => {
    await page.goto("/programs");
    const vw = page.viewportSize()!.width;
    expect(await page.evaluate(() => [window.innerWidth, document.documentElement.scrollWidth])).toEqual([vw, vw]);
  });
});
