/**
 * Verified fallback content for the Skills and Careers pages, used when the
 * database is not configured. Plain data (no server-only imports) so test
 * fixtures can build on it. Mirrors the seeds in supabase/.
 */
import type { CareerBranch, CareersData, Category } from "@/features/careers/careers";
import type { SkillsData } from "@/features/skills/skills";
import {
  ABOUT_INTRO,
  ABOUT_TAGLINE,
  CAREER_TEXT,
  HIGHLIGHT_NOTES,
  HIGHLIGHTS,
  MISSION,
  VISION,
  type AboutData,
  type Department,
  type StaffType,
  type Teacher,
} from "@/features/about/about";
import type { ResultsData } from "@/features/results/results";

/** Verified list (Prompt 00 section 12, same as supabase/seed.sql). No syllabus, tools or batches. */
const VERIFIED: Array<[string, string, string, number]> = [
  ["Computer", "HTML & CSS", "html-css", 60],
  ["Computer", "Python & Java", "python-java", 60],
  ["Computer", "MySQL & PHP", "mysql-php", 60],
  ["Computer", "Web Designing", "web-designing", 30],
  ["Civil", "AutoCAD BIM", "autocad-bim", 30],
  ["Civil", "E-TABS", "e-tabs", 30],
  ["Civil", "Quantity Survey", "quantity-survey", 30],
  ["Civil", "Total Station Survey", "total-station-survey", 30],
  ["Mechanical", "AutoCAD 2D/3D", "autocad-2d-3d", 30],
  ["Mechanical", "ANSYS", "ansys", 30],
  ["Mechanical", "HVAC", "hvac", 30],
  ["Mechanical", "MEP", "mep", 30],
];

export const FALLBACK_SKILLS: SkillsData = {
  courses: VERIFIED.map(([department, name, slug, days]) => ({
    slug,
    name,
    department,
    days,
    fee: 10000,
    weeks: [],
    tools: [],
    eligibility: null,
    nextBatch: null,
  })),
  certificateNote: null,
  projectPhotoUrl: null,
};

const node = (slug: string, name: string, fullName: string, category: Category, x: number, y: number, r: number, links: string[]): CareerBranch => ({
  slug,
  name,
  fullName,
  category,
  x,
  y,
  r,
  links,
  study: [],
  roles: [],
  after: [],
  published: false,
});

/** Only what Prompt 05 gives (same as the seed in 20261213000001_skills_careers.sql). */
export const FALLBACK_CAREERS: CareersData = {
  branches: [
    {
      ...node("cse", "CSE", "Computer Science", "software", 390, 270, 58, ["it", "ai-ml", "data-science", "ece", "mechanical"]),
      study: ["Programming", "Data Structures", "DBMS", "Networks", "OS"],
      roles: ["Developer", "Data Analyst", "Cloud Engineer", "Tester"],
      after: ["M.Tech (GATE)", "MBA (CAT)", "MS abroad", "PSU jobs"],
      published: true,
    },
    node("it", "IT", "Information Technology", "software", 190, 150, 34, ["cse"]),
    node("ai-ml", "AI & ML", "Artificial Intelligence & Machine Learning", "emerging", 580, 130, 40, ["cse", "aeronautical"]),
    node("data-science", "Data Science", "Data Science", "emerging", 660, 320, 36, ["cse"]),
    node("ece", "ECE", "Electronics & Communication", "core", 160, 370, 42, ["cse", "eee", "iot"]),
    node("eee", "EEE", "Electrical & Electronics", "core", 320, 500, 34, ["ece", "mechanical"]),
    node("mechanical", "Mechanical", "Mechanical Engineering", "core", 540, 470, 44, ["eee", "civil", "cse"]),
    node("civil", "Civil", "Civil Engineering", "core", 720, 520, 40, ["mechanical"]),
    node("iot", "IoT", "Internet of Things", "emerging", 90, 540, 28, ["ece"]),
    node("aeronautical", "Aeronautical", "Aeronautical Engineering", "core", 740, 180, 28, ["ai-ml"]),
  ],
  steps: [
    "Pay fee",
    "Slot booking",
    "Certificate verification",
    "Candidate registration",
    "Option entry",
    "Print saved options",
    "Log out properly",
  ].map((title, i) => ({ id: i + 1, title, help: null })),
  documents: [
    "SSC marks memo",
    "Inter / Diploma memo",
    "EAPCET hall ticket",
    "EAPCET rank card",
    "Residence certificate",
    "Caste certificate",
    "Income certificate",
    "PH certificate",
    "Aadhaar card",
    "Passport photos",
    "Bank passbook",
    "Transfer certificate",
  ].map((name, i) => ({ id: i + 1, name })),
  counsellingUrl: null,
};

