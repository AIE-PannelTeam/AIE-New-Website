import { FALLBACK_CATALOG, type Catalog } from "@/features/programs/catalog";
import type { RawEntrance } from "./entrance";
import type { SkillsData } from "@/features/skills/skills";
import type { CareersData } from "@/features/careers/careers";
import { FALLBACK_ABOUT, FALLBACK_CAREERS, FALLBACK_RESULTS, FALLBACK_SKILLS } from "./fallbacks";
import type { AboutData } from "@/features/about/about";
import type { ResultsData } from "@/features/results/results";
import type { EventsData } from "@/features/events/events";
import type { CampusData, CampusMedia, Category } from "@/features/campus/campus";
import type { AdmissionData } from "@/features/admission/admission";

/**
 * TEST DATA ONLY. Used by the e2e fixture build (AIE_TEST_CATALOG=1, built
 * into .next-e2e). Never shown on the real site: names say "Test" and the
 * normal build never sets the flag.
 */
export const isTestCatalog = () => process.env.AIE_TEST_CATALOG === "1";

export const TEST_CATALOG: Catalog = {
  ...FALLBACK_CATALOG,
  subjects: [
    // Diploma C24: semester 3 has two theory subjects (go on the ticket by themselves) and an elective
    { id: 101, level: "diploma", stream: "cse", scheme: "c24", semester: 3, code: "TS-301", kind: "theory", name: "Test Subject A", batchDays: 45, fee: 4000, unit: "per_subject" },
    { id: 102, level: "diploma", stream: "cse", scheme: "c24", semester: 3, code: "TS-302", kind: "theory", name: "Test Subject B", batchDays: 45, fee: 3500, unit: "per_subject" },
    { id: 104, level: "diploma", stream: "cse", scheme: "c24", semester: 3, code: "TS-305A", kind: "elective", name: "Test Subject D", batchDays: null, fee: 2500, unit: "per_month" },
    { id: 103, level: "diploma", stream: "cse", scheme: "c24", semester: 4, code: "TS-401", kind: "theory", name: "Test Subject C", batchDays: 40, fee: 4500, unit: "per_subject" },
    { id: 105, level: "diploma", stream: "eee", scheme: "c24", semester: 3, code: "TS-303", kind: "theory", name: "Test Subject E", batchDays: 30, fee: null, unit: "per_subject" },
    { id: 106, level: "diploma", stream: "eee", scheme: "c24", semester: 3, code: "TS-304", kind: "elective", name: "Test Subject F", batchDays: 30, fee: 3000, unit: "per_subject" },
    // C26 1st year
    { id: 107, level: "diploma", stream: "cse", scheme: "c26", semester: 1, code: "TS-101", kind: "theory", name: "Test Subject G", batchDays: null, fee: 3000, unit: "per_subject" },
  ],
  branches: [
    { slug: "malakpet", name: "Malakpet (Chaderghat)" },
    { slug: "test-branch", name: "Test Branch" },
  ],
  batches: [
    { type: "night", branch: "test-branch", level: null, stream: null },
    { type: "day_forwarding", branch: "test-branch", level: "engineering", stream: null },
  ],
};

/** Entrance page fixture: one exam per countdown state, priorities set, a test fee. */
const inDays = (n: number) => new Date(Date.now() + n * 86_400_000 + 5.5 * 3_600_000).toISOString().slice(0, 10);

export const TEST_ENTRANCE: RawEntrance = {
  exams: [
    { slug: "eapcet", name: "TG EAPCET", date: inDays(40), fee: 12345 },
    { slug: "ecet", name: "TG ECET", date: "2026-05-01", fee: null },
    { slug: "polycet", name: "POLYCET", date: null, fee: null },
  ],
  questions: {
    eapcet: {
      id: 901,
      subject: "Maths",
      topic: "Matrices",
      question: String.raw`A is a $3 \times 3$ matrix with $|A| = 2$. Then $|\operatorname{adj} A| = ?$`,
      options: ["$2$", "$4$", "$8$", "$16$"],
      correct_index: 1,
      hint: String.raw`For an $n \times n$ matrix, $|\operatorname{adj} A| = |A|^{n-1}$.`,
      solution: String.raw`$n = 3$, so $|\operatorname{adj} A| = 2^2 = 4$.`,
    },
  },
  chapters: {
    eapcet: [
      { id: "t1", subject: "Maths", name: "Test Chapter Low", priority: 1, subtopics: [], notesUrl: null, practiceUrl: null },
      { id: "t2", subject: "Maths", name: "Test Chapter High", priority: 3, subtopics: ["Test sub-topic 1", "Test sub-topic 2"], notesUrl: "/test-notes", practiceUrl: null },
      { id: "t3", subject: "Maths", name: "Test Chapter Mid", priority: 2, subtopics: [], notesUrl: null, practiceUrl: null },
      { id: "t4", subject: "Physics", name: "Test Physics Chapter", priority: null, subtopics: [], notesUrl: null, practiceUrl: null },
    ],
  },
  batchLine: "Test Branch · 6 pm",
};

