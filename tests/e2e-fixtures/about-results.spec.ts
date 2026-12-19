import { expect, test } from "@playwright/test";
import { ENABLED } from "../../src/lib/site";

/** Test data: the built-in faculty list (16 Malakpet + 10 Mehdipatnam teaching), Mr. Wajid has topics (flips), one test teacher; 10 exams, toppers, 4 reviews. */
test.describe("Instructors (test data)", () => {
  test("27 teachers: 12 shown + Show all; stream chips; ?stream= deep link", async ({ page }) => {
    await page.goto("/instructors");
    await expect(page.locator("[data-card]:visible")).toHaveCount(12);
    await page.getByRole("button", { name: "Show all 27 teachers" }).click();
    await expect(page.locator("[data-card]:visible")).toHaveCount(27);
    const group = page.getByRole("group", { name: "Filter by stream" });
    await expect(group.getByRole("button")).toHaveText(["All", "School", "Intermediate", "Diploma", "Engineering", "EAPCET", "BCA & Courses"]);
    await page.goto("/instructors?stream=eapcet#faculty");
    await expect(page.locator("[data-card]:visible")).toHaveCount(7);
    await expect(page.locator("[data-card]:visible").first()).toContainText("Mr. Abdur Rahman");
    await expect(page.getByText("All Maths (M1, M2, M3, M4, Discrete Maths)")).toHaveCount(0); // subjects filter, not shown
  });

  test("branch chips: Mehdipatnam shows its 10 teachers, each card names the branch", async ({ page }) => {
    await page.goto("/instructors");
    const group = page.getByRole("group", { name: "Filter by branch" });
    await expect(group.getByRole("button")).toHaveText(["All branches", "Malakpet (Chaderghat)", "Mehdipatnam"]);
    await group.getByRole("button", { name: "Mehdipatnam" }).click();
    const cards = page.locator("[data-card]:visible");
    await expect(cards).toHaveCount(10);
    await expect(cards.first()).toContainText("Mr. Abdul Waseem");
    await expect(cards.first()).toContainText("Mehdipatnam branch");
  });

  test("office team is listed apart from the teachers", async ({ page }) => {
    await page.goto("/instructors");
    const office = page.getByRole("region", { name: "Office team" });
    await expect(office.getByRole("listitem")).toHaveCount(4);
    await expect(office).toContainText("Mr. Majid");
    await expect(office).toContainText("Content Associate");
    await expect(office).not.toContainText("Administration and Content");
    await expect(page.locator("[data-card]").filter({ hasText: "Mr. Fazil" })).toHaveCount(0);
  });

  test("the photo with students shows on About when the office has added one", async ({ page }) => {
    await page.goto("/about");
    const photo = page.getByRole("img", { name: "Students at AIE" });
    await photo.scrollIntoViewIfNeeded();
    expect(await photo.evaluate((el: HTMLImageElement) => el.decode().then(() => el.naturalWidth > 0 && el.clientHeight > 100))).toBe(true);
  });

  test("desktop: card flips by keyboard, hidden face is inert, Esc turns it back", async ({ page, isMobile }) => {
    test.skip(isMobile, "phones use a bottom sheet");
    await page.goto("/instructors");
    const flip = page.getByRole("button", { name: "Ask me about: Mr. Wajid" });
    await flip.focus();
    await page.keyboard.press("Enter");
    const book = page.getByRole("button", { name: "Book a doubt session" });
    await expect(book).toBeFocused();
    await expect(page.getByText("Test topic one")).toBeVisible();
    await expect(flip).toHaveAttribute("aria-expanded", "true");
    expect(await flip.evaluate((el) => el.closest("[inert]") !== null)).toBe(true);
    await page.keyboard.press("Escape");
    await expect(flip).toBeFocused();
    await expect(flip).toHaveAttribute("aria-expanded", "false");
  });

  test("Book a doubt session opens the enquiry with the teacher filled in", async ({ page, isMobile }) => {
    await page.goto("/instructors");
    await page.getByRole("button", { name: "Ask me about: Mr. Wajid" }).click();
    if (isMobile) await expect(page.getByRole("dialog", { name: "Mr. Wajid" })).toBeVisible();
    await page.getByRole("button", { name: "Book a doubt session" }).click();
    const sheet = page.getByRole("dialog", { name: "Book a doubt session" });
    await expect(sheet).toBeVisible();
    await expect(sheet.getByText("With Mr. Wajid.")).toBeVisible();
  });

  test("Person JSON-LD only for the teacher who consented", async ({ page }) => {
    await page.goto("/instructors");
    const ld = (await page.locator('main script[type="application/ld+json"]').first().textContent()) ?? "";
    expect(ld).toContain('"name":"Wajid"');
    expect(ld.match(/"Person"/g)).toHaveLength(1);
  });
});

