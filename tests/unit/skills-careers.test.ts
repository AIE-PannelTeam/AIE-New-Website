import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const skills = await import("@/features/skills/skills");
const { FALLBACK_SKILLS, parseWeeks } = await import("@/lib/data/skills");
const careers = await import("@/features/careers/careers");
const { FALLBACK_CAREERS } = await import("@/lib/data/careers");

describe("skill courses", () => {
  it("the 12 verified courses, spelled right, with their days", () => {
    const list = FALLBACK_SKILLS.courses.map((c) => `${c.department}|${c.name}|${c.days}`);
    expect(list).toEqual([
      "Computer|HTML & CSS|60",
      "Computer|Python & Java|60",
      "Computer|MySQL & PHP|60",
      "Computer|Web Designing|30",
      "Civil|AutoCAD BIM|30",
      "Civil|E-TABS|30",
      "Civil|Quantity Survey|30",
      "Civil|Total Station Survey|30",
      "Mechanical|AutoCAD 2D/3D|30",
      "Mechanical|ANSYS|30",
      "Mechanical|HVAC|30",
      "Mechanical|MEP|30",
    ]);
    expect(new Set(FALLBACK_SKILLS.courses.map((c) => c.slug)).size).toBe(12);
    expect(FALLBACK_SKILLS.courses.every((c) => c.weeks.length === 0 && c.nextBatch === null)).toBe(true);
  });

  it("card line: days and fee, or Fee on request", () => {
    expect(skills.courseMeta({ days: 60, fee: 10000 })).toBe("60 days · ₹10,000");
    expect(skills.courseMeta({ days: null, fee: null })).toBe("Fee on request");
  });

  it("slugs", () => {
    expect(skills.slugify("AutoCAD 2D/3D")).toBe("autocad-2d-3d");
    expect(skills.slugify("HTML & CSS")).toBe("html-css");
  });

  it("week list: keeps good rows, drops bad ones", () => {
    expect(parseWeeks([{ title: " Basics ", topics: ["a", 3, ""] }, { title: "" }, "x", null])).toEqual([{ title: "Basics", topics: ["a"] }]);
    expect(parseWeeks({})).toEqual([]);
  });

  it("next batch: earliest from today, else an undated one", () => {
    const b = (date: string | null) => ({ date, time: null, branch: "B" });
    expect(skills.pickNextBatch([b("2027-03-01"), b("2027-01-10"), b("2026-01-01")], "2027-01-01")?.date).toBe("2027-01-10");
    expect(skills.pickNextBatch([b("2026-01-01"), b(null)], "2027-01-01")?.date).toBeNull();
    expect(skills.pickNextBatch([b("2026-01-01")], "2027-01-01")).toBeNull();
  });

  it("dates read in IST", () => {
    expect(skills.todayIst(Date.parse("2027-01-01T19:00:00Z"))).toBe("2027-01-02");
    expect(skills.formatDate("2027-01-12")).toBe("12 Jan 2027");
  });
});

describe("career guidance", () => {
  const { branches } = FALLBACK_CAREERS;

  it("the 10 links from the prompt, no duplicates", () => {
    const edges = careers.edgesOf(branches).map((e) => e.join("-"));
    expect(edges).toHaveLength(10);
    for (const pair of [
      "cse-it",
      "ai-ml-cse",
      "cse-data-science",
      "cse-ece",
      "ece-eee",
      "eee-mechanical",
      "civil-mechanical",
      "aeronautical-ai-ml",
      "ece-iot",
      "cse-mechanical",
    ]) {
      expect(edges).toContain(pair);
    }
  });

  it("only CSE has published content; no salary or demand claims anywhere", () => {
    expect(branches.filter(careers.hasContent).map((b) => b.slug)).toEqual(["cse"]);
    const text = JSON.stringify(branches);
    expect(text).not.toMatch(/₹|lakh|LPA|salary|demand/i);
  });

  it("search and filter", () => {
    const cse = branches.find((b) => b.slug === "cse")!;
    expect(careers.matches(cse, "dbms", "all")).toBe(true);
    expect(careers.matches(cse, "", "core")).toBe(false);
    expect(careers.matches(cse, "computer", "software")).toBe(true);
  });

  it("camera keeps every star and label inside the frame", () => {
    for (const b of branches) {
      const { tx, ty, scale } = careers.cameraFor(b, branches);
      expect(scale).toBeGreaterThanOrEqual(1);
      expect(scale).toBeLessThanOrEqual(1.15);
      for (const n of branches) {
        const sx = careers.MAP_W / 2 + scale * (n.x - careers.MAP_W / 2) + tx;
        const sy = careers.MAP_H / 2 + scale * (n.y - careers.MAP_H / 2) + ty;
        expect(sx - scale * Math.max(n.r, 50)).toBeGreaterThanOrEqual(-0.01);
        expect(sx + scale * Math.max(n.r, 50)).toBeLessThanOrEqual(careers.MAP_W + 0.01);
        expect(sy - scale * n.r).toBeGreaterThanOrEqual(-0.01);
        expect(sy + scale * (n.r + 30)).toBeLessThanOrEqual(careers.MAP_H + 0.01);
      }
    }
  });

  it("background stars are the same on server and client", () => {
    expect(careers.makeStars(70)).toEqual(careers.makeStars(70));
    expect(careers.makeStars(70)).toHaveLength(70);
  });

  it("12 documents, 7 steps, all from the prompt", () => {
    expect(FALLBACK_CAREERS.documents).toHaveLength(12);
    expect(FALLBACK_CAREERS.steps.map((s) => s.title)).toEqual([
      "Pay fee",
      "Slot booking",
      "Certificate verification",
      "Candidate registration",
      "Option entry",
      "Print saved options",
      "Log out properly",
    ]);
  });
});
