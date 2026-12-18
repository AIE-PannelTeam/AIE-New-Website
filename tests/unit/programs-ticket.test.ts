import { describe, expect, it } from "vitest";
import { DIPLOMA_SCHEMES, FALLBACK_CATALOG, LEVEL_TIMINGS, withSkillCourses } from "@/features/programs/catalog";
import { BOARD_SUBJECTS } from "@/features/programs/boardSubjects";
import { DIPLOMA_SYLLABUS } from "@/features/programs/diplomaSyllabus";
import {
  availableTimings,
  chosenTiming,
  computeTotal,
  defaultSelection,
  formatINR,
  groupIndian,
  parseSelection,
  selectionToQuery,
  studyDetail,
  ticketCode,
  ticketLines,
  visibleSubjects,
  whatsappTicketMessage,
} from "@/features/programs/ticket";
import { TEST_CATALOG } from "@/lib/data/test-catalog";
import { enquirySchema } from "@/lib/validation/enquiry";

const cat = TEST_CATALOG;

describe("Programs: step 1 per level (fallback lists)", () => {
  it("school = SSC/ICSE/CBSE, inter = MPC/CEC/BiPC, diploma + B.E = 6 branches, Degree = computer courses, Job Skills = 3 departments", () => {
    const names = (l: keyof typeof FALLBACK_CATALOG.streams) => FALLBACK_CATALOG.streams[l].map((s) => s.name);
    expect(names("school")).toEqual(["SSC", "ICSE", "CBSE"]);
    expect(names("intermediate")).toEqual(["MPC", "CEC", "BiPC"]);
    expect(names("diploma")).toEqual(["CSE", "Civil", "Mechanical", "EEE", "ECE", "AI"]);
    expect(names("engineering")).toEqual(names("diploma"));
    expect(names("degree")).toEqual(["BCA", "B.Sc Computer Science", "B.Sc Data Science", "B.Sc AI & ML", "B.Com Computers"]);
    expect(names("skill")).toEqual(["Computer Science", "Civil", "Mechanical"]);
  });
});

describe("School and Intermediate subjects", () => {
  it("every board and stream has its list, and they are in the fallback catalog", () => {
    expect(BOARD_SUBJECTS.map(([l, st]) => `${l}/${st}`)).toEqual(["school/ssc", "school/icse", "school/cbse", "intermediate/mpc", "intermediate/bipc", "intermediate/cec"]);
    const vis = (level: "school" | "intermediate", stream: string) =>
      visibleSubjects(FALLBACK_CATALOG, { level, stream, scheme: null, semester: null }).map((s) => s.name);
    expect(vis("intermediate", "bipc")).toEqual(["Botany", "Zoology", "Physics", "Chemistry", "English", "Second Language"]);
    expect(vis("school", "cbse")).toEqual(["English", "Hindi", "Mathematics", "Science", "Social Science"]);
  });
});

describe("Diploma syllabus (SBTET PDFs)", () => {
  const rows = (scheme: string, branch: string, sem: number) => DIPLOMA_SYLLABUS.filter((r) => r[0] === scheme && r[1] === branch && r[2] === sem);

  it("C24: semesters 1-6 for all six branches; 6 subjects, semester 5 has 4 + electives, semester 6 is industrial training", () => {
    for (const b of ["cse", "civil", "mechanical", "eee", "ece", "ai"]) {
      for (const sem of [1, 2, 3, 4]) expect(rows("c24", b, sem), `${b} ${sem}`).toHaveLength(6);
      expect(rows("c24", b, 5).filter((r) => r[5] === "theory"), b).toHaveLength(4);
      expect(rows("c24", b, 5).filter((r) => r[5] === "elective"), b).toHaveLength(4);
      expect(rows("c24", b, 6).map((r) => r[4]), b).toEqual(["Industrial Training"]);
    }
  });

  it("C26: 1st year, then semesters 3-6 (no semester 2)", () => {
    for (const b of ["cse", "civil", "mechanical", "eee", "ece", "ai"]) {
      expect(rows("c26", b, 1), b).toHaveLength(6);
      expect(rows("c26", b, 2), b).toHaveLength(0);
      for (const sem of [3, 4]) expect(rows("c26", b, sem), `${b} ${sem}`).toHaveLength(5);
      expect(rows("c26", b, 5).filter((r) => r[5] === "theory"), b).toHaveLength(3);
      expect(rows("c26", b, 6).map((r) => r[4]), b).toEqual(["Industrial Training"]);
    }
  });

  it("subjects only: no labs, drawing practicals or project work", () => {
    expect(DIPLOMA_SYLLABUS.filter((r) => /\bLab\b|Project Work|Drawing/i.test(r[4]))).toEqual([]);
    expect(DIPLOMA_SYLLABUS.every((r) => r[5] === "theory" || r[5] === "elective")).toBe(true);
  });

  it("codes are unique within a semester, and the schemes offer exactly what is in the data", () => {
    const keys = DIPLOMA_SYLLABUS.map((r) => `${r[0]}|${r[1]}|${r[2]}|${r[3]}`);
    expect(new Set(keys).size).toBe(keys.length);
    for (const sch of DIPLOMA_SCHEMES) {
      const inData = [...new Set(DIPLOMA_SYLLABUS.filter((r) => r[0] === sch.slug).map((r) => r[2]))].sort();
      expect(sch.semesters.map((x) => x.value)).toEqual(inData);
    }
  });

  it("known rows", () => {
    expect(rows("c24", "cse", 3).map((r) => r[3])).toContain("CS-303");
    expect(rows("c24", "civil", 4).find((r) => r[3] === "CE-402")?.[4]).toBe("Reinforced Concrete Structures");
    expect(rows("c26", "mechanical", 1).find((r) => r[3] === "CS-115")?.[4]).toBe("Fundamentals of Python and IoT Programming");
    expect(rows("c26", "civil", 5).find((r) => r[3] === "CE-503")?.[4]).toBe("Prestressing, Precast and PEB Structures");
    expect(rows("c26", "ai", 5).filter((r) => r[5] === "elective").map((r) => r[3])).toEqual(["AI-504A", "CS-504B", "SC-504C", "AI-505A", "CS-505B"]);
  });
});

