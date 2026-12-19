import { describe, expect, it } from "vitest";
import { branchesOf, CHAIRMAN, filterByBranch, filterByStream, initials, isManagingDirector, showingText, streamsOf } from "@/features/about/about";
import {
  changedExams,
  fmtDate,
  fmtMarks,
  lookupSchema,
  filterToppers,
  podium,
  TOPPER_COURSE_META,
  TOPPER_COURSES,
  topperBranches,
  topperGroup,
  type AieExam,
  type Topper,
} from "@/features/results/results";
import { FALLBACK_CATALOG } from "@/features/programs/catalog";
import { FALLBACK_ABOUT, FALLBACK_RESULTS } from "@/lib/data/fallbacks";
import { testLookup } from "@/lib/data/test-catalog";

describe("About", () => {
  it("the 2026-2027 faculty lists: 16 Malakpet + 10 Mehdipatnam teachers, 4 office, the Managing Director; no photos, topics or consent", () => {
    const by = (staff: string) => FALLBACK_ABOUT.teachers.filter((t) => t.staff === staff);
    expect(by("teaching")).toHaveLength(26);
    expect(by("teaching").filter((t) => t.branch === "Mehdipatnam")).toHaveLength(10);
    expect(by("teaching").every((t) => t.branch)).toBe(true);
    expect([...by("office"), ...by("leader")].every((t) => t.branch === null)).toBe(true);
    expect(by("office").map((t) => t.name)).toEqual(["Mr. Mohammed Aman", "Mr. Mohammed Muzammil", "Mr. Fazil", "Mr. Majid"]);
    expect(by("leader").map((t) => t.name)).toEqual(["Mr. Mohammed Rasool"]);
    expect(FALLBACK_ABOUT.teachers.every((t) => !t.photoUrl && t.topics.length === 0 && !t.profileConsent)).toBe(true);
    expect(new Set(FALLBACK_ABOUT.teachers.map((t) => t.slug)).size).toBe(FALLBACK_ABOUT.teachers.length);
  });

  it("stream chips and filtering by what teachers take", () => {
    const teaching = FALLBACK_ABOUT.teachers.filter((t) => t.staff === "teaching");
    expect(streamsOf(teaching)).toEqual(["school", "intermediate", "diploma", "engineering", "eapcet", "courses"]);
    expect(filterByStream(teaching, "eapcet").map((t) => t.slug)).toEqual(["abdur-rahman", "abdul-rasheed", "sami-bipc", "abdul-waseem", "mohd-mazhar", "mudassir"]);
    expect(filterByStream(teaching, "all")).toHaveLength(26);
    expect(branchesOf(teaching)).toEqual(["Malakpet (Chaderghat)", "Mehdipatnam"]);
    expect(filterByBranch(filterByStream(teaching, "eapcet"), "Mehdipatnam").map((t) => t.slug)).toEqual(["abdul-waseem", "mohd-mazhar", "mudassir"]);
  });

  it("initials skip titles", () => {
    expect(initials("Mr. Mohammed Rasool")).toBe("MR");
    expect(initials("Mr. Wajid")).toBe("W");
    expect(initials("Er. Salman Ahmed")).toBe("SA");
  });

  it("one Managing Director (Mr. Mohammed Rasool) beside the Chairman", () => {
    expect(FALLBACK_ABOUT.teachers.filter(isManagingDirector).map((t) => t.name)).toEqual(["Mr. Mohammed Rasool"]);
    expect(CHAIRMAN.role).toBe("Chairman");
  });

  it("live text", () => {
    expect(showingText(1)).toBe("Showing 1 teacher");
    expect(showingText(4)).toBe("Showing 4 teachers");
  });
});

