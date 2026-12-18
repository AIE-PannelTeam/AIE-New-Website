import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { examStartMs, getCountdown, sortChapters, subjectsFor, examYear } = await import("@/features/entrance/exams");
const { renderMathText } = await import("@/lib/math/render");
const { buildEntrance, FALLBACK_RAW } = await import("@/lib/data/entrance");

const IST = (iso: string) => Date.parse(`${iso}+05:30`);

describe("countdown (Asia/Kolkata)", () => {
  it("counts to 00:00 IST on the exam day, whatever the visitor's timezone", () => {
    expect(examStartMs("2027-05-10")).toBe(IST("2027-05-10T00:00:00"));
    const cd = getCountdown("2027-05-10", IST("2027-05-08T22:30:15"));
    expect(cd).toEqual({ kind: "future", days: 1, hours: 1, minutes: 29, seconds: 45 });
  });

  it("no date -> to be announced; malformed -> to be announced", () => {
    expect(getCountdown(null, Date.now())).toEqual({ kind: "tba" });
    expect(getCountdown("10/05/2027", Date.now())).toEqual({ kind: "tba" });
  });

  it("exam day -> today; from the next IST midnight -> past", () => {
    expect(getCountdown("2027-05-10", IST("2027-05-10T00:00:00")).kind).toBe("today");
    expect(getCountdown("2027-05-10", IST("2027-05-10T23:59:59")).kind).toBe("today");
    expect(getCountdown("2027-05-10", IST("2027-05-11T00:00:00")).kind).toBe("past");
  });

  it("year comes from the date", () => {
    expect(examYear("2027-05-10")).toBe("2027");
    expect(examYear(null)).toBeNull();
  });
});

describe("heat map ordering", () => {
  const ch = (name: string, priority: 1 | 2 | 3 | null, subject = "Maths") => ({
    id: name,
    subject,
    name,
    priority,
    subtopics: [],
    notesUrl: null,
    practiceUrl: null,
  });

  it("first, next, later, then unset; office order kept inside a level", () => {
    const out = sortChapters([ch("a", 1), ch("b", null), ch("c", 3), ch("d", 2), ch("e", 3)]).map((c) => c.name);
    expect(out).toEqual(["c", "e", "d", "a", "b"]);
  });

  it("subject chips: fixed list first, then subjects that have chapters", () => {
    expect(subjectsFor(["Maths", "Physics"], [ch("x", null, "Biology"), ch("y", null, "Maths")])).toEqual(["Maths", "Physics", "Biology"]);
    expect(subjectsFor([], [])).toEqual([]);
  });
});

describe("maths text", () => {
  it("escapes plain text and typesets $...$", () => {
    const html = renderMathText(`<img src=x onerror=alert(1)> and $|A| = 2$`);
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;img");
    expect(html).toContain('class="katex"');
  });

  it("a broken formula does not throw", () => {
    expect(() => renderMathText("$\\frac{1}{$")).not.toThrow();
  });

  it("does not allow links inside maths", () => {
    // KaTeX refuses \href (shown in red); its source only survives as annotation text
    expect(renderMathText("$\\href{javascript:alert(1)}{x}$")).not.toMatch(/<a\b|href=/);
  });
});

describe("fallback data (no database)", () => {
  const data = buildEntrance(FALLBACK_RAW);
  const eapcet = data.exams.find((e) => e.slug === "eapcet")!;

  it("no invented dates or fees", () => {
    for (const e of data.exams) {
      expect(e.date).toBeNull();
      expect(e.fee).toBeNull();
    }
  });

  it("the |adj A| question has answer B (4)", () => {
    expect(eapcet.question?.correctIndex).toBe(1);
    expect(eapcet.question?.optionsHtml).toHaveLength(4);
  });

  it("chapters have no priority, so no ranking is shown", () => {
    expect(eapcet.chapters).toHaveLength(10);
    expect(eapcet.chapters.every((c) => c.priority === null)).toBe(true);
  });

  it("ECET and POLYCET have no question and no subjects yet", () => {
    for (const slug of ["ecet", "polycet"]) {
      const e = data.exams.find((x) => x.slug === slug)!;
      expect(e.question).toBeNull();
      expect(e.subjects).toEqual([]);
    }
  });
});
