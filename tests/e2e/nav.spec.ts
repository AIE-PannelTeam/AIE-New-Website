import { expect, test } from "@playwright/test";

test.describe("Navigation", () => {
  test("header order: About second, AIE Results and Events in the menu, Guess Papers last, no Entrance", async ({ page, isMobile }) => {
    test.skip(isMobile, "desktop header links");
    await page.goto("/");
    await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link")).toHaveText([
      "Programs", "About", "Instructors", "Skills", "AIE Results", "Events", "Campus", "Guess Papers",
    ]);
    // Guess Papers is another site, opened in a new tab; Careers moved to the footer
    await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Guess Papers" }))
      .toHaveAttribute("href", /^https:\/\/contact\.ahmedsinstitute\.in\//);
    await expect(page.getByRole("contentinfo").getByRole("link", { name: "Career Guidance" })).toHaveAttribute("href", "/careers");
    // Admission is the button on the right, once
    const admission = page.locator("header").getByRole("link", { name: "Admission" });
    await expect(admission).toHaveCount(1);
    await admission.click();
    await expect(page).toHaveURL(/\/admission$/);
  });

  test("switched-off pages are 404 and gone from footer and sitemap", async ({ page, request }) => {
    for (const path of ["/entrance", "/entrance/eapcet"]) {
      expect((await request.get(path)).status(), path).toBe(404);
    }
    await page.goto("/");
    const footer = page.getByRole("contentinfo");
    await expect(footer.getByRole("link", { name: "Entrance Exams" })).toHaveCount(0);
    await expect(footer.getByRole("link", { name: "AIE Results" })).toHaveAttribute("href", "/results");
    await expect(footer.getByRole("link", { name: "Events" })).toHaveAttribute("href", "/events");
    const sitemap = await (await request.get("/sitemap.xml")).text();
    expect(sitemap).not.toContain("/entrance");
    expect(sitemap).toContain("/results");
  });

  for (const path of ["/entrance", "/skills/not-a-course", "/events/not-an-event", "/campus-typo"]) {
    test(`404 at ${path}: one header, working menu, motion decided`, async ({ page, isMobile }) => {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("This station doesn't exist.");
      await expect(page.locator("header")).toHaveCount(1);
      await expect(page.locator("main")).toHaveCount(1);
      await expect(page.locator("footer")).toHaveCount(1);
      await expect(page.locator("html")).toHaveAttribute("data-motion", /full|reduced/);
      if (isMobile) return;
      await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "About" }).click();
      await expect(page).toHaveURL(/\/about$/);
    });
  }

  for (const width of [320, 360, 390]) {
    test(`narrow phone ${width}px: the menu button stays inside the header`, async ({ page, isMobile }) => {
      test.skip(!isMobile, "phones only");
      await page.setViewportSize({ width, height: 780 });
      await page.goto("/");
      const menu = (await page.getByRole("button", { name: "Open menu" }).boundingBox())!;
      expect(menu.x + menu.width).toBeLessThanOrEqual(width - 16);
    });
  }

  for (const width of [1200, 1279, 1280, 1366]) {
    test(`laptop ${width}px: all links and buttons stay inside the header`, async ({ page, isMobile }) => {
      test.skip(isMobile, "desktop header");
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/results"); // its active (bold) link is the widest case
      const admission = (await page.locator("header").getByRole("link", { name: "Admission" }).boundingBox())!;
      expect(admission.x + admission.width).toBeLessThanOrEqual(width - 64);
      const links = page.getByRole("navigation", { name: "Main" }).getByRole("link");
      for (const box of await links.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height))) {
        expect(box).toBeLessThanOrEqual(45); // one line each
      }
      const logo = (await page.locator("header a").first().boundingBox())!;
      expect((await links.first().boundingBox())!.x).toBeGreaterThanOrEqual(logo.x + logo.width);
      const last = (await links.last().boundingBox())!;
      const login = (await page.locator("header").getByRole("link", { name: /Student Login/ }).boundingBox())!;
      expect(last.x + last.width).toBeLessThanOrEqual(login.x);
    });
  }
});

test("Student Login · DPP goes to the DPP portal login (header or menu, and footer)", async ({ page, isMobile }) => {
  const DPP = "https://dpp.ahmedsinstitute.in/login";
  await page.goto("/");
  if (isMobile) {
    await page.getByRole("button", { name: /menu/i }).click();
    await expect(page.getByRole("dialog").getByRole("link", { name: "Student Login · DPP" })).toHaveAttribute("href", DPP);
    await page.keyboard.press("Escape");
  } else {
    await expect(page.locator("header").getByRole("link", { name: "Student Login · DPP" })).toHaveAttribute("href", DPP);
  }
  const footer = page.locator("footer");
  await expect(footer.getByRole("link", { name: "Student Login", exact: true })).toHaveAttribute("href", DPP);
  await expect(footer.getByRole("link", { name: "DPP Practice", exact: true })).toHaveAttribute("href", DPP);
});
