import { expect, test } from "@playwright/test";

test.describe("Admission (test data)", () => {
  test("under 18, sent through the real route: number, call-back time and demo slot show", async ({ page }) => {
    await page.goto("/admission?level=class-10&interest=polycet&branch=test-branch");
    await page.getByLabel("Hi, I am").fill("Test Student");
    await page.getByLabel("Call me on").fill("+91 98765 43210");
    await page.getByLabel("My parent or guardian is").fill("Test Parent");
    await page.getByLabel("on", { exact: true }).fill("9123456780");
    await page.getByLabel(/^My parent or guardian agrees/).check();
    await page.getByRole("button", { name: "Send my admission request" }).click();
    const phone = page.getByRole("region", { name: "Your message" });
    await expect(phone).toContainText("Your enquiry number is AIE-TEST-0001. Our counsellor will call within 24 test hours.");
    await expect(phone).toContainText("Demo class: Test Saturday, 5 pm");
  });

  test("the server refuses what the page would refuse", async ({ request }) => {
    const base = { form: "admission", name: "Test Student", mobile: "9876543210", isMinor: false, consent: true, channel: "form", stream: "Class 10", interest: "POLYCET coaching", branch: "malakpet" };
    for (const [bad, field] of [
      [{ consent: false }, "consent"],
      [{ mobile: "12345" }, "mobile"],
      [{ isMinor: true }, "guardianName"],
      [{ interest: "" }, "interest"],
    ] as const) {
      const res = await request.post("/api/enquiries", { data: { ...base, ...bad } });
      expect(res.status(), field).toBe(422);
      expect((await res.json()).fields).toHaveProperty(field);
    }
  });

  test("branches: the chosen one is marked; without an address there is a phone number and no Directions", async ({ page }) => {
    await page.goto("/admission?branch=malakpet");
    const visit = page.getByRole("region", { name: "Visit us" });
    await expect(visit.getByRole("listitem").filter({ hasText: "Malakpet" })).toContainText("Your choice");
    const other = visit.getByRole("listitem").filter({ hasText: "Test Branch" });
    await expect(other).toContainText("+91 814 2625 611");
    await expect(other.getByRole("link", { name: /Directions/ })).toHaveCount(0);
    await expect(other.getByRole("button", { name: /map/ })).toHaveCount(0);
  });

  test("questions open and close", async ({ page }) => {
    await page.goto("/admission");
    await expect(page.getByText("Test answer one.")).toBeHidden();
    await page.getByText("Test question one?").click();
    await expect(page.getByText("Test answer one.")).toBeVisible();
  });
});