/* ---------------------------------------------------------------- About + Results (Prompts 06, 07) */

/**
 * "Faculty Stream-Wise Subjects & Incharge Roles", academic year 2026-2027 (the user's file, 2026-12-18):
 * the Malakpet branch, the same rows as migration 20261222000001. Then the Mehdipatnam branch (the user's
 * file, 2026-12-19), the same rows as migration 20261224000001. No photos, topics or profile consent.
 */
type Row = [slug: string, name: string, role: string, qualification: string | null, department: Department, subjects: Teacher["subjects"], staff?: StaffType];
const TEACHERS: Row[] = [
  ["mohammed-rasool", "Mr. Mohammed Rasool", "Managing Director", "DCSE, B.E (CSE), M.Tech", "cse", {}, "leader"],
  ["abdur-rahman", "Mr. Abdur Rahman", "Engineering 1st Year Incharge", "B.Tech (ME)", "inter", { engineering: "All Maths (M1, M2, M3, M4, Discrete Maths)", eapcet: "Maths" }],
  ["mirza", "Mr. Mirza", "SSC Incharge", null, "inter", { school: "Maths" }],
  ["wajid", "Mr. Wajid", "Intermediate 2nd Year Incharge", "B.E, M.E (CSE)", "cse", { intermediate: "2nd Year: Maths 2A, 2B", engineering: "PPS, CNS, CS, PPL, Java, Data Structures and more CSE subjects" }],
  ["shafi-ullah", "Mr. Shafi Ullah", "Civil Engineering Courses Incharge", "B.E (Civil)", "civil", { courses: "Civil courses: AutoCAD, Revit" }],
  ["shoieb", "Mr. Shoieb", "Diploma 1st Year Incharge", null, "inter", { diploma: "Physics, Chemistry, Computer Programming (Python), two 4th-semester subjects" }],
  ["fahad", "Mr. Fahad", "Diploma ECE Incharge, TOSS Incharge", null, "ece", { school: "Social", diploma: "All ECE subjects, BEE, BEEE", engineering: "EDC, Embedded Systems and more ECE subjects" }],
  ["ghouse-ahmed", "Mr. Ghouse Ahmed", "Diploma and Engineering Mechanical Incharge", "DME, B.E, M.Tech", "mechanical", { diploma: "All Mechanical subjects", engineering: "All Mechanical subjects, BEE, OR" }],
  ["abdul-rasheed", "Mr. Abdul Rasheed", "Physics Faculty", null, "inter", { eapcet: "Physics" }],
  ["faizan", "Mr. Faizan", "Intermediate 1st Year Incharge", null, "inter", { intermediate: "1st and 2nd Year: Physics, Chemistry", engineering: "Physics, Chemistry" }],
  ["mohd-sultan", "Mr. Mohd Sultan", "Diploma and Engineering Civil Incharge", "B.E, M.Tech (Civil)", "civil", { diploma: "All Civil subjects", engineering: "All Civil subjects, Strength of Materials, Fluid Mechanics" }],
  ["mouzzam", "Mr. Mouzzam", "CEC Incharge", null, "inter", { intermediate: "CEC, 1st and 2nd Year: Civics, Economics" }],
  ["sami-bipc", "Mr. Sami", "BiPC Incharge", null, "inter", { school: "Science", intermediate: "BiPC, 1st and 2nd Year: Botany, Zoology", eapcet: "Chemistry" }],
  ["muzammil", "Mr. Muzammil", "BCA Incharge", null, "cse", { diploma: "CSE subjects", engineering: "CSE subjects", courses: "BCA subjects" }],
  ["rehan", "Mr. Rehan", "CSE Faculty", null, "cse", { engineering: "Automata, ALC, Distributed Systems, Machine Learning and more CSE subjects" }],
  ["sameer", "Mr. Sameer", "Mathematics Faculty", null, "inter", { intermediate: "1st Year: Maths 1A, 1B", diploma: "1st Year: Maths", engineering: "Signals and Systems, EMTL and more ECE subjects", courses: "BCA Maths" }],
  ["sami-cse", "Mr. Sami", "Diploma CSE Incharge", null, "cse", { diploma: "All CSE subjects", engineering: "AI, DBMS, Software Engineering, BDA, CD, DLT and more CSE subjects" }],
];
const MALAKPET = "Malakpet (Chaderghat)";
const MEHDIPATNAM_TEACHERS: Row[] = [
  ["abdul-waseem", "Mr. Abdul Waseem", "Engineering 1st Year Incharge", null, "inter", { engineering: "All Maths (M1, M2, M3, M4, Discrete Maths)", eapcet: "Maths" }],
  ["mohammed-zaid", "Mr. Mohammed Zaid", "SSC Incharge", null, "inter", { school: "Science" }],
  ["mohd-ahmed", "Mr. Mohd Ahmed", "Diploma and Engineering Civil Incharge", null, "civil", { diploma: "All Civil subjects" }],
  ["abdul-khader", "Mr. Abdul Khader (Sufiyan)", "Diploma 1st Year Incharge", null, "inter", { school: "Maths", diploma: "Maths" }],
  ["mohd-omer", "Mr. Mohd Omer", "Diploma and Engineering Mechanical Incharge", null, "mechanical", { diploma: "All Mechanical subjects" }],
  ["mohammed-fareed", "Mr. Mohammed Fareed", "Diploma ECE Incharge", null, "ece", { diploma: "All ECE subjects, BEE, BEEE" }],
  ["mohd-qhizar", "Mr. Mohd Qhizar", "Intermediate 2nd Year Incharge", null, "inter", { intermediate: "Maths", diploma: "Programming" }],
  ["mohd-mohsin", "Mr. Mohd Mohsin", "Intermediate 1st Year Incharge", null, "inter", { intermediate: "Physics, Chemistry" }],
  ["mohd-mazhar", "Mr. Mohd Mazhar", "CEC Incharge", null, "inter", { intermediate: "CEC, 1st and 2nd Year: Civics, Economics", eapcet: "Physics" }],
  ["mudassir", "Dr. Mudassir", "Chemistry Faculty", null, "inter", { eapcet: "Chemistry" }],
];
const OFFICE: Row[] = [
  ["mohammed-aman", "Mr. Mohammed Aman", "Team Member and Social Media Manager", "DCSE, B.E (CSE), M.Tech (CSE)", "cse", {}, "office"],
  ["mohammed-muzammil", "Mr. Mohammed Muzammil", "Administration", null, "inter", {}, "office"],
  ["fazil", "Mr. Fazil", "Content Associate", null, "inter", {}, "office"],
  ["majid", "Mr. Majid", "Team Member", null, "inter", {}, "office"],
];

