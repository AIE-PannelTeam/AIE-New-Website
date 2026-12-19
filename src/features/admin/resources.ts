/**
 * Admin panel: every office-editable table, described once. The list page,
 * the form and the save action are all built from this file, so a new field
 * only needs a line here. Plain data (no functions): fields go to the browser.
 *
 * The server only writes the fields listed here, and RLS ("admins write ...")
 * has the final say on every row.
 */
import type { IconName } from "./icons";

export type Option = [value: string, label: string];

interface Base {
  name: string;
  label: string;
  help?: string;
  required?: boolean;
  /** shown, never written (e.g. what the student typed in an enquiry) */
  readOnly?: boolean;
  /** text primary keys: typed when adding, locked afterwards */
  lockOnEdit?: boolean;
  /** full width in the form */
  wide?: boolean;
}

export type Field =
  | (Base & { type: "text"; max?: number; input?: "url" | "email" | "tel"; placeholder?: string })
  | (Base & { type: "textarea"; max?: number; rows?: number })
  | (Base & { type: "number"; min?: number; max?: number; step?: number })
  | (Base & { type: "date" | "datetime" | "boolean" })
  | (Base & { type: "select"; options: Option[]; numeric?: boolean })
  | (Base & { type: "multi"; options: Option[]; nullable?: boolean })
  | (Base & {
      type: "relation";
      table: string;
      /** columns to read, e.g. "id, name, levels(name)" */
      select: string;
      /** dotted paths joined with " · " for the option text */
      show: readonly string[];
      value?: string;
      /** only rows whose dotted path is one of these values (needs !inner in select) */
      only?: [path: string, values: string[]];
    })
  /** text[]: one item per line */
  | (Base & { type: "lines"; nullable?: boolean; placeholder?: string })
  /** text[]: paragraphs separated by an empty line */
  | (Base & { type: "paras"; nullable?: boolean })
  /** jsonb object with fixed keys */
  | (Base & { type: "keyvalue"; keys: Option[] })
  /** skill_courses.syllabus_by_week: "Week title | topic; topic" per line */
  | (Base & { type: "weeks" })
  /** diploma_schemes.semesters: "1 | 1st Year" per line */
  | (Base & { type: "semesters" })
  /** any other jsonb, shown as JSON (read-only use) */
  | (Base & { type: "json" })
  /**
   * File upload to a Storage bucket (straight from the browser).
   * store: url = full public link; path = path in the bucket; name = file name at the bucket root.
   */
  | (Base & { type: "upload"; bucket: Bucket; folder?: string; store: "url" | "path" | "name"; accept: "image" | "media" });

export type Bucket = "site-media" | "event-photos" | "campus-media";

export type Group = "site" | "home" | "programs" | "people" | "skills" | "careers" | "results" | "events" | "campus" | "admission" | "entrance";

/** icon: see icons.tsx; color: a programme line colour token, used for the group's badge and accents. */
export const GROUPS: Record<Group, { title: string; page: string | null; icon: IconName; color: string }> = {
  site: { title: "Whole website", page: "/", icon: "globe", color: "var(--c-line-diploma)" },
  home: { title: "Home page", page: "/", icon: "home", color: "var(--c-line-school)" },
  programs: { title: "Programs, syllabus and fees", page: "/programs", icon: "book", color: "var(--c-line-diploma)" },
  people: { title: "About and Instructors", page: "/instructors", icon: "users", color: "var(--c-line-inter)" },
  skills: { title: "Skill courses", page: "/skills", icon: "tool", color: "var(--c-line-skill)" },
  careers: { title: "Careers", page: "/careers", icon: "compass", color: "var(--c-line-commerce)" },
  results: { title: "Results and toppers", page: "/results", icon: "trophy", color: "var(--c-line-commerce)" },
  events: { title: "Events", page: "/events", icon: "camera", color: "var(--c-line-inter)" },
  campus: { title: "Campus life", page: "/campus", icon: "building", color: "var(--c-line-school)" },
  admission: { title: "Admission and enquiries", page: "/admission", icon: "inbox", color: "var(--c-line-skill)" },
  entrance: { title: "Entrance exams (page switched off)", page: null, icon: "target", color: "var(--c-sea)" },
};

export interface Resource {
  key: string;
  table: string;
  title: string;
  /** one row, e.g. "teacher" */
  singular: string;
  group: Group;
  intro?: string;
  pk?: string;
  /** settings: one row with id 1, no list */
  single?: boolean;
  order: Array<[column: string, ascending: boolean]>;
  /** field names shown as columns in the list (first = link to the row) */
  list: string[];
  search?: string[];
  /** select / relation / boolean fields offered as list filters */
  filters?: string[];
  fields: Field[];
  canCreate?: boolean;
  canDelete?: boolean;
  /** extra tools under the form */
  extra?: "event-media";
  /** upload field shown as a small picture at the start of each list row */
  thumb?: string;
  /** values for a new row */
  defaults?: Record<string, unknown>;
}

/* ---------------------------------------------------------------- shared option lists */

const ACTIVE: Field = { name: "active", label: "Show on the website", type: "boolean", help: "Untick to hide it without deleting it." };
const SORT: Field = { name: "sort_order", label: "Order", type: "number", min: 0, step: 1, help: "Smaller numbers come first." };
const SLUG_HELP = "Short key used in links: small letters, numbers and dashes only, e.g. cse or autocad-bim.";