describe("Results", () => {
  it("no exams or toppers without data; the three real reviews are built in", () => {
    expect(FALLBACK_RESULTS.exams).toEqual([]);
    expect(FALLBACK_RESULTS.toppers).toEqual([]);
    expect(FALLBACK_RESULTS.reviews.map((r) => r.author)).toEqual(["Al Haseeb", "Hashim Ali Khan", "Ali Abdulhameed"]);
  });

  it("finds new exams and changed statuses", () => {
    const exam = (code: string, status: AieExam["status"]): AieExam => ({ code, name: code, audience: null, heldOn: "2026-11-20", status });
    const a = [exam("ut-1", "awaited"), exam("ut-2", "awaited")];
    expect(changedExams(a, [exam("ut-1", "out"), a[1]!])).toEqual(["ut-1"]);
    expect(changedExams(a, [exam("ut-3", "awaited"), ...a])).toEqual(["ut-3"]);
    expect(changedExams(a, a)).toEqual([]);
  });

  it("podium only with ranks 1, 2 and 3, in 2-1-3 order", () => {
    const t = (rank: number, exam = "X"): Topper => ({ id: `${exam}${rank}`, name: `N${rank}`, exam, year: 2026, marks: "1", rank, photoUrl: null, course: "diploma", branch: "cse" });
    const g = topperGroup([t(3), t(1), t(2), t(1, "Y")], 2026, "X");
    expect(g.map((x) => x.rank)).toEqual([1, 2, 3]);
    expect(podium(g)!.map((x) => x.rank)).toEqual([2, 1, 3]);
    expect(podium(g.slice(0, 2))).toBeNull();
    // two rank 1s (All branches): no podium, simple cards
    expect(podium([...g, { ...t(1), id: "civil1", branch: "civil" }])).toBeNull();
  });

  it("toppers filter: course + branch, branches from the site's streams", () => {
    const t = (id: string, course: Topper["course"], branch: string | null): Topper => ({ id, name: id, exam: "X", year: 2026, marks: "1", rank: 1, photoUrl: null, course, branch });
    const all = [t("a", "diploma", "cse"), t("b", "diploma", "civil"), t("c", "ecet", "cse"), t("d", null, null), t("e", "eapcet", "agri")];
    expect(filterToppers(all, "diploma", "all").map((x) => x.id)).toEqual(["a", "b"]);
    expect(filterToppers(all, "diploma", "civil").map((x) => x.id)).toEqual(["b"]);
    expect(filterToppers(all, "ecet", "all").map((x) => x.id)).toEqual(["c"]);

    const streams = { diploma: FALLBACK_CATALOG.streams.diploma, intermediate: FALLBACK_CATALOG.streams.intermediate };
    const b = topperBranches(streams, all);
    expect(TOPPER_COURSES.map((c) => TOPPER_COURSE_META[c].label)).toEqual(["Diploma", "Intermediate", "ECET", "EAPCET"]);
    expect(b.diploma.map((x) => x.slug)).toEqual(["cse", "civil", "mechanical", "eee", "ece", "ai"]);
    expect(b.ecet).toEqual(b.diploma);
    expect(b.intermediate.map((x) => x.name)).toEqual(["MPC", "CEC", "BiPC"]);
    // EAPCET: MPC and BiPC only; a branch used by a topper but not listed is added, never hidden
    expect(b.eapcet.map((x) => x.slug)).toEqual(["mpc", "bipc", "agri"]);
  });

  it("lookup needs ID + date of birth + 4 digits", () => {
    expect(lookupSchema.safeParse({ id: "AIE-123", dob: "2008-01-15", last4: "1234" }).success).toBe(true);
    expect(lookupSchema.safeParse({ id: "AIE-123" }).success).toBe(false);
    expect(lookupSchema.safeParse({ id: "AIE-123", dob: "2008-01-15", last4: "12" }).success).toBe(false);
    expect(lookupSchema.safeParse({ id: "a b", dob: "2008-01-15", last4: "1234" }).success).toBe(false);
  });

  it("test lookup: same answer for unknown ID and wrong details; 5 fails lock", () => {
    expect(testLookup("NOPE-1", "2008-01-15", "1234").status).toBe("failed");
    expect(testLookup("TEST-001", "2008-01-15", "0000").status).toBe("failed");
    for (let i = 0; i < 3; i++) testLookup("LOCK-1", "2000-01-01", "0000");
    expect(testLookup("LOCK-1", "2000-01-01", "0000").status).toBe("failed");
    expect(testLookup("LOCK-1", "2000-01-01", "0000").status).toBe("locked");
    expect(testLookup("test-001", "2008-01-15", "1234").status).toBe("ok");
  });

  it("formats marks and dates", () => {
    expect(fmtMarks(42)).toBe("42");
    expect(fmtMarks(37.5)).toBe("37.5");
    expect(fmtDate("2026-11-20")).toBe("20 Nov 2026");
  });
});

describe("rate limit", () => {
  it("allows 10 requests in 10 minutes, blocks the 11th, frees up after the window", async () => {
    const { createLimiter } = await import("@/lib/security/rate-limit");
    let t = 0;
    const limited = createLimiter(10, 600_000, () => t);
    for (let i = 0; i < 10; i++) expect(limited("1.2.3.4")).toBe(false);
    expect(limited("1.2.3.4")).toBe(true);
    expect(limited("5.6.7.8")).toBe(false);
    t = 600_001;
    expect(limited("1.2.3.4")).toBe(false);
  });
});