function toTeacher([slug, name, role, qualification, department, subjects, staff = "teaching"]: Row, branch: string | null): Teacher {
  return { id: slug, slug, name, role, qualification, department, photoUrl: null, topics: [], profileConsent: false, subjects, staff, branch };
}

export const FALLBACK_ABOUT: AboutData = {
  teachers: [
    ...TEACHERS.map((r) => toTeacher(r, r[6] ? null : MALAKPET)),
    ...MEHDIPATNAM_TEACHERS.map((r) => toTeacher(r, "Mehdipatnam")),
    ...OFFICE.map((r) => toTeacher(r, null)),
  ],
  photoUrl: null,
  leaders: null,
  mission: MISSION,
  vision: VISION,
  highlights: HIGHLIGHTS,
  aboutTagline: ABOUT_TAGLINE,
  aboutIntro: ABOUT_INTRO,
  highlightNotes: HIGHLIGHT_NOTES,
  careerText: CAREER_TEXT,
};

/**
 * Google reviews as shown on the institute's own site (ahmedsinstitute.in, "What Our Students Says",
 * copied 2026-12-15). Exact text, spelling included: never edit a review.
 */
const REVIEWS: ResultsData["reviews"] = [
  {
    id: "al-haseeb",
    author: "Al Haseeb",
    text: "your search ends here for an engineering institute it is the best n affordable institute I have ever seen there are many more institutes near my house but i prefer Ahmed's institute of excellence which is 25 kms far away from my house",
    rating: 5,
  },
  {
    id: "hashim-ali-khan",
    author: "Hashim Ali Khan",
    text: "Since,im studying here for last 2 years and I have learned a lot of things in such short time. Tutors are great here and will give you the things that will not be easy to find anywhere else..great institute ever..& thanks to salman ahmed sir..",
    rating: 5,
  },
  {
    id: "ali-abdulhameed",
    author: "Ali Abdulhameed",
    text: "The best institution in this area and well qualified staff at low fee",
    rating: 5,
  },
];

/** Exams and toppers are never invented: they come from the office. */
export const FALLBACK_RESULTS: ResultsData = {
  exams: [],
  examsUpdatedAt: null,
  toppers: [],
  reviews: REVIEWS,
};