describe("Programs: total", () => {
  it("per_subject sums; per_month and full_course stay separate", () => {
    expect(computeTotal([])).toEqual({ status: "empty" });
    expect(computeTotal([{ fee: 4000, unit: "per_subject" }, { fee: 3500, unit: "per_subject" }])).toEqual({
      status: "ok",
      parts: [{ unit: "per_subject", amount: 7500 }],
    });
    expect(computeTotal([{ fee: 2500, unit: "per_month" }])).toEqual({ status: "ok", parts: [{ unit: "per_month", amount: 2500 }] });
    expect(computeTotal([{ fee: 30000, unit: "full_course" }])).toEqual({ status: "ok", parts: [{ unit: "full_course", amount: 30000 }] });
    expect(
      computeTotal([
        { fee: 2500, unit: "per_month" },
        { fee: 4000, unit: "per_subject" },
      ]),
    ).toEqual({
      status: "ok",
      parts: [
        { unit: "per_subject", amount: 4000 },
        { unit: "per_month", amount: 2500 },
      ],
    });
  });

  it("any missing fee -> Fee on request (never a guessed total)", () => {
    expect(computeTotal([{ fee: 3000, unit: "per_subject" }, { fee: null, unit: "per_subject" }])).toEqual({ status: "request" });
  });

  it("Indian number format", () => {
    expect(formatINR(12000)).toBe("₹12,000");
    expect(groupIndian(1234567)).toBe("12,34,567");
    expect(groupIndian(999)).toBe("999");
    expect(groupIndian(1500.5)).toBe("1,500.50");
  });
});

describe("Programs: selection <-> URL", () => {
  it("round-trips through the query string", () => {
    const q = "level=diploma&stream=cse&sch=c24&sem=3&s=101,102&b=malakpet";
    const sel = parseSelection(new URLSearchParams(q), cat);
    expect(sel).toMatchObject({ level: "diploma", stream: "cse", scheme: "c24", semester: 3, subjectIds: [101, 102], branch: "malakpet" });
    expect(selectionToQuery(sel)).toBe(q);
  });

  it("drops unknown or hidden values", () => {
    const sel = parseSelection(new URLSearchParams("level=nope&stream=zzz&sch=c99&sem=3&s=101,103,999&t=job&b=nowhere"), cat);
    expect(sel.level).toBe("diploma");
    expect(sel.stream).toBe("");
    expect(sel.scheme).toBeNull();
    expect(sel.semester).toBeNull(); // no scheme -> no semester
    expect(sel.subjectIds).toEqual([]);
    expect(sel.timing).toBeNull(); // job-skill is not on this page any more
    expect(sel.branch).toBe("malakpet");
  });

  it("nothing is ticked for the student: a semester link without subjects has none", () => {
    expect(parseSelection(new URLSearchParams("level=diploma&stream=cse&sch=c24&sem=3"), cat).subjectIds).toEqual([]);
  });

  it("C26 has a 1st year and no semester 2", () => {
    expect(parseSelection(new URLSearchParams("level=diploma&stream=cse&sch=c26&sem=2"), cat).semester).toBeNull();
    expect(parseSelection(new URLSearchParams("level=diploma&stream=cse&sch=c26&sem=1"), cat).semester).toBe(1);
    expect(studyDetail(cat, parseSelection(new URLSearchParams("level=diploma&stream=cse&sch=c26&sem=1"), cat))).toBe("C26 · 1st Year");
  });

  it("old Home link stream=mec-cec opens CEC; MEC is gone", () => {
    expect(parseSelection(new URLSearchParams("level=intermediate&stream=mec-cec"), cat).stream).toBe("cec");
    expect(parseSelection(new URLSearchParams("level=intermediate&stream=mec"), cat).stream).toBe("mpc");
  });

  it("Diploma shows a semester's subjects only once scheme, branch and semester are picked", () => {
    const base = { level: "diploma" as const, stream: "cse", scheme: "c24", semester: 3 };
    expect(visibleSubjects(cat, base).map((s) => s.id)).toEqual([101, 102, 104]);
    expect(visibleSubjects(cat, { ...base, semester: null })).toEqual([]);
    expect(visibleSubjects(cat, { ...base, scheme: null })).toEqual([]);
    expect(visibleSubjects(cat, { ...base, scheme: "c26", semester: 1 }).map((s) => s.id)).toEqual([107]);
  });

  it("Diploma subjects come with their kind: theory to tap, electives to pick", () => {
    expect(visibleSubjects(cat, { level: "diploma", stream: "cse", scheme: "c24", semester: 3 }).map((s) => s.kind)).toEqual(["theory", "theory", "elective"]);
  });
});

