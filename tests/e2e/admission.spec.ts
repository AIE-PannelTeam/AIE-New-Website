import { expect, test, type Page } from "@playwright/test";

/** The real build. Nothing here reaches the database: every send is answered by the test itself. */
const send = (page: Page) => page.getByRole("button", { name: "Send my admission request" });
const option = (page: Page, name: string) => page.getByRole("option", { name, exact: true });

async function fill(page: Page) {
  await page.getByLabel("Hi, I am").fill("Test Student");
  await page.getByRole("combobox", { name: "and I study" }).click();
  await page.getByRole("option", { name: "Diploma CSE" }).click();
  await option(page, "TG ECET coaching").click(); // the next list opens by itself
  const branch = page.getByRole("combobox", { name: "at the" });
  if ((await branch.textContent())?.includes("Nearest")) await page.getByRole("option", { name: /Malakpet/ }).click();
  await page.getByLabel("Call me on").fill("98765 43210");
}

test.describe("Admission", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/admission");
  });

  test("SEO title, branch address in JSON-LD, header and bottom links work", async ({ page }) => {
    await expect(page).toHaveTitle("Admission and Contact | Ahmed's Institute of Excellence");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Just finish the sentence.");
    const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').first().textContent())!);
    expect(JSON.stringify(ld)).toContain("Azampura");
    await expect(page.getByRole("link", { name: "Directions to Malakpet (Chaderghat)" })).toHaveAttribute("href", /^https:\/\/(maps\.app\.goo\.gl\/|www\.google\.com\/maps)/);
  });

  test("empty, wrong mobile or no consent: nothing is sent, errors are clear", async ({ page }) => {
    let calls = 0;
    await page.route("**/api/enquiries", (r) => {
      calls++;
      return r.abort();
    });
    await expect(page.getByLabel("I agree that AIE may contact me about admission.")).not.toBeChecked();
    await send(page).click();
    for (const t of ["Enter your name.", "Choose what you study.", "Choose what you want.", "Enter a 10-digit mobile number.", "Please tick the box so we can contact you."])
      await expect(page.getByText(t)).toBeVisible();
    await expect(page.getByLabel("Hi, I am")).toBeFocused();

    await fill(page);
    await page.getByLabel("Call me on").fill("12345");
    await page.getByLabel(/^I agree/).check();
    await send(page).click();
    await expect(page.getByText("Enter a 10-digit mobile number.")).toBeVisible();
    await expect(page.getByLabel("Call me on")).toBeFocused();
    expect(calls).toBe(0);
  });

  test("the message writes itself; sending shows the number and saves the right data", async ({ page }) => {
    let sent: Record<string, unknown> = {};
    await page.route("**/api/enquiries", (r) => {
      sent = r.request().postDataJSON();
      return r.fulfill({ status: 201, json: { publicId: "AIE-2026-0042", duplicate: false } });
    });
    await fill(page);
    const phone = page.getByRole("region", { name: "Your message" });
    await expect(phone).toContainText("Hello! I am Test Student, studying Diploma CSE. I want TG ECET coaching at Malakpet (Chaderghat) branch. Please call me.");
    await expect(phone).toContainText("Draft");
    await page.getByLabel(/^I agree/).check();
    await send(page).click();
    await expect(page.getByText("Request sent.")).toBeVisible();
    await expect(phone).toContainText("Your enquiry number is AIE-2026-0042. Our counsellor will call");
    await expect(phone).toContainText("Sent ✓");
    await expect(send(page)).toHaveCount(0); // cannot be sent twice
    expect(sent).toMatchObject({ form: "admission", name: "Test Student", level: "diploma", stream: "Diploma CSE", interest: "TG ECET coaching", branch: "malakpet", isMinor: false, consent: true, sourcePage: "/admission" });

    await page.getByRole("button", { name: "Send another request" }).click();
    await expect(page.getByLabel("Hi, I am")).toHaveValue("");
    await expect(page.getByLabel("Hi, I am")).toBeFocused();
  });

  test("no connection: everything stays, Try again works", async ({ page }) => {
    let online = false;
    await page.route("**/api/enquiries", (r) => (online ? r.fulfill({ json: { publicId: "AIE-2026-0007", duplicate: true } }) : r.abort()));
    await fill(page);
    await page.getByLabel(/^I agree/).check();
    await send(page).click();
    await expect(page.getByText("No connection. Nothing you wrote is lost.")).toBeVisible();
    await expect(page.getByLabel("Hi, I am")).toHaveValue("Test Student");
    await expect(page.getByLabel("Call me on")).toHaveValue("98765 43210");
    await expect(page.getByRole("link", { name: "Call us" })).toHaveAttribute("href", /^tel:/);
    online = true;
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(page.getByText("We already have this request.").first()).toBeVisible();
  });

  test("school students: under 18 is suggested and a parent is needed; changing age clears the consent", async ({ page }) => {
    await page.getByRole("combobox", { name: "and I study" }).click();
    await option(page, "Class 10").click();
    await expect(page.getByLabel("I am under 18")).toBeChecked();
    await page.keyboard.press("Escape");
    await page.getByLabel(/^My parent or guardian agrees/).check();
    await send(page).click();
    await expect(page.getByText("Enter your parent or guardian's name.")).toBeVisible();
    await page.getByLabel("I am under 18").uncheck();
    await expect(page.getByLabel("My parent or guardian is")).toHaveCount(0);
    await expect(page.getByLabel(/^I agree/)).not.toBeChecked();
  });

  test("keyboard only: Enter moves on, arrows choose, Escape closes", async ({ page }) => {
    await page.getByLabel("Hi, I am").fill("Test Student");
    await page.keyboard.press("Enter");
    const study = page.getByRole("combobox", { name: "and I study" });
    await expect(study).toBeFocused();
    await expect(study).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Escape");
    await expect(study).toHaveAttribute("aria-expanded", "false");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("End");
    await page.keyboard.press("Enter");
    await expect(study).toContainText("Passed out");
    await expect(page.getByRole("combobox", { name: "I want" })).toBeFocused();
    await page.keyboard.press(" ");
    await expect(page.getByRole("combobox", { name: "I want" })).toContainText("TG EAPCET coaching");
  });

  test("links from other pages fill the blanks; a choice that does not fit is left out", async ({ page }) => {
    await page.goto("/admission?level=diploma&stream=cse&interest=ecet&branch=malakpet");
    await expect(page.getByRole("combobox", { name: "and I study" })).toContainText("Diploma CSE");
    await expect(page.getByRole("combobox", { name: "I want" })).toContainText("TG ECET coaching");
    await page.goto("/admission?level=class-8&interest=ecet");
    await expect(page.getByRole("combobox", { name: "and I study" })).toContainText("Class 8");
    await expect(page.getByRole("combobox", { name: "I want" })).toContainText("Coaching or course");
  });

  test("Google's map loads only when asked for", async ({ page }) => {
    await page.route("https://www.google.com/**", (r) => r.fulfill({ body: "map" }));
    await expect(page.locator("iframe")).toHaveCount(0);
    await page.getByRole("button", { name: "Open live map of Malakpet (Chaderghat)" }).click();
    await expect(page.getByTitle("Map of the Malakpet (Chaderghat) branch")).toBeVisible();
  });

  test("phones: the bottom bar hides while a blank is being filled", async ({ page, isMobile }) => {
    test.skip(!isMobile, "bottom bar is for phones");
    const bar = page.getByRole("navigation", { name: "Quick actions" });
    await expect(bar).toBeVisible();
    await page.getByLabel("Call me on").focus();
    await expect(bar).toBeHidden();
  });

  test("no horizontal scroll", async ({ page }) => {
    const wide = page.viewportSize()!.width;
    await page.getByRole("combobox", { name: "and I study" }).click();
    expect(await page.evaluate(() => Math.max(innerWidth, document.documentElement.scrollWidth))).toBeLessThanOrEqual(wide);
    await page.setViewportSize({ width: 320, height: 640 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  });
});

test.describe("Admission: reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });
  test("works the same, without the plane", async ({ page }) => {
    await page.goto("/admission");
    await page.route("**/api/enquiries", (r) => r.fulfill({ json: { publicId: "AIE-2026-0042", duplicate: false } }));
    await fill(page);
    await page.getByLabel(/^I agree/).check();
    await send(page).click();
    await expect(page.getByText("Request sent.")).toBeVisible();
  });
});
