import { expect, test, type Page } from "@playwright/test";

/** Desktop shows the ticket in the aside; mobile in the bottom sheet. */
async function ticket(page: Page, isMobile: boolean) {
  if (isMobile) {
    await page.getByRole("button", { name: "View ticket" }).click();
    return page.getByRole("dialog", { name: "Your admission ticket" });
  }
  return page.getByRole("complementary", { name: "Your admission ticket" });
}

const subject = (page: Page, name: string) => page.getByRole("button", { name: new RegExp(`^${name}`) });

test.describe("Programs: build your batch (test catalog)", () => {
  test("each level asks for the right things", async ({ page }) => {
    await page.goto("/programs");
    const tabs = page.getByRole("tablist", { name: "Your level" });
    const cases: Array<[string, string, string[]]> = [
      ["School", "Board", ["SSC", "ICSE", "CBSE"]],
      ["Intermediate", "Stream", ["MPC", "CEC", "BiPC"]],
      ["B.E / B.Tech", "Branch", ["CSE", "Civil", "Mechanical", "EEE", "ECE", "AI"]],
    ];
    for (const [tab, label, options] of cases) {
      await tabs.getByRole("tab", { name: tab }).click();
      await expect(tabs.getByRole("tab", { name: tab })).toHaveAttribute("aria-selected", "true");
      await expect(page.getByRole("radiogroup", { name: label, exact: true }).getByRole("radio")).toHaveText(options);
    }
    await expect(page.getByRole("radiogroup", { name: "Semester" }).getByRole("radio")).toHaveCount(8); // B.E

    await tabs.getByRole("tab", { name: "Diploma" }).click();
    await expect(page.getByRole("radiogroup", { name: "Scheme" }).getByRole("radio")).toHaveText([/^C24/, /^C26/]);
    await expect(page.getByRole("radiogroup", { name: "Branch", exact: true })).toHaveCount(0); // waits for the scheme
    await page.getByRole("radio", { name: /^C24/ }).click();
    await expect(page.getByRole("radiogroup", { name: "Branch", exact: true }).getByRole("radio")).toHaveText(["CSE", "Civil", "Mechanical", "EEE", "ECE", "AI"]);

    await expect(tabs.getByRole("tab")).toHaveText(["School", "Intermediate", "Diploma", "B.E / B.Tech", "Degree", "Job Skills"]);
    await tabs.getByRole("tab", { name: "Degree" }).click();
    await expect(page.getByRole("radiogroup", { name: "Course" }).getByRole("radio")).toHaveCount(5);
    await expect(page.getByRole("radiogroup", { name: "Semester" }).getByRole("radio")).toHaveCount(6);
    await expect(page.getByLabel("Tell us your subject")).toBeVisible();
    await expect(page.getByRole("radiogroup", { name: "Timing" }).getByRole("radio")).toHaveText([/^Tuition/, /^Day college/]);
  });

  test("ticket: subjects are tapped by the student and counted; fees are never shown", async ({ page, isMobile }) => {
    await page.goto("/programs?level=diploma");
    await page.getByRole("radio", { name: /^C24/ }).click();
    await page.getByRole("radio", { name: "CSE" }).click();
    await page.getByRole("radio", { name: "Semester 3" }).click();
    await expect(subject(page, "Test Subject A")).toHaveAttribute("aria-pressed", "false"); // nothing ticked for the student
    await subject(page, "Test Subject A").click();
    await subject(page, "Test Subject B").click();
    let t = await ticket(page, isMobile);
    await expect(t.getByLabel("Subjects on your ticket").getByRole("listitem")).toHaveCount(2);
    await expect(page.getByText(/₹\s*\d|Fee on request/)).toHaveCount(0);
    await expect(t.getByText("C24 · Semester 3")).toBeVisible();
    if (isMobile) await page.keyboard.press("Escape");

    await subject(page, "Test Subject D").click();
    t = await ticket(page, isMobile);
    await expect(t.getByLabel("Subjects on your ticket").getByRole("listitem")).toHaveCount(3);
    await expect(t.getByText("/ month")).toHaveCount(0);
    if (isMobile) await page.keyboard.press("Escape");

    // another branch: the ticket empties, that branch's subjects are offered
    await page.getByRole("radio", { name: "EEE" }).click();
    await subject(page, "Test Subject E").click();
    t = await ticket(page, isMobile);
    await expect(t.getByLabel("Subjects on your ticket").getByRole("listitem")).toHaveCount(1);
    await expect(page.getByText(/₹\s*\d|Fee on request/)).toHaveCount(0);
  });

  test("refresh and shared link keep the selection", async ({ page }) => {
    await page.goto("/programs?level=diploma&sch=c24&stream=cse&sem=3");
    await subject(page, "Test Subject A").click();
    await subject(page, "Test Subject B").click();
    await subject(page, "Test Subject D").click();
    await expect(page).toHaveURL(/s=101,102,104/);
    const url = page.url();
    await page.goto("about:blank");
    await page.goto(url);
    await expect(subject(page, "Test Subject D")).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("radio", { name: "Semester 3" })).toHaveAttribute("aria-checked", "true");
  });

  test("enquiry is saved and the enquiry number is shown", async ({ page, isMobile }) => {
    await page.goto("/programs?level=diploma&sch=c24&stream=cse&sem=3&s=101&b=malakpet");
    const t = await ticket(page, isMobile);
    await t.getByRole("button", { name: "Send admission request" }).click();
    const form = page.getByRole("dialog", { name: "Send your admission request" });
    await form.getByLabel("Your name").fill("Test Student");
    await form.getByLabel("Mobile number").fill("98765 43210");
    await form.getByRole("button", { name: "Send request" }).click();
    await expect(form.getByText("Please tick the box so we can contact you.")).toBeVisible();

    await form.getByLabel("I am under 18").check();
    await form.getByRole("checkbox", { name: /parent or guardian agrees/ }).check();
    await form.getByRole("button", { name: "Send request" }).click();
    await expect(form.getByText("Enter your parent or guardian's name.")).toBeVisible();

    await form.getByLabel("Their name").fill("Test Parent");
    await form.getByLabel("Their mobile number").fill("9123456780");
    await form.getByRole("button", { name: "Send request" }).click();
    await expect(page.getByRole("status")).toContainText("Request received. Your enquiry number is AIE-TEST-0001.");
  });

  test("zero state: buttons off, Ask a counsellor on", async ({ page, isMobile }) => {
    await page.goto("/programs?level=diploma");
    const t = await ticket(page, isMobile);
    await expect(t.getByText("Pick at least one subject.")).toBeVisible();
    await expect(t.getByRole("button", { name: "Send admission request" })).toBeDisabled();
    await expect(t.getByRole("button", { name: "Request a callback" })).toBeDisabled();
    await expect(t.getByRole("link", { name: "Ask a counsellor" })).toBeVisible();
  });

  test("old /coaching.html#engg link opens the B.E tab", async ({ page }) => {
    await page.goto("/programs#engg");
    await expect(page.getByRole("tab", { name: "B.E / B.Tech" })).toHaveAttribute("aria-selected", "true");
  });

  test("no horizontal scroll", async ({ page }) => {
    await page.goto("/programs?level=diploma&sch=c24&stream=cse&sem=3&s=101,102,104");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
});

test.describe("Programs: keyboard only (desktop)", () => {
  test.skip(({ isMobile }) => isMobile, "keyboard flow is checked on desktop");

  test("a whole ticket can be built and sent with the keyboard", async ({ page }) => {
    await page.goto("/programs");
    await page.getByRole("tab", { name: "Diploma" }).focus();
    await page.keyboard.press("ArrowLeft"); // -> Intermediate
    await page.keyboard.press("ArrowRight"); // -> Diploma
    await expect(page.getByRole("tab", { name: "Diploma" })).toBeFocused();

    await page.getByRole("radio", { name: /^C24/ }).focus();
    await page.keyboard.press("ArrowRight"); // C26
    await page.keyboard.press("ArrowLeft"); // C24
    await expect(page.getByRole("radio", { name: /^C24/ })).toHaveAttribute("aria-checked", "true");

    await page.getByRole("radio", { name: "CSE" }).focus();
    await page.keyboard.press("ArrowRight"); // Civil
    await page.keyboard.press("ArrowLeft"); // CSE
    await expect(page.getByRole("radio", { name: "CSE" })).toHaveAttribute("aria-checked", "true");

    await page.getByRole("radio", { name: "Semester 1" }).focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("radio", { name: "Semester 3" })).toHaveAttribute("aria-checked", "true");

    await subject(page, "Test Subject A").focus();
    await page.keyboard.press("Enter");
    await subject(page, "Test Subject B").focus();
    await page.keyboard.press("Space");
    await subject(page, "Test Subject D").focus();
    await page.keyboard.press("Space");
    await expect(subject(page, "Test Subject D")).toHaveAttribute("aria-pressed", "true");

    const aside = page.getByRole("complementary", { name: "Your admission ticket" });
    await expect(aside.getByText("Diploma · CSE")).toBeVisible();
    await aside.getByRole("button", { name: "Remove Test Subject B" }).focus();
    await page.keyboard.press("Enter");
    await expect(aside.getByText("Total · 2 subjects")).toBeVisible();

    await aside.getByRole("button", { name: "Request a callback" }).focus();
    await page.keyboard.press("Enter");
    const form = page.getByRole("dialog", { name: "Request a callback" });
    await form.getByLabel("Your name").focus();
    await page.keyboard.type("Test Student");
    await page.keyboard.press("Tab");
    await page.keyboard.type("9876543210");
    await page.keyboard.press("Tab"); // under 18
    await page.keyboard.press("Tab"); // consent
    await page.keyboard.press("Space");
    await page.keyboard.press("Tab"); // submit
    await page.keyboard.press("Enter");
    await expect(page.getByRole("status")).toContainText("AIE-TEST-0001");
    await page.keyboard.press("Escape");
    await expect(form).toBeHidden();
  });
});