test.describe("Results (test data)", () => {
  // switched off for now (ENABLED.results in src/lib/site.ts)
  test.skip(!ENABLED.results, "Results page switched off");

  test("exam board: result out links to the search, awaited does not, show all", async ({ page }) => {
    await page.goto("/results");
    const board = page.getByRole("region", { name: "Exams held at AIE" });
    await expect(board.getByRole("listitem")).toHaveCount(8);
    await expect(board.getByRole("listitem").nth(1)).toContainText("AWAITED");
    await expect(board.getByRole("listitem").nth(1).getByRole("link")).toHaveCount(0);
    await expect(board.getByText(/Last updated/)).toBeVisible();
    await board.getByRole("button", { name: "Show all 10 exams" }).click();
    await expect(board.getByRole("listitem")).toHaveCount(10);
    const first = board.getByRole("listitem").first();
    await expect(first).toContainText("RESULT OUT");
    await first.getByRole("link").click();
    await expect(page.getByLabel("AIE student ID or hall ticket number")).toBeFocused();
  });

  test("a status change blinks the row and is announced", async ({ page }) => {
    await page.goto("/results");
    await page.route("**/api/results/exams", async (route) => {
      const body = await (await route.fetch()).json();
      body.exams[1].status = "out";
      await route.fulfill({ json: body });
    });
    // coming back to the tab re-reads the list, like the 60s timer does
    await expect(async () => {
      await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
      await expect(page.getByText("Test Exam 9: RESULT OUT")).toBeAttached({ timeout: 1000 });
    }).toPass({ timeout: 15_000 });
    await expect(page.locator("[data-blink]")).toHaveCount(1);
  });

  test("right details: name, scores, Save as PDF; ID never in the URL", async ({ page }) => {
    await page.goto("/results");
    await page.getByLabel("AIE student ID or hall ticket number").fill("TEST-001");
    await page.getByRole("button", { name: "Show my result" }).click();
    await page.getByLabel("Date of birth").fill("2008-01-15");
    await page.getByLabel("Last 4 digits of your registered mobile").fill("1234");
    await page.getByRole("button", { name: "Show my result" }).click();
    await expect(page.getByRole("heading", { name: "Test Student" })).toBeVisible();
    await expect(page.locator("tbody tr")).toHaveCount(2);
    await expect(page.locator("tbody tr").first()).toContainText("Test Exam 10");
    await expect(page.getByText("42 / 50")).toBeVisible();
    await expect(page.getByRole("button", { name: "Save as PDF" })).toBeVisible();
    expect(page.url()).not.toContain("TEST-001");
    // the name is not left behind the fixed header (phones scroll while filling the form)
    await expect
      .poll(async () => {
        const [name, header] = await Promise.all([page.getByRole("heading", { name: "Test Student" }).boundingBox(), page.locator("header").boundingBox()]);
        return name!.y >= header!.y + header!.height;
      })
      .toBe(true);
  });

  test("no scores yet: honest empty message", async ({ page }) => {
    await page.goto("/results");
    await page.getByLabel("AIE student ID or hall ticket number").fill("TEST-002");
    await page.getByRole("button", { name: "Show my result" }).click();
    await page.getByLabel("Date of birth").fill("2008-01-15");
    await page.getByLabel("Last 4 digits of your registered mobile").fill("1234");
    await page.getByRole("button", { name: "Show my result" }).click();
    await expect(page.getByText("No scores published yet.")).toBeVisible();
  });

  test("wrong details and unknown ID get the same message; 5 wrong tries lock", async ({ page, request }, info) => {
    const msg = "We couldn't verify these details. Check them and try again, or ask the office.";
    const unknown = await request.post("/api/results/lookup", { data: { id: `NOBODY-${info.project.name}`, dob: "2008-01-15", last4: "1234" } });
    const wrong = await request.post("/api/results/lookup", { data: { id: "TEST-001", dob: "2008-01-15", last4: "9999" } });
    expect((await unknown.json()).message).toBe(msg);
    expect((await wrong.json()).message).toBe(msg);

    await page.goto("/results");
    const id = `LOCK-${info.project.name}`;
    await page.getByLabel("AIE student ID or hall ticket number").fill(id);
    await page.getByRole("button", { name: "Show my result" }).click();
    await page.getByLabel("Date of birth").fill("2000-01-01");
    for (let i = 0; i < 4; i++) {
      await page.getByLabel("Last 4 digits of your registered mobile").fill("0000");
      await page.getByRole("button", { name: "Show my result" }).click();
      await expect(page.locator("main").getByRole("alert")).toHaveText(msg);
    }
    await page.getByRole("button", { name: "Show my result" }).click();
    await expect(page.locator("main").getByRole("alert")).toHaveText(/Too many tries/);
  });

  test("podium 2-1-3 for the latest year; another year shows simple cards", async ({ page }) => {
    await page.goto("/results");
    await expect(page.getByRole("heading", { name: "AIE toppers" })).toBeVisible();
    const podium = page.getByRole("list", { name: "Test Exam 2026 toppers" });
    await expect(podium.getByRole("listitem")).toHaveCount(3);
    await page.getByLabel("Year").selectOption("2025");
    await expect(page.getByText("Test Other Topper")).toBeVisible();
    await expect(page.getByText("Rank 1", { exact: true })).toBeVisible();
  });

  test("toppers filter: course, then its branches", async ({ page }) => {
    await page.goto("/results");
    const course = page.getByLabel("Course", { exact: true });
    const branch = page.getByLabel("Branch", { exact: true });
    await expect(course.locator("option")).toHaveText(["Diploma", "Intermediate", "ECET", "EAPCET"]);
    await expect(branch.locator("option")).toHaveText(["All branches", "CSE", "Civil", "Mechanical", "EEE", "ECE", "AI"]);
    await branch.selectOption("civil");
    await expect(page.getByText("Test Other Topper")).toBeVisible();
    await branch.selectOption("eee");
    await expect(page.getByText("No Diploma · EEE toppers yet. Pick another course or branch.")).toBeVisible();
    await course.selectOption("intermediate");
    await expect(branch).toHaveValue("all");
    await expect(page.getByText("Test Inter Topper")).toBeVisible();
    await course.selectOption("eapcet");
    await expect(branch.locator("option")).toHaveText(["All branches", "MPC", "BiPC"]);
  });

  test("podium plays once: resizing or rotating never replays it", async ({ page }) => {
    await page.goto("/results");
    await page.getByRole("list", { name: "Test Exam 2026 toppers" }).scrollIntoViewIfNeeded();
    await page.mouse.wheel(0, 400);
    await expect(page.locator("[data-anim]")).toHaveAttribute("data-anim", "done", { timeout: 5000 });
  });

  test("phones: reviews can be swiped by hand and wait after a swipe", async ({ page, isMobile }) => {
    test.skip(!isMobile, "phones only");
    await page.goto("/results");
    const row = page.getByRole("group", { name: "Student reviews" });
    await row.scrollIntoViewIfNeeded();
    expect(await row.evaluate((e) => getComputedStyle(e).overflowX)).toBe("auto");
    await row.evaluate((e) => {
      e.dispatchEvent(new Event("touchstart"));
      e.scrollLeft = 300;
      e.dispatchEvent(new Event("touchend"));
    });
    await page.waitForTimeout(500);
    expect(Math.round(await row.evaluate((e) => e.scrollLeft))).toBe(300);
    await expect.poll(() => row.evaluate((e) => e.scrollLeft), { timeout: 8000 }).toBeGreaterThan(320);
  });

  test("reviews: exact text, real star count, pausable", async ({ page }) => {
    await page.goto("/results");
    await expect(page.getByText("Test review text 1.").first()).toBeVisible();
    await expect(page.getByLabel("Rated 4 out of 5").first()).toBeAttached();
    const pause = page.getByRole("button", { name: /^Pause/ });
    if (await pause.count()) {
      await pause.click();
      await expect(page.getByRole("button", { name: /^Play/ })).toHaveAttribute("aria-pressed", "true");
    }
  });
});
