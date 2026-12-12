import { describe, expect, it } from "vitest";
import { FALLBACK_CATALOG } from "@/features/programs/catalog";
import {
  availableTimings,
  computeTotal,
  defaultSelection,
  formatINR,
  groupIndian,
  parseSelection,
  selectionToQuery,
  ticketCode,
  ticketLines,
  visibleSubjects,
  whatsappTicketMessage,
} from "@/features/programs/ticket";
import { TEST_CATALOG } from "@/lib/data/test-catalog";
import { enquirySchema } from "@/lib/validation/enquiry";

const cat = TEST_CATALOG;

describe("Programs: step 1 per level (fallback lists)", () => {
  it("school = SSC/ICSE/CBSE, inter = MPC/MEC/CEC, diploma + B.E = 6 branches", () => {
    const names = (l: keyof typeof FALLBACK_CATALOG.streams) => FALLBACK_CATALOG.streams[l].map((s) => s.name);
    expect(names("school")).toEqual(["SSC", "ICSE", "CBSE"]);
    expect(names("intermediate")).toEqual(["MPC", "MEC", "CEC"]);
    expect(names("diploma")).toEqual(["CSE", "Civil", "Mechanical", "EEE", "ECE", "AI"]);
    expect(names("engineering")).toEqual(names("diploma"));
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
    const q = "level=diploma&stream=cse&sem=3&s=101,102&t=night&b=malakpet";
    const sel = parseSelection(new URLSearchParams(q), cat);
    expect(sel).toMatchObject({ level: "diploma", stream: "cse", semester: 3, subjectIds: [101, 102], timing: "night", branch: "malakpet" });
    expect(selectionToQuery(sel)).toBe(q);
  });

  it("drops unknown or hidden values", () => {
    const sel = parseSelection(new URLSearchParams("level=nope&stream=zzz&sem=99&s=101,103,999&t=x&b=nowhere"), cat);
    expect(sel.level).toBe("diploma");
    expect(sel.stream).toBe("cse");
    expect(sel.semester).toBeNull();
    expect(sel.subjectIds).toEqual([101, 103]); // all semesters -> both visible
    expect(sel.timing).toBeNull();
    expect(sel.branch).toBe("malakpet");
  });

  it("old Home link stream=mec-cec opens MEC", () => {
    expect(parseSelection(new URLSearchParams("level=intermediate&stream=mec-cec"), cat).stream).toBe("mec");
  });

  it("semester filter keeps null-semester subjects", () => {
    const ids = visibleSubjects(cat, { level: "diploma", stream: "cse", semester: 4 }).map((s) => s.id);
    expect(ids).toEqual([103, 104]);
  });
});

describe("Programs: timings", () => {
  it("branch without batch data shows all three; with data only active ones", () => {
    const base = defaultSelection(cat, "diploma");
    expect(availableTimings(cat, { ...base, branch: "malakpet" })).toEqual(["night", "day", "job"]);
    expect(availableTimings(cat, { ...base, branch: "test-branch" })).toEqual(["night"]);
    expect(availableTimings(cat, { ...defaultSelection(cat, "engineering"), branch: "test-branch" })).toEqual(["night", "day"]);
  });
});

describe("Programs: WhatsApp message + ticket code", () => {
  it("carries every choice", () => {
    const sel = parseSelection(new URLSearchParams("level=diploma&stream=cse&s=101,104&t=night&b=malakpet&c=Maths"), cat);
    expect(ticketLines(cat, sel).map((l) => l.name)).toEqual(["Test Subject A", "Test Subject D", "Maths"]);
    const msg = whatsappTicketMessage(cat, sel);
    expect(msg).toBe(
      [
        "Hello AIE, I want admission.",
        "Level: Diploma",
        "Stream: CSE",
        "Subjects: Test Subject A, Test Subject D, Maths",
        "Timing: Night tuition",
        "Branch: Malakpet (Chaderghat)",
        `Ticket: ${ticketCode(sel)}`,
      ].join("\n"),
    );
    expect(ticketCode(sel)).toMatch(/^T-[0-9A-Z]{6}$/);
    expect(ticketCode({ ...sel, subjectIds: [104, 101] })).toBe(ticketCode(sel));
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
