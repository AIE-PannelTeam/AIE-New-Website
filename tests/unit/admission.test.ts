import { afterEach, describe, expect, it, vi } from "vitest";
import { branchChoice, directionsUrl, INTERESTS, interestsFor, likelyMinor, messageText, studyGroups, type Branch } from "@/features/admission/admission";
import { FALLBACK_CATALOG } from "@/features/programs/catalog";
import { enquirySchema } from "@/lib/validation/enquiry";

vi.mock("server-only", () => ({}));

const studies = studyGroups(FALLBACK_CATALOG.streams).flatMap((g) => g.choices);
const study = (key: string) => studies.find((s) => s.key === key)!;
const interest = (key: string) => INTERESTS.find((i) => i.key === key)!;
const branch: Branch = { slug: "malakpet", name: "Malakpet (Chaderghat)", address: "Test address", phone: null, timings: null, mapUrl: null };

describe("the sentence", () => {
  it("offers Class 8 to 10, the streams and Passed out", () => {
    expect(studies).toHaveLength(3 + 3 + 6 + 6 + 1);
    expect(study("diploma-cse").label).toBe("Diploma CSE");
  });
  it("offers only what fits the class, and everything before a class is chosen", () => {
    const keys = (k: string) => interestsFor(study(k)).map((i) => i.key);
    expect(interestsFor(null)).toHaveLength(INTERESTS.length);
    expect(keys("diploma-cse")).toContain("ecet");
    expect(keys("diploma-cse")).not.toContain("eapcet");
    expect(keys("class-10")).toContain("polycet");
    expect(keys("class-8")).not.toContain("polycet");
    expect(keys("intermediate-mpc")).toContain("eapcet");
    expect(keys("intermediate-cec")).not.toContain("eapcet");
    for (const s of studies) expect(interestsFor(s).length, s.key).toBeGreaterThan(1);
  });
  it("suggests under 18 for school and Intermediate only", () => {
    expect(likelyMinor(study("class-9"))).toBe(true);
    expect(likelyMinor(study("intermediate-mpc"))).toBe(true);
    expect(likelyMinor(study("diploma-cse"))).toBe(false);
    expect(likelyMinor(null)).toBe(false);
  });
  it("writes the message", () => {
    expect(messageText({ name: " Test Student ", study: study("diploma-cse"), interest: interest("ecet"), branch: branchChoice(branch) }, "AIE-2026-0001")).toBe(
      "Hello! I am Test Student, studying Diploma CSE. I want TG ECET coaching at Malakpet (Chaderghat) branch. Please call me.\nEnquiry number: AIE-2026-0001",
    );
    expect(messageText({ name: "Test", study: study("passed-out"), interest: interest("skill"), branch: branchChoice(branch) })).toContain("I have passed out. I want a job-skill course");
  });
  it("has directions only when the address is known", () => {
    expect(directionsUrl(branch)).toMatch(/^https:\/\/www\.google\.com\/maps\/search\//);
    expect(directionsUrl({ ...branch, address: null })).toBeNull();
    expect(directionsUrl({ ...branch, mapUrl: "https://maps.app.goo.gl/test" })).toBe("https://maps.app.goo.gl/test");
  });
});

describe("enquirySchema: admission form", () => {
  const ok = { form: "admission", name: "Test Student", mobile: "9876543210", isMinor: false, consent: true, channel: "form", level: "diploma", stream: "Diploma CSE", interest: "TG ECET coaching", branch: "malakpet" };
  const fields = (v: object) => enquirySchema.safeParse({ ...ok, ...v }).error?.issues.map((i) => i.path[0]);
  it("needs the three choices; the other forms do not", () => {
    expect(enquirySchema.safeParse(ok).success).toBe(true);
    expect(fields({ stream: undefined, interest: " ", branch: null })).toEqual(["study", "interest", "branch"]);
    expect(enquirySchema.safeParse({ ...ok, form: undefined, stream: undefined, interest: undefined, branch: null }).success).toBe(true);
  });
  it("takes names in English, Urdu, Hindi and Telugu, not numbers or links", () => {
    for (const name of ["Md. Sa'ad Al-Amin", "محمد احمد", "अहमद ख़ान", "మహేష్ కుమార్"]) expect(fields({ name }), name).toBeUndefined();
    for (const name of ["12345", "http://x.in", "A", "--", "x".repeat(61)]) expect(fields({ name }), name).toEqual(["name"]);
  });
});

describe("notifyOffice", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });
  const enquiry = { publicId: "AIE-2026-0001", study: "diploma / Diploma CSE", interest: "TG ECET coaching" };
  it("does nothing until the email settings are filled", async () => {
    const { notifyOffice } = await import("@/lib/notify");
    const send = vi.fn();
    vi.stubGlobal("fetch", send);
    expect(await notifyOffice(enquiry)).toBe(false);
    expect(send).not.toHaveBeenCalled();
  });
  it("sends the number, and a mail failure never throws", async () => {
    const { notifyOffice } = await import("@/lib/notify");
    vi.stubEnv("RESEND_API_KEY", "test");
    vi.stubEnv("ENQUIRY_EMAIL_FROM", "from@example.com");
    vi.stubEnv("ENQUIRY_EMAIL_TO", "a@example.com, b@example.com");
    const send = vi.fn().mockResolvedValue(new Response("{}"));
    vi.stubGlobal("fetch", send);
    expect(await notifyOffice(enquiry)).toBe(true);
    const body = JSON.parse(send.mock.calls[0]![1].body);
    expect(body.to).toEqual(["a@example.com", "b@example.com"]);
    expect(body.text).toContain("AIE-2026-0001");
    send.mockRejectedValue(new Error("offline"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await notifyOffice(enquiry)).toBe(false);
  });
});