// Built on call (not at import): skills.ts / careers.ts import this file too.
/** Skills fixture: the verified list + one course with a full test syllabus and a dated batch. */
export const testSkills = (): SkillsData => ({
  ...FALLBACK_SKILLS,
  courses: FALLBACK_SKILLS.courses.map((c) =>
    c.slug === "autocad-bim"
      ? {
          ...c,
          weeks: [
            { title: "Test week one", topics: ["Test topic A", "Test topic B"] },
            { title: "Test week two", topics: [] },
            { title: "Test week three", topics: [] },
            { title: "Test final project", topics: [] },
          ],
          tools: ["Test tool"],
          eligibility: "Test eligibility",
          nextBatch: { date: inDays(20), time: "Test 6 pm", branch: "Test Branch" },
        }
      : c,
  ),
  certificateNote: "Test certificate condition.",
});

/** Careers fixture: two published branches, a step with help, the counselling link. */
export const testCareers = (): CareersData => ({
  ...FALLBACK_CAREERS,
  branches: FALLBACK_CAREERS.branches.map((b) =>
    b.slug === "civil" ? { ...b, study: ["Test study"], roles: ["Test role"], after: ["Test after"], published: true } : b,
  ),
  steps: FALLBACK_CAREERS.steps.map((s, i) => (i === 0 ? { ...s, help: "Test help line for paying the fee." } : s)),
  counsellingUrl: "https://example.org/test-counselling",
});

/** Instructors fixture: the built-in list, Mr. Wajid with topics (card flips) and consent, plus one test teacher. */
export const testAbout = (): AboutData => ({
  ...FALLBACK_ABOUT,
  photoUrl: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='9'%3E%3Crect width='16' height='9' fill='gray'/%3E%3C/svg%3E",
  teachers: [
    ...FALLBACK_ABOUT.teachers.map((t) =>
      t.name === "Mr. Wajid" ? { ...t, topics: ["Test topic one", "Test topic two"], profileConsent: true } : t,
    ),
    { id: "t-test", slug: "test-teacher", name: "Test Teacher", role: "Test Faculty", qualification: "Test B.E", department: "ece", photoUrl: null, topics: [], profileConsent: false, subjects: { eapcet: "Test subject" }, staff: "teaching", branch: "Malakpet (Chaderghat)" },
  ],
});

/** Results fixture: 10 exams (newest is out, next is awaited), 3 toppers (podium) + 1 other exam, 4 reviews (marquee). */
export const testResults = (): ResultsData => ({
  ...FALLBACK_RESULTS,
  exams: Array.from({ length: 10 }, (_, i) => ({
    code: `test-exam-${10 - i}`,
    name: `Test Exam ${10 - i}`,
    audience: i === 2 ? null : "Test Batch",
    heldOn: `2026-11-${20 - i}`,
    status: i === 1 ? ("awaited" as const) : ("out" as const),
  })),
  examsUpdatedAt: "2026-12-01T10:30:00Z",
  toppers: [
    { id: "p1", name: "Test Topper One", exam: "Test Exam", year: 2026, marks: "990 / 1000", rank: 1, photoUrl: null, course: "diploma", branch: "cse" },
    { id: "p2", name: "Test Topper Two", exam: "Test Exam", year: 2026, marks: "980 / 1000", rank: 2, photoUrl: null, course: "diploma", branch: "cse" },
    { id: "p3", name: "Test Topper Three", exam: "Test Exam", year: 2026, marks: "970 / 1000", rank: 3, photoUrl: null, course: "diploma", branch: "cse" },
    { id: "p4", name: "Test Other Topper", exam: "Test Other Exam", year: 2025, marks: "95%", rank: 1, photoUrl: null, course: "diploma", branch: "civil" },
    { id: "p5", name: "Test Inter Topper", exam: "Test Inter Exam", year: 2026, marks: "470 / 470", rank: 1, photoUrl: null, course: "intermediate", branch: "mpc" },
  ],
  reviews: [1, 2, 3, 4].map((n) => ({ id: `r${n}`, author: `Test Reviewer ${n}`, text: `Test review text ${n}.`, rating: n === 4 ? 4 : 5 })),
});

/**
 * Test lookup (no database): ID TEST-001, date of birth 2008-01-15, last 4 digits 1234.
 * Same lock rule as lookup_result(): 5 fails in 15 minutes per ID = locked 15 minutes.
 */
