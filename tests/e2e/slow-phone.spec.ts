import { expect, test, type Page } from "@playwright/test";

/** Slow phones: the page is readable before its JavaScript has arrived, so people start typing. Nothing typed may be lost. */
async function openSlowly(page: Page, url: string) {
  let release = () => {};
  const gate = new Promise<void>((r) => (release = r));
  await page.route("**/_next/static/**/*.js*", async (route) => {
    await gate;
    await route.continue();
  });
  await page.goto(url, { waitUntil: "commit" });
  return async () => {
    release();
    await page.waitForLoadState("load");
  };
}

test.describe("Typing before the page is ready", () => {
  // Programs: the default level opens with its choices, not a text box, so there is nothing to type into before the page is ready.

  test("admission: name and mobile are kept; letters never stay in the mobile box", async ({ page }) => {
    const ready = await openSlowly(page, "/admission");
    const name = page.locator('input[name="name"]');
    const mobile = page.locator('input[name="mobile"]');
    await name.fill("Test Student");
    await mobile.fill("98480");
    await ready();
    await expect(page.locator("[data-filled]").filter({ has: name })).toHaveCount(1);
    await expect(name).toHaveValue("Test Student");
    await expect(mobile).toHaveValue("98480");
    await mobile.press("End");
    await mobile.pressSequentially("a2b1");
    await expect(mobile).toHaveValue("9848021");
  });

  test("results: the ID is kept", async ({ page }) => {
    const ready = await openSlowly(page, "/results");
    const id = page.getByLabel("AIE student ID or hall ticket number");
    await id.fill("AIE-1");
    await ready();
    await page.waitForTimeout(500);
    await expect(id).toHaveValue("AIE-1");
  });
});
