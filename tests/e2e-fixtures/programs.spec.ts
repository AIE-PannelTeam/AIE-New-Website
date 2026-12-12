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
  test("step 1 is right for every level", async ({ page }) => {
    await page.goto("/programs");
    const tabs = page.getByRole("tablist", { name: "Your level" });
    const cases: Array<[string, string, string[]]> = [
      ["School", "Board", ["SSC", "ICSE", "CBSE"]],
      ["Intermediate", "Stream", ["MPC", "MEC", "CEC"]],
      ["Diploma", "Branch", ["CSE", "Civil", "Mechanical", "EEE", "ECE", "AI"]],
      ["B.E / B.Tech", "Branch", ["CSE", "Civil", "Mechanical", "EEE", "ECE", "AI"]],
    ];
    for (const [tab, label, options] of cases) {
      await tabs.getByRole("tab", { name: tab }).click();
      await expect(tabs.getByRole("tab", { name: tab })).toHaveAttribute("aria-selected", "true");
      await expect(page.getByRole("radiogroup", { name: label, exact: true }).getByRole("radio")).toHaveText(options);
    }
    await expect(page.getByRole("combobox")).toBeVisible(); // semester select on B.E
  });

  test("total: per subject sums, per month separate, missing fee -> Fee on request", async ({ page, isMobile }) => {
    await page.goto("/programs?level=diploma&stream=cse");
    await subject(page, "Test Subject A").click();
    await subject(page, "Test Subject B").click();
    let t = await ticket(page, isMobile);
    await expect(t.getByText("Total · 2 subjects")).toBeVisible();
    await expect(t.getByText("₹7,500", { exact: true }).first()).toBeAttached();
    if (isMobile) await page.keyboard.press("Escape");

    await subject(page, "Test Subject D").click();
    t = await ticket(page, isMobile);
    await expect(t.getByText("/ month").last()).toBeVisible();
    if (isMobile) await page.keyboard.press("Escape");

    await page.getByRole("radio", { name: "EEE" }).click();
    await subject(page, "Test Subject E").click();
    t = await ticket(page, isMobile);
    await expect(t.locator("p", { hasText: /^Fee on request$/ })).toBeVisible();
  });

  test("refresh and shared link keep the selection", async ({ page }) => {
    await page.goto("/programs?level=diploma&stream=cse");
    await subject(page, "Test Subject A").click();
    await page.getByRole("radio", { name: "Night tuition" }).click();
    await expect(page).toHaveURL(/s=101/);
    await expect(page).toHaveURL(/t=night/);
    const url = page.url();
    await page.goto("about:blank");
    await page.goto(url);
    await expect(subject(page, "Test Subject A")).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("radio", { name: "Night tuition" })).toHaveAttribute("aria-checked", "true");
  });

  test("enquiry is saved and the enquiry number is shown", async ({ page, isMobile }) => {
    await page.goto("/programs?level=diploma&stream=cse&s=101&t=night&b=malakpet");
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
    await page.goto("/programs?level=diploma&stream=cse");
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
    await page.goto("/programs?level=diploma&stream=cse&s=101,102,104&t=job");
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

    await page.getByRole("radio", { name: "CSE" }).focus();
    await page.keyboard.press("ArrowRight"); // Civil
    await page.keyboard.press("ArrowLeft"); // CSE
    await expect(page.getByRole("radio", { name: "CSE" })).toHaveAttribute("aria-checked", "true");

    await subject(page, "Test Subject A").focus();
    await page.keyboard.press("Enter");
    await subject(page, "Test Subject B").focus();
    await page.keyboard.press("Space");
    await expect(subject(page, "Test Subject B")).toHaveAttribute("aria-pressed", "true");

    await page.getByRole("radio", { name: /Night tuition/ }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("radio", { name: /Day college forwarding/ })).toHaveAttribute("aria-checked", "true");

    const aside = page.getByRole("complementary", { name: "Your admission ticket" });
    await expect(aside.getByText("Diploma · CSE")).toBeVisible();
    await aside.getByRole("button", { name: "Remove Test Subject B" }).focus();
    await page.keyboard.press("Enter");
    await expect(aside.getByText("Total · 1 subject")).toBeVisible();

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