const STAFF: Option[] = [
  ["teaching", "Teacher (Our faculty)"],
  ["office", "Office team"],
  ["leader", "Leader (Chairman / MD section)"],
];
const DEPARTMENTS: Option[] = [
  ["cse", "CSE"],
  ["mechanical", "Mechanical"],
  ["civil", "Civil"],
  ["ece", "ECE"],
  ["inter", "Inter & School"],
];
const TEACH_STREAMS: Option[] = [
  ["school", "School"],
  ["intermediate", "Intermediate"],
  ["diploma", "Diploma"],
  ["engineering", "Engineering"],
  ["eapcet", "EAPCET"],
  ["courses", "BCA & Courses"],
];
const BATCH_TYPES: Option[] = [
  ["night", "Tuition"],
  ["day_forwarding", "Day college"],
  ["job_skill", "Job-skill batch"],
  ["entrance", "Entrance coaching"],
];
const EVENT_TYPES: Option[] = [
  ["workshop", "Workshop"],
  ["seminar", "Seminar"],
  ["guest_lecture", "Guest lecture"],
  ["celebration", "Celebration"],
  ["competition", "Competition"],
  ["sports", "Sports"],
  ["orientation", "Orientation"],
  ["other", "Other"],
];
const ENQUIRY_STATUS: Option[] = [
  ["new", "New"],
  ["called", "Called"],
  ["demo", "Demo booked"],
  ["joined", "Joined"],
  ["lost", "Not joining"],
];
const STREAM_REL = {
  type: "relation",
  table: "streams",
  select: "id, name, sort_order, levels(name, sort_order)",
  show: ["levels.name", "name"],
} as const;

/* ---------------------------------------------------------------- the tables */