describe("Programs: Job Skills tab", () => {
  it("takes the Skills page courses with their fee (full course) and days, by department", () => {
    const c = withSkillCourses(FALLBACK_CATALOG, [
      { name: "HTML & CSS", department: "Computer", days: 60, fee: 10000 },
      { name: "E-TABS", department: "Civil", days: 30, fee: 10000 },
      { name: "Unknown", department: "Other", days: null, fee: null },
    ]);
    const skill = c.subjects.filter((s) => s.level === "skill");
    expect(skill.map((s) => [s.id, s.stream, s.name, s.fee, s.unit, s.batchDays])).toEqual([
      [20001, "cse", "HTML & CSS", 10000, "full_course", 60],
      [20002, "civil", "E-TABS", 10000, "full_course", 30],
    ]);
    expect(visibleSubjects(c, { level: "skill", stream: "civil", scheme: null, semester: null }).map((s) => s.name)).toEqual(["E-TABS"]);
  });
});

describe("Programs: timings", () => {
  it("Degree: day college and tuition; every other level: tuition, taken by itself", () => {
    expect(LEVEL_TIMINGS.degree).toEqual(["day", "night"]);
    expect(LEVEL_TIMINGS.skill).toEqual(["job"]);
    expect(chosenTiming(cat, defaultSelection(cat, "skill"))).toBe("job");
    for (const l of ["school", "intermediate", "diploma", "engineering"] as const) {
      const sel = defaultSelection(cat, l);
      expect(availableTimings(cat, sel)).toEqual(["night"]);
      expect(chosenTiming(cat, sel)).toBe("night");
    }
    const degree = defaultSelection(cat, "degree");
    expect(availableTimings(cat, degree)).toEqual(["night", "day"]);
    expect(chosenTiming(cat, degree)).toBeNull();
    expect(chosenTiming(cat, { ...degree, timing: "day" })).toBe("day");
  });

  it("batch data at a branch narrows it down", () => {
    expect(availableTimings(cat, { ...defaultSelection(cat, "degree"), branch: "test-branch" })).toEqual(["night"]);
  });
});

describe("Programs: WhatsApp message + ticket code", () => {
  it("carries every choice", () => {
    const sel = parseSelection(new URLSearchParams("level=diploma&stream=cse&sch=c24&sem=3&s=101,104&b=malakpet&c=Maths"), cat);
    expect(ticketLines(cat, sel).map((l) => l.name)).toEqual(["Test Subject A", "Test Subject D", "Maths"]);
    const msg = whatsappTicketMessage(cat, sel);
    expect(msg).toBe(
      [
        "Hello AIE, I want admission.",
        "Level: Diploma (C24 · Semester 3)",
        "Stream: CSE",
        "Subjects: Test Subject A, Test Subject D, Maths",
        "Timing: Tuition",
        "Branch: Malakpet (Chaderghat)",
        `Ticket: ${ticketCode(sel)}`,
      ].join("\n"),
    );
    expect(ticketCode(sel)).toMatch(/^T-[0-9A-Z]{6}$/);
    expect(ticketCode({ ...sel, subjectIds: [104, 101] })).toBe(ticketCode(sel));
    expect(ticketCode({ ...sel, scheme: "c26" })).not.toBe(ticketCode(sel));
  });
});

describe("Enquiry validation", () => {
  const ok = { name: "Test Student", mobile: "+91 98765 43210", isMinor: false, consent: true, channel: "whatsapp" } as const;

  it("normalises the mobile and needs consent", () => {
    expect(enquirySchema.parse(ok).mobile).toBe("9876543210");
    expect(enquirySchema.safeParse({ ...ok, consent: false }).success).toBe(false);
    expect(enquirySchema.safeParse({ ...ok, mobile: "12345" }).success).toBe(false);
  });

  it("under-18 needs guardian name + mobile", () => {
    expect(enquirySchema.safeParse({ ...ok, isMinor: true }).success).toBe(false);
    expect(enquirySchema.safeParse({ ...ok, isMinor: true, guardianName: "Test Parent", guardianMobile: "9123456780" }).success).toBe(true);
  });

  it("honeypot filled -> rejected", () => {
    const r = enquirySchema.safeParse({ ...ok, company: "spam" });
    expect(r.success).toBe(false);
  });
});