const testFails = new Map<string, { n: number; until: number }>();
export function testLookup(id: string, dob: string, last4: string) {
  const key = id.trim().toUpperCase();
  const now = Date.now();
  const f = testFails.get(key);
  if (f && f.until > now) return { status: "locked" as const };
  if (key === "TEST-001" && dob === "2008-01-15" && last4 === "1234") {
    testFails.delete(key);
    return {
      status: "ok" as const,
      name: "Test Student",
      batch: "Test Batch",
      scores: [
        { date: "2026-11-20", exam: "Test Exam 10", subject: "Test Maths", marks: 42, max: 50, rank: 3 },
        { date: "2026-11-13", exam: null, subject: "Test Physics", marks: 37.5, max: 50, rank: null },
      ],
    };
  }
  if (key === "TEST-002" && dob === "2008-01-15" && last4 === "1234") return { status: "ok" as const, name: "Test Student Two", batch: null, scores: [] };
  const n = (f?.n ?? 0) + 1;
  testFails.set(key, n >= 5 ? { n: 0, until: now + 15 * 60_000 } : { n, until: 0 });
  return { status: n >= 5 ? ("locked" as const) : ("failed" as const) };
}

/** A plain coloured test picture (data URL: no network, allowed by the CSP). */
const testPhoto = (hue: number, n: number) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800"><rect width="1200" height="800" fill="hsl(${hue} 30% ${30 + (n % 4) * 10}%)"/><text x="600" y="430" font-size="96" text-anchor="middle" fill="#fff" font-family="sans-serif">Test photo ${n}</text></svg>`,
  )}`;

/** Events fixture: 3 published albums (2 years, 2 types), one without photos yet; the fest also has a video. */
export const testEvents = (): EventsData => {
  const album = (slug: string, count: number, hue: number) =>
    Array.from({ length: count }, (_, i) => ({ name: `${String(i + 1).padStart(2, "0")}.jpg`, url: testPhoto(hue, i + 1), kind: "photo" as const }));
  const workshop = album("test-workshop", 7, 210);
  const fest = [...album("test-fest", 4, 20), { name: "05-dance.mp4", url: "/test-video.mp4", kind: "video" as const, poster: testPhoto(40, 5) }];
  return {
    events: [
      { slug: "test-workshop", title: "Test Workshop", type: "workshop", heldOn: "2026-11-14", endedOn: "2026-11-16", branch: "Test Branch", summary: "Test summary of the workshop.", photos: workshop, cover: workshop[2]! },
      { slug: "test-no-photos", title: "Test Seminar Without Photos", type: "seminar", heldOn: "2026-10-02", endedOn: null, branch: null, summary: null, photos: [], cover: null },
      { slug: "test-fest", title: "Test Fest", type: "celebration", heldOn: "2025-12-20", endedOn: null, branch: null, summary: null, photos: fest, cover: fest[0]! },
    ],
  };
};

/** Campus fixture: photos in windows 1-5 (6 stays empty), 26 moments (Load more), the 5th is a video, a title photo. */
export const testCampus = (): CampusData => {
  const photo = (n: number, category: Category): CampusMedia => ({
    id: `c${n}`,
    kind: "photo",
    url: testPhoto(n * 37, n),
    poster: null,
    seconds: null,
    alt: `Test campus photo ${n}`,
    caption: `Test caption ${n}`,
    takenOn: "2026-11-14",
    category,
  });
  const kinds: Category[] = ["events", "classes", "labs"];
  return {
    windows: Object.fromEntries([1, 2, 3, 4, 5].map((n) => [n, { ...photo(n, "classes"), id: `win${n}` }])),
    moments: Array.from({ length: 26 }, (_, i) =>
      i === 4
        ? { ...photo(5, "events"), kind: "video" as const, url: "/test-video.webm", poster: testPhoto(0, 5), seconds: 75, alt: "Test student story" }
        : photo(i + 1, kinds[i % 3]!),
    ),
    title: { ...photo(1, "events"), id: "title" },
  };
};

/** Admission fixture: one full branch, one without an address, call-back time, demo slot and two answers. */
export const testAdmission = (): Omit<AdmissionData, "streams"> => ({
  branches: [
    {
      slug: "malakpet",
      name: "Malakpet (Chaderghat)",
      address: "Opp. Sahifa Masjid, Beside SBI Bank, Azampura, Chaderghat, Hyderabad, Telangana 500024",
      phone: null,
      timings: "Test timings",
      mapUrl: null,
    },
    { slug: "test-branch", name: "Test Branch", address: null, phone: null, timings: null, mapUrl: null },
  ],
  callbackTime: "24 test hours",
  demoSlot: "Test Saturday, 5 pm",
  faqs: [
    { id: "f1", question: "Test question one?", answer: "Test answer one." },
    { id: "f2", question: "Test question two?", answer: "Test answer two." },
  ],
});