export const RESOURCES: Resource[] = [
  /* ---------- whole website ---------- */
  {
    key: "settings",
    table: "settings",
    title: "Contact details and page texts",
    singular: "settings",
    group: "site",
    single: true,
    intro: "Phone numbers, email, social links and the texts of the About, Skills, Careers and Admission pages.",
    order: [],
    list: [],
    fields: [
      { name: "phones", label: "Phone numbers", type: "lines", wide: true, placeholder: "+918142625611", help: "One per line, with +91 and no spaces, e.g. +918142625611. The first is the main number (header, Call buttons)." },
      { name: "whatsapp", label: "WhatsApp number", type: "text", input: "tel", placeholder: "+918142625611", help: "With +91 and no spaces. Empty = no WhatsApp buttons." },
      { name: "email", label: "Email", type: "text", input: "email" },
      { name: "address", label: "Main address", type: "textarea", rows: 2, wide: true, help: "Used only when no branch has an address." },
      { name: "since_year", label: "Coaching since (year)", type: "number", min: 1950, max: 2100 },
      {
        name: "default_stage",
        label: "Home page opens on",
        type: "select",
        required: true,
        options: [
          ["class10", "Class 10"],
          ["intermediate", "Intermediate"],
          ["diploma", "Diploma"],
          ["be", "B.E / B.Tech"],
          ["skill", "Job skills"],
        ],
      },
      {
        name: "social",
        label: "Social media links",
        type: "keyvalue",
        wide: true,
        help: "Full links starting with https://. Empty = not shown.",
        keys: [
          ["instagram", "Instagram"],
          ["youtube", "YouTube"],
          ["facebook", "Facebook"],
          ["linkedin", "LinkedIn"],
          ["x", "X (Twitter)"],
        ],
      },
      { name: "about_tagline", label: "About: tagline", type: "textarea", rows: 2, wide: true },
      { name: "about_intro", label: "About: Who we are", type: "paras", nullable: true, wide: true, help: "Paragraphs; leave an empty line between two paragraphs." },
      { name: "mission", label: "Mission", type: "textarea", rows: 3, wide: true },
      { name: "vision", label: "Vision", type: "textarea", rows: 2, wide: true },
      { name: "highlights", label: "About: the four highlights", type: "lines", nullable: true, wide: true, help: "One per line." },
      { name: "highlight_notes", label: "About: one line under each highlight", type: "lines", nullable: true, wide: true, help: "One per line, in the same order as the highlights." },
      { name: "career_text", label: "About: career-building paragraph", type: "textarea", rows: 3, wide: true },
      { name: "about_photo_url", label: "About: photo with students", type: "upload", bucket: "site-media", folder: "site", store: "url", accept: "image", wide: true },
      { name: "certificate_note", label: "Skills: certificate note", type: "textarea", rows: 2, wide: true, help: "Empty = hidden." },
      { name: "skills_project_photo_url", label: "Skills: project photo", type: "upload", bucket: "site-media", folder: "site", store: "url", accept: "image", wide: true },
      { name: "counselling_url", label: "Careers: official counselling link", type: "text", input: "url", help: "Starts with https://. Empty = hidden." },
      { name: "callback_time", label: "Admission: we call back within", type: "text", max: 40, placeholder: "2 hours", help: "Empty = not promised on the page." },
      { name: "demo_slot", label: "Admission: next demo class", type: "text", max: 80, help: "Empty = hidden." },
    ],
  },
  {
    key: "branches",
    table: "branches",
    title: "Branches",
    singular: "branch",
    group: "site",
    intro: "Shown in the footer, on About, Admission and in the enquiry forms.",
    order: [["sort_order", true]],
    list: ["name", "phone", "address", "active"],
    fields: [
      { name: "name", label: "Name", type: "text", required: true, placeholder: "Malakpet (Chaderghat)" },
      { name: "slug", label: "Short key", type: "text", help: SLUG_HELP },
      { name: "address", label: "Address", type: "textarea", rows: 3, wide: true },
      { name: "phone", label: "Branch phone", type: "text", input: "tel", placeholder: "+918142625611", help: "With +91 and no spaces." },
      { name: "map_url", label: "Google Maps link", type: "text", input: "url", wide: true, help: "From Google Maps: Share → Copy link." },
      { name: "timings", label: "Timings", type: "text", placeholder: "Mon–Sat 8:00 am – 9:00 pm" },
      SORT,
      ACTIVE,
    ],
  },
  {
    key: "notices",
    table: "notices",
    title: "Notice board",
    singular: "notice",
    group: "home",
    intro: "The \"Today at AIE\" board on the Home page.",
    order: [["created_at", false]],
    list: ["title", "type", "status", "date"],
    filters: ["type", "status"],
    fields: [
      { name: "title", label: "Title", type: "text", required: true, max: 80, wide: true, help: "3 to 80 letters." },
      {
        name: "type",
        label: "Kind",
        type: "select",
        required: true,
        options: [
          ["new_batch", "New batch"],
          ["result", "Result"],
          ["test", "Test"],
          ["event", "Event"],
        ],
      },
      {
        name: "status",
        label: "Status",
        type: "select",
        required: true,
        options: [
          ["open", "Open"],
          ["live", "Live"],
          ["soon", "Soon"],
          ["closed", "Closed (hidden)"],
        ],
      },
      { name: "date", label: "Date", type: "date" },
      { name: "link", label: "Link", type: "text", help: "A page of this site (e.g. /results) or a full https:// link. Optional." },
      { name: "publish_from", label: "Show from", type: "datetime", help: "Empty = now." },
      { name: "publish_to", label: "Show until", type: "datetime", help: "Empty = until closed." },
    ],
    defaults: { status: "open", type: "new_batch" },
  },
  {
    key: "home-lines",
    table: "home_lines",
    title: "Home page line cards",
    singular: "line card",
    group: "home",
    pk: "key",
    canCreate: false,
    canDelete: false,
    order: [["sort_order", true]],
    list: ["title", "text", "href"],
    fields: [
      { name: "key", label: "Card", type: "text", readOnly: true },
      { name: "title", label: "Title", type: "text", required: true, max: 40 },
      { name: "text", label: "Text", type: "text", required: true, max: 80, wide: true },
      { name: "href", label: "Opens page", type: "text", required: true, help: "A page of this site, starting with /, e.g. /programs?level=diploma" },
      SORT,
    ],
  },

  /* ---------- programs ---------- */
  {
    key: "levels",
    table: "levels",
    title: "Levels (tabs)",
    singular: "level",
    group: "programs",
    intro: "School, Intermediate, Diploma, B.E, Degree, Job Skills: the tabs of the Programs page.",
    order: [["sort_order", true]],
    list: ["name", "slug", "timings", "active"],
    fields: [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "slug", label: "Short key", type: "text", required: true, help: `${SLUG_HELP} Changing it breaks the page: only change with the developer.`, lockOnEdit: true },
      {
        name: "timings",
        label: "Timings offered",
        type: "multi",
        nullable: true,
        help: "With one timing the student is not asked; with two they choose.",
        options: [
          ["night", "Tuition"],
          ["day", "Day college"],
          ["job", "Job-skill batch"],
        ],
      },
      SORT,
      ACTIVE,
    ],
  },
  {
    key: "streams",
    table: "streams",
    title: "Branches / streams / courses",
    singular: "stream",
    group: "programs",
    intro: "CSE, Civil, MPC, BiPC, BCA ...: the second step of each level. The toppers filter uses the Diploma and Intermediate ones.",
    order: [["sort_order", true]],
    list: ["name", "level_id", "slug", "active"],
    filters: ["level_id"],
    search: ["name"],
    fields: [
      { name: "level_id", label: "Level", type: "relation", table: "levels", select: "id, name, sort_order", show: ["name"], required: true },
      { name: "name", label: "Name", type: "text", required: true },
      { name: "slug", label: "Short key", type: "text", required: true, help: SLUG_HELP },
      SORT,
      ACTIVE,
    ],
  },
  {
    key: "subjects",
    table: "subjects",
    title: "Subjects and fees (syllabus)",
    singular: "subject",
    group: "programs",
    intro: "Every subject a student can tick on the Programs page, with its fee. Many at once: use \"Import syllabus\".",
    order: [
      ["stream_id", true],
      ["scheme", true],
      ["semester", true],
      ["sort_order", true],
    ],
    list: ["name", "code", "stream_id", "scheme", "semester", "kind", "fee"],
    filters: ["stream_id", "scheme", "semester", "kind"],
    search: ["name", "code"],
    fields: [
      { ...STREAM_REL, name: "stream_id", label: "Level · branch", required: true },
      { name: "name", label: "Subject name", type: "text", required: true, max: 80, wide: true },
      { name: "code", label: "Subject code", type: "text", placeholder: "CS-301" },
      {
        name: "scheme",
        label: "Scheme (Diploma only)",
        type: "select",
        options: [
          ["c24", "C24"],
          ["c26", "C26"],
        ],
        help: "Empty for other levels.",
      },
      { name: "semester", label: "Semester", type: "number", min: 1, max: 8, help: "C26 1st Year = 1." },
      {
        name: "kind",
        label: "Kind",
        type: "select",
        required: true,
        options: [
          ["theory", "Theory"],
          ["elective", "Elective (student picks)"],
          ["lab", "Lab"],
          ["project", "Project"],
        ],
      },
      { name: "fee", label: "Fee (₹)", type: "number", min: 0, help: "Empty = \"Fee on request\"." },
      {
        name: "fee_unit",
        label: "Fee is",
        type: "select",
        required: true,
        options: [
          ["per_subject", "per subject"],
          ["per_month", "per month"],
          ["full_course", "for the full course"],
        ],
      },
      { name: "batch_days", label: "Batch length (days)", type: "number", min: 1 },
      SORT,
      ACTIVE,
    ],
    defaults: { kind: "theory", fee_unit: "per_subject" },
  },
  {
    key: "diploma-schemes",
    table: "diploma_schemes",
    title: "Diploma schemes (C24, C26)",
    singular: "scheme",
    group: "programs",
    pk: "slug",
    order: [["sort_order", true]],
    list: ["label", "slug", "note", "active"],
    fields: [
      { name: "slug", label: "Short key", type: "text", required: true, lockOnEdit: true, help: "c24, c26 ... (small letters and numbers)." },
      { name: "label", label: "Name", type: "text", required: true, max: 20 },
      { name: "note", label: "Note", type: "text", wide: true },
      { name: "semesters", label: "Semesters", type: "semesters", required: true, wide: true, help: "One per line: number | name, e.g. 1 | 1st Year" },
      SORT,
      ACTIVE,
    ],
  },
  {
    key: "batches",
    table: "batches",
    title: "Batches and timings",
    singular: "batch",
    group: "programs",
    intro: "Start dates and times shown on Programs, Skills and Entrance.",
    order: [["start_date", false]],
    list: ["type", "branch_id", "level_id", "skill_course_id", "start_date", "time", "active"],
    filters: ["type", "branch_id"],
    fields: [
      { name: "type", label: "Kind", type: "select", required: true, options: BATCH_TYPES },
      { name: "branch_id", label: "Branch", type: "relation", table: "branches", select: "id, name, sort_order", show: ["name"], required: true },
      { name: "level_id", label: "Level", type: "relation", table: "levels", select: "id, name, sort_order", show: ["name"] },
      { ...STREAM_REL, name: "stream_id", label: "Level · branch" },
      { name: "skill_course_id", label: "Skill course (job-skill batches)", type: "relation", table: "skill_courses", select: "id, name, department, sort_order", show: ["department", "name"] },
      { name: "start_date", label: "Starts on", type: "date" },
      { name: "days", label: "Days", type: "number", min: 1 },
      { name: "time", label: "Time", type: "text", placeholder: "6:00 pm – 8:00 pm" },
      { name: "seats", label: "Seats", type: "number", min: 0 },
      ACTIVE,
    ],
    defaults: { type: "night" },
  },

  /* ---------- about and instructors ---------- */
  {
    key: "leaders",
    table: "leaders",
    title: "Chairman and Managing Director",
    singular: "leader",
    group: "people",
    order: [["sort_order", true]],
    thumb: "photo",
    list: ["name", "role", "published"],
    fields: [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "role", label: "Role", type: "text", required: true },
      { name: "qualification", label: "Qualification", type: "text" },
      { name: "bio", label: "Paragraphs", type: "paras", wide: true, help: "Leave an empty line between two paragraphs." },
      { name: "photo", label: "Photo", type: "upload", bucket: "site-media", folder: "leaders", store: "path", accept: "image", wide: true },
      { name: "photo_alt", label: "Photo description", type: "text", wide: true, help: "For blind visitors, e.g. \"Er. Salman Ahmed at his desk\"." },
      SORT,
      { name: "published", label: "Show on the website", type: "boolean" },
    ],
    defaults: { published: true },
  },
  {
    key: "faculty",
    table: "faculty",
    title: "Faculty and office team",
    singular: "person",
    group: "people",
    intro: "Teachers (Our faculty) and the Office team on the Instructors page.",
    order: [
      ["staff", false],
      ["sort_order", true],
    ],
    thumb: "photo_url",
    list: ["name", "role", "staff", "branch_id", "active"],
    filters: ["staff", "branch_id", "department"],
    search: ["name", "role"],
    fields: [
      { name: "name", label: "Name", type: "text", required: true, max: 60, placeholder: "Mr. Mohammed Aman" },
      { name: "role", label: "Role", type: "text", required: true, max: 60 },
      { name: "qualification", label: "Qualification", type: "text", placeholder: "B.E (CSE), M.Tech" },
      { name: "staff", label: "Shown in", type: "select", required: true, options: STAFF },
      { name: "department", label: "Card colour (department)", type: "select", required: true, options: DEPARTMENTS },
      { name: "branch_id", label: "Branch", type: "relation", table: "branches", select: "id, name, sort_order", show: ["name"], help: "Where they teach; shown on the card and in the branch filter. Empty for the office team." },
      { name: "subjects", label: "What they teach, per stream", type: "keyvalue", keys: TEACH_STREAMS, wide: true, help: "Fill only the streams they teach; these make the stream filter." },
      { name: "photo_url", label: "Photo", type: "upload", bucket: "site-media", folder: "faculty", store: "url", accept: "image", wide: true, help: "Tick \"Photo consent\" too, or the photo is refused." },
      { name: "photo_consent", label: "Photo consent (they agreed)", type: "boolean" },
      { name: "topics", label: "\"Ask me about\" topics", type: "lines", wide: true, help: "One per line. With topics the card can be turned over." },
      { name: "profile_consent", label: "May appear in Google search details", type: "boolean" },
      { name: "slug", label: "Short key", type: "text", help: SLUG_HELP },
      SORT,
      ACTIVE,
    ],
    defaults: { staff: "teaching", department: "inter", active: true },
  },

  /* ---------- skills ---------- */
  {
    key: "skill-courses",
    table: "skill_courses",
    title: "Skill courses",
    singular: "course",
    group: "skills",
    intro: "The Skills page and the Job Skills tab of Programs.",
    order: [
      ["department", true],
      ["sort_order", true],
    ],
    list: ["name", "department", "days", "fee", "active"],
    filters: ["department"],
    fields: [
      {
        name: "department",
        label: "Department",
        type: "select",
        required: true,
        options: [
          ["Computer", "Computer Science"],
          ["Civil", "Civil"],
          ["Mechanical", "Mechanical"],
        ],
      },
      { name: "name", label: "Course name", type: "text", required: true },
      { name: "slug", label: "Short key", type: "text", help: `${SLUG_HELP} It is the course's page link (/skills/autocad-bim).` },
      { name: "days", label: "Days", type: "number", min: 1 },
      { name: "fee", label: "Fee (₹, full course)", type: "number", min: 0, help: "Empty = \"Fee on request\"." },
      { name: "eligibility", label: "Who can join", type: "text", wide: true },
      { name: "tools", label: "Tools", type: "lines", wide: true, help: "One per line." },
      { name: "syllabus_by_week", label: "Syllabus by week", type: "weeks", wide: true, help: "One week per line: title | topic; topic; topic. The last line is the final project." },
      SORT,
      ACTIVE,
    ],
  },

  /* ---------- careers ---------- */
  {
    key: "career-branches",
    table: "career_branches",
    title: "Career branches",
    singular: "branch",
    group: "careers",
    order: [["sort_order", true]],
    list: ["name", "category", "content_published", "active"],
    filters: ["category"],
    fields: [
      { name: "name", label: "Short name", type: "text", required: true, placeholder: "CSE" },
      { name: "full_name", label: "Full name", type: "text", wide: true },
      { name: "slug", label: "Short key", type: "text", required: true, help: SLUG_HELP },
      {
        name: "category",
        label: "Group",
        type: "select",
        required: true,
        options: [
          ["software", "Software & IT"],
          ["core", "Core engineering"],
          ["emerging", "Emerging tech"],
        ],
      },
      { name: "study", label: "What you study", type: "lines", wide: true, help: "One per line." },
      { name: "roles", label: "Job roles", type: "lines", wide: true, help: "One per line." },
      { name: "after_btech", label: "After B.Tech", type: "lines", wide: true, help: "One per line." },
      { name: "links", label: "Linked branches (short keys)", type: "lines", help: "One short key per line, e.g. ece." },
      { name: "content_published", label: "Show the details above", type: "boolean" },
      { name: "x", label: "Star map: across (0–840)", type: "number", min: 0, max: 840, required: true },
      { name: "y", label: "Star map: down (0–620)", type: "number", min: 0, max: 620, required: true },
      { name: "r", label: "Star size (20–70)", type: "number", min: 20, max: 70, required: true },
      SORT,
      ACTIVE,
    ],
    defaults: { x: 420, y: 310, r: 34, category: "software" },
  },
  {
    key: "counselling-steps",
    table: "counselling_steps",
    title: "Counselling steps",
    singular: "step",
    group: "careers",
    order: [["sort_order", true]],
    list: ["title", "help", "active"],
    fields: [{ name: "title", label: "Step", type: "text", required: true, max: 60 }, { name: "help", label: "Help text", type: "textarea", rows: 3, wide: true }, SORT, ACTIVE],
  },
  {
    key: "counselling-documents",
    table: "counselling_documents",
    title: "Counselling documents",
    singular: "document",
    group: "careers",
    order: [["sort_order", true]],
    list: ["name", "active"],
    fields: [{ name: "name", label: "Document", type: "text", required: true, max: 60 }, SORT, ACTIVE],
  },

  /* ---------- results ---------- */
  {
    key: "aie-exams",
    table: "aie_exams",
    title: "Exams held at AIE",
    singular: "exam",
    group: "results",
    intro: "Marks stay hidden until the status is \"Result out\". Upload marks with \"Upload results\".",
    order: [["held_on", false]],
    list: ["name", "code", "audience", "held_on", "status", "published"],
    filters: ["status"],
    search: ["name", "code"],
    fields: [
      { name: "name", label: "Exam name", type: "text", required: true, placeholder: "Unit Test 1" },
      { name: "code", label: "Exam code", type: "text", required: true, help: "Small letters, numbers and dashes, e.g. unit-test-1-mpc. The marks file uses this code." },
      { name: "audience", label: "Class / batch", type: "text", placeholder: "Inter MPC 1st year" },
      { name: "held_on", label: "Held on", type: "date", required: true },
      {
        name: "status",
        label: "Status",
        type: "select",
        required: true,
        options: [
          ["awaited", "Awaited (marks hidden)"],
          ["out", "Result out (students can see marks)"],
        ],
      },
      { name: "published", label: "Show on the Results page", type: "boolean" },
    ],
    defaults: { status: "awaited", published: true },
  },
  {
    key: "toppers",
    table: "toppers",
    title: "Toppers",
    singular: "topper",
    group: "results",
    intro: "Ranks 1, 2 and 3 of one exam, year, course and branch make the podium. Published only when verified and with consent.",
    order: [
      ["year", false],
      ["course", true],
      ["rank", true],
    ],
    thumb: "photo_url",
    list: ["name", "course", "branch", "exam", "year", "rank", "published"],
    filters: ["course", "year"],
    search: ["name", "exam"],
    fields: [
      { name: "name", label: "Student name", type: "text", required: true, max: 80 },
      {
        name: "course",
        label: "Course",
        type: "select",
        required: true,
        options: [
          ["diploma", "Diploma"],
          ["intermediate", "Intermediate"],
          ["ecet", "ECET"],
          ["eapcet", "EAPCET"],
        ],
      },
      {
        name: "branch",
        label: "Branch",
        type: "relation",
        table: "streams",
        select: "slug, name, sort_order, levels!inner(slug, name)",
        show: ["levels.name", "name"],
        value: "slug",
        only: ["levels.slug", ["diploma", "intermediate"]],
        help: "Diploma and ECET: a Diploma branch. Intermediate and EAPCET: MPC, CEC or BiPC (EAPCET: MPC or BiPC). Empty = whole course.",
      },
      { name: "exam", label: "Exam", type: "text", required: true, max: 40, placeholder: "TG ECET 2026" },
      { name: "year", label: "Year", type: "number", required: true, min: 2015, max: 2100 },
      { name: "rank", label: "Rank", type: "number", required: true, min: 1, max: 50 },
      { name: "marks", label: "Marks (as on the memo)", type: "text", required: true, max: 30, placeholder: "985 / 1000" },
      { name: "photo_url", label: "Photo", type: "upload", bucket: "site-media", folder: "toppers", store: "url", accept: "image", wide: true },
      { name: "is_minor", label: "Under 18", type: "boolean" },
      { name: "verified", label: "Marks checked against the memo", type: "boolean" },
      { name: "student_consent_at", label: "Student agreed on", type: "datetime" },
      { name: "guardian_consent_at", label: "Guardian agreed on (under 18)", type: "datetime" },
      { name: "consent_note", label: "Consent note", type: "text", max: 200, wide: true },
      { name: "published", label: "Show on the website", type: "boolean", help: "Needs: verified, student consent date (and guardian consent if under 18), and a course." },
    ],
    defaults: { year: new Date().getFullYear(), is_minor: false },
  },
  {
    key: "students",
    table: "students",
    title: "Students (for result lookup)",
    singular: "student",
    group: "results",
    intro: "A student sees their marks with their ID, date of birth and the last 4 digits of their mobile. Many at once: \"Upload results\".",
    order: [["aie_id", true]],
    list: ["aie_id", "name", "batch", "active"],
    search: ["aie_id", "name"],
    fields: [
      { name: "aie_id", label: "AIE student ID", type: "text", required: true, help: "Letters, numbers, / and -; 3 to 30." },
      { name: "hall_ticket", label: "Hall ticket number", type: "text" },
      { name: "name", label: "Name", type: "text", required: true, max: 80 },
      { name: "batch", label: "Batch", type: "text" },
      { name: "dob", label: "Date of birth", type: "date", required: true },
      { name: "mobile_last4", label: "Last 4 digits of mobile", type: "text", required: true, max: 4 },
      ACTIVE,
    ],
  },
  {
    key: "test-scores",
    table: "test_scores",
    title: "Marks",
    singular: "mark",
    group: "results",
    intro: "Marks of each student per exam and subject. Usually uploaded with \"Upload results\".",
    order: [["test_date", false]],
    list: ["student_id", "exam_id", "subject", "marks", "max_marks", "batch_rank"],
    filters: ["exam_id"],
    search: ["subject"],
    fields: [
      { name: "student_id", label: "Student", type: "relation", table: "students", select: "id, aie_id, name", show: ["aie_id", "name"], required: true },
      { name: "exam_id", label: "Exam", type: "relation", table: "aie_exams", select: "id, name, held_on", show: ["name", "held_on"] },
      { name: "test_date", label: "Date", type: "date", required: true },
      { name: "subject", label: "Subject", type: "text", required: true, max: 60 },
      { name: "marks", label: "Marks", type: "number", required: true, min: 0, step: 0.5 },
      { name: "max_marks", label: "Out of", type: "number", required: true, min: 1, step: 0.5 },
      { name: "batch_rank", label: "Rank in batch", type: "number", min: 1 },
      { name: "published", label: "Visible to the student", type: "boolean" },
    ],
    defaults: { published: true },
  },
  {
    key: "reviews",
    table: "google_reviews",
    title: "Student reviews",
    singular: "review",
    group: "results",
    intro: "Copy the exact text and stars from Google, with the writer's permission.",
    order: [["sort_order", true]],
    list: ["author", "rating", "published"],
    fields: [
      { name: "author", label: "Name (as on Google)", type: "text", required: true, max: 60 },
      { name: "text", label: "Review text (exact)", type: "textarea", required: true, rows: 5, wide: true },
      {
        name: "rating",
        label: "Stars",
        type: "select",
        numeric: true,
        required: true,
        options: [
          ["5", "5"],
          ["4", "4"],
          ["3", "3"],
          ["2", "2"],
          ["1", "1"],
        ],
      },
      { name: "review_url", label: "Link to the review", type: "text", input: "url" },
      { name: "permission_at", label: "Permission given on", type: "datetime", help: "Needed to publish." },
      SORT,
      { name: "published", label: "Show on the website", type: "boolean" },
    ],
    defaults: { rating: 5 },
  },

  /* ---------- events ---------- */
  {
    key: "events",
    table: "events",
    title: "Events (albums)",
    singular: "event",
    group: "events",
    intro: "Save the event first, then add photos and videos under the form.",
    order: [["held_on", false]],
    list: ["title", "type", "held_on", "published"],
    filters: ["type"],
    search: ["title"],
    extra: "event-media",
    fields: [
      { name: "title", label: "Title", type: "text", required: true, max: 90, wide: true },
      { name: "slug", label: "Short key", type: "text", required: true, lockOnEdit: true, help: `${SLUG_HELP} It is the album's link and photo folder, so it cannot change later.` },
      { name: "type", label: "Kind", type: "select", required: true, options: EVENT_TYPES },
      { name: "held_on", label: "Held on", type: "date", required: true },
      { name: "ended_on", label: "Ended on (more than one day)", type: "date" },
      { name: "branch_id", label: "Branch", type: "relation", table: "branches", select: "id, name, sort_order", show: ["name"] },
      { name: "summary", label: "Short description", type: "textarea", rows: 3, wide: true },
      { name: "cover", label: "Cover photo", type: "text", readOnly: true, help: "Choose it under the form (\"Make cover\"). Empty = the first photo." },
      { name: "photos_cleared", label: "Everyone in the photos agreed (a guardian for under-18s)", type: "boolean", wide: true },
      { name: "published", label: "Show on the website", type: "boolean", help: "Needs the tick above." },
    ],
    defaults: { type: "workshop" },
  },

  /* ---------- campus ---------- */
  {
    key: "campus",
    table: "campus_media",
    title: "Campus photos and videos",
    singular: "photo or video",
    group: "campus",
    intro: "Windows: 1 entrance gate, 2 classroom, 3 computer lab, 4 drawing / CAD, 5 test hall, 6 night tuition (7, 8 extra). Moments: the grid with categories.",
    order: [["sort_order", true]],
    thumb: "file",
    list: ["alt", "kind", "window_slot", "category", "published"],
    filters: ["kind", "category"],
    search: ["alt", "caption"],
    fields: [
      {
        name: "kind",
        label: "Kind",
        type: "select",
        required: true,
        options: [
          ["photo", "Photo"],
          ["video", "Video"],
        ],
      },
      { name: "file", label: "Photo or video file", type: "upload", bucket: "campus-media", store: "name", accept: "media", required: true, wide: true, help: "Photos: JPG, PNG or WebP. Videos: MP4, ideally under 5 MB (20 MB at most)." },
      { name: "poster", label: "Still picture (videos)", type: "upload", bucket: "campus-media", store: "name", accept: "image", wide: true, help: "Videos need a still picture and their length." },
      { name: "duration_s", label: "Video length (seconds)", type: "number", min: 1, max: 3600 },
      { name: "alt", label: "What is in the picture", type: "text", required: true, max: 200, wide: true, help: "5 to 200 letters, for blind visitors." },
      { name: "caption", label: "Caption", type: "text", wide: true },
      { name: "taken_on", label: "Taken on", type: "date" },
      { name: "window_slot", label: "Train window (1–8)", type: "number", min: 1, max: 8, help: "Photos only. Empty = not in a window." },
      { name: "in_moments", label: "Also in the Moments grid", type: "boolean" },
      {
        name: "category",
        label: "Moments category",
        type: "select",
        options: [
          ["classes", "Classes"],
          ["labs", "Labs"],
          ["events", "Events"],
        ],
        help: "Needed for the Moments grid.",
      },
      { name: "is_title", label: "Show inside the big title letters", type: "boolean" },
      { name: "consent_ok", label: "Everyone in it agreed (a guardian for under-18s)", type: "boolean", wide: true },
      { name: "published", label: "Show on the website", type: "boolean", help: "Needs the tick above." },
      SORT,
    ],
    defaults: { kind: "photo", in_moments: true },
  },

  /* ---------- admission ---------- */
  {
    key: "enquiries",
    table: "enquiries",
    title: "Enquiries",
    singular: "enquiry",
    group: "admission",
    intro: "Every form sent from the website. Update the status and notes as you call.",
    canCreate: false,
    order: [["created_at", false]],
    list: ["created_at", "public_id", "name", "mobile", "level", "stream", "status"],
    filters: ["status", "level", "channel"],
    search: ["name", "mobile", "public_id"],
    fields: [
      { name: "status", label: "Status", type: "select", required: true, options: ENQUIRY_STATUS },
      { name: "follow_up_at", label: "Call again on", type: "datetime" },
      { name: "notes", label: "Notes", type: "textarea", rows: 4, wide: true },
      { name: "public_id", label: "Enquiry number", type: "text", readOnly: true },
      { name: "created_at", label: "Sent on", type: "datetime", readOnly: true },
      { name: "name", label: "Name", type: "text", readOnly: true },
      { name: "mobile", label: "Mobile", type: "text", readOnly: true },
      {
        name: "level",
        label: "Level",
        type: "select",
        readOnly: true,
        options: [
          ["school", "School"],
          ["intermediate", "Intermediate"],
          ["diploma", "Diploma"],
          ["engineering", "B.E / B.Tech"],
          ["degree", "Degree"],
          ["skill", "Job skills"],
        ],
      },
      { name: "stream", label: "Branch / stream", type: "text", readOnly: true },
      { name: "scheme", label: "Scheme", type: "text", readOnly: true },
      { name: "semester", label: "Semester", type: "number", readOnly: true },
      { name: "interest", label: "Interested in", type: "text", readOnly: true },
      { name: "timing", label: "Timing", type: "select", readOnly: true, options: BATCH_TYPES },
      { name: "branch_id", label: "Branch", type: "relation", readOnly: true, table: "branches", select: "id, name, sort_order", show: ["name"] },
      { name: "subjects", label: "Subjects", type: "json", readOnly: true, wide: true },
      {
        name: "channel",
        label: "Sent by",
        type: "select",
        readOnly: true,
        options: [
          ["form", "Form"],
          ["callback", "Call-back request"],
          ["whatsapp", "WhatsApp"],
        ],
      },
      { name: "source_page", label: "From page", type: "text", readOnly: true },
      { name: "is_minor", label: "Under 18", type: "boolean", readOnly: true },
      { name: "guardian_name", label: "Guardian", type: "text", readOnly: true },
      { name: "guardian_mobile", label: "Guardian mobile", type: "text", readOnly: true },
    ],
  },
  {
    key: "faqs",
    table: "faqs",
    title: "Questions and answers",
    singular: "question",
    group: "admission",
    intro: "The FAQ on the Admission page. A question shows only with an answer and \"Show\" ticked.",
    order: [["sort_order", true]],
    list: ["question", "published"],
    fields: [
      { name: "question", label: "Question", type: "text", required: true, max: 160, wide: true },
      { name: "answer", label: "Answer", type: "textarea", rows: 5, max: 800, wide: true },
      SORT,
      { name: "published", label: "Show on the website", type: "boolean" },
    ],
  },

  /* ---------- entrance (page switched off) ---------- */
  {
    key: "entrance-exams",
    table: "exams",
    title: "Entrance exams",
    singular: "exam",
    group: "entrance",
    order: [["code", true]],
    list: ["name", "code", "exam_date", "fee", "active"],
    fields: [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "code", label: "Code", type: "text", required: true, lockOnEdit: true, help: "eapcet, ecet, polycet ..." },
      { name: "exam_date", label: "Exam date", type: "date", help: "Empty = \"to be announced\"." },
      { name: "fee", label: "Full-course fee (₹)", type: "number", min: 0, help: "Empty = \"Fee on request\"." },
      ACTIVE,
    ],
  },
  {
    key: "chapters",
    table: "chapters",
    title: "Entrance chapters",
    singular: "chapter",
    group: "entrance",
    order: [
      ["exam_code", true],
      ["sort_order", true],
    ],
    list: ["name", "exam_code", "subject", "priority", "active"],
    filters: ["exam_code"],
    search: ["name"],
    fields: [
      { name: "exam_code", label: "Exam", type: "relation", table: "exams", select: "code, name", show: ["name"], value: "code", required: true },
      { name: "subject", label: "Subject", type: "text", required: true, max: 40 },
      { name: "name", label: "Chapter", type: "text", required: true, max: 80 },
      {
        name: "priority",
        label: "Priority",
        type: "select",
        numeric: true,
        options: [
          ["3", "First (high weightage)"],
          ["2", "Next"],
          ["1", "Later"],
        ],
      },
      { name: "subtopics", label: "Subtopics", type: "lines", wide: true },
      { name: "notes_url", label: "Notes link", type: "text", help: "https:// or a page of this site." },
      { name: "practice_url", label: "Practice link", type: "text", help: "https:// or a page of this site." },
      SORT,
      ACTIVE,
    ],
  },
  {
    key: "dpp",
    table: "dpp_questions",
    title: "Daily practice questions",
    singular: "question",
    group: "entrance",
    intro: "A question shows only when verified and its day has come.",
    order: [["publish_on", false]],
    list: ["question", "exam_code", "subject", "publish_on", "verified"],
    filters: ["exam_code", "verified"],
    fields: [
      { name: "exam_code", label: "Exam", type: "relation", table: "exams", select: "code, name", show: ["name"], value: "code", required: true },
      { name: "subject", label: "Subject", type: "text", required: true, max: 40 },
      { name: "topic", label: "Topic", type: "text", required: true, max: 80 },
      { name: "question", label: "Question", type: "textarea", required: true, rows: 4, max: 600, wide: true },
      { name: "options", label: "Options A, B, C, D", type: "lines", required: true, wide: true, help: "Exactly four lines." },
      {
        name: "correct_index",
        label: "Correct option",
        type: "select",
        numeric: true,
        required: true,
        options: [
          ["0", "A"],
          ["1", "B"],
          ["2", "C"],
          ["3", "D"],
        ],
      },
      { name: "hint", label: "Hint", type: "text", wide: true },
      { name: "solution", label: "Solution", type: "textarea", required: true, rows: 4, max: 800, wide: true },
      { name: "publish_on", label: "Show on", type: "date", required: true },
      { name: "verified", label: "Checked by a teacher", type: "boolean" },
    ],
  },
];

/** Extra tools shown inside a group of the menu and the dashboard. */
export const TOOLS: Partial<Record<Group, Array<{ href: string; title: string }>>> = {
  programs: [{ href: "/admin/import-syllabus", title: "Import syllabus (CSV)" }],
  results: [{ href: "/admin/upload-results", title: "Upload results (CSV)" }],
};

export const resourceByKey = (key: string) => RESOURCES.find((r) => r.key === key) ?? null;
export const pkOf = (r: Resource) => r.pk ?? "id";
export const fieldOf = (r: Resource, name: string) => r.fields.find((f) => f.name === name) ?? null;

/** Every cache tag the public pages use. A save refreshes all of them, so no page can stay stale. */
export const SITE_TAGS = ["settings", "notices", "programs", "about", "admission", "campus", "careers", "entrance", "events", "home-lines", "results", "skills"] as const;
