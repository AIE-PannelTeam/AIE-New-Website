/**
 * Sample pictures and videos for the Events and Campus pages, so the pages can
 * be seen with content before the office uploads real ones (user request
 * 2026-12-18). Every sample is marked "SAMPLE" on the picture itself, its
 * file / event slug starts with "sample-", and its text says it is a sample.
 *
 *   node scripts/sample-media.mjs add <folder>   upload <folder>/campus/* and <folder>/events/<slug>/*, add the rows
 *   node scripts/sample-media.mjs remove         delete every sample row and file (real content is never touched)
 *
 * Needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local (never printed).
 * The pages refresh within 5 minutes (or restart the dev server).
 */
import fs from "node:fs";
import path from "node:path";

const env = Object.fromEntries(
  fs
    .readFileSync(".env.local", "utf8")
    .split(/\r?\n/)
    .filter((l) => /^[A-Z_]+=/.test(l))
    .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).replace(/^"|"$/g, "")]),
);
const URL_ = env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = env.SUPABASE_SERVICE_ROLE_KEY;
if (!URL_ || !KEY) throw new Error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in .env.local");
const H = { apikey: KEY, Authorization: `Bearer ${KEY}` };

async function api(method, p, body, extra = {}) {
  const r = await fetch(`${URL_}${p}`, {
    method,
    headers: { ...H, ...(body && !(body instanceof Uint8Array) ? { "Content-Type": "application/json" } : {}), ...extra },
    body: body instanceof Uint8Array ? body : body ? JSON.stringify(body) : undefined,
  });
  if (!r.ok) throw new Error(`${method} ${p.split("?")[0]}: ${r.status} ${(await r.text()).slice(0, 200)}`);
  return r.status === 204 ? null : r.json().catch(() => null);
}

const TYPE = { ".jpg": "image/jpeg", ".mp4": "video/mp4" };
const upload = (bucket, name, file) =>
  api("POST", `/storage/v1/object/${bucket}/${name}`, new Uint8Array(fs.readFileSync(file)), {
    "Content-Type": TYPE[path.extname(file)],
    "x-upsert": "true",
    // samples keep their names when uploaded again, so a day only
    "cache-control": "max-age=86400",
  });

const SUMMARY = "Sample album with placeholder pictures. The office replaces them with real photos and videos from the admin panel.";
const EVENTS = [
  { slug: "sample-workshop", title: "Sample event: Workshop", type: "workshop", held_on: "2026-11-20", summary: SUMMARY },
  { slug: "sample-seminar", title: "Sample event: Seminar", type: "seminar", held_on: "2026-10-05", summary: SUMMARY },
  { slug: "sample-celebration", title: "Sample event: Celebration", type: "celebration", held_on: "2025-12-20", summary: SUMMARY },
];

const alt = (what) => `Sample picture: ${what} (to be replaced with a real photo)`;
const CAMPUS = [
  ...["Entrance gate, morning", "Classroom in session", "Computer lab", "Drawing / CAD practice", "Test hall", "Night tuition"].map((what, i) => ({
    file: `sample-window-${i + 1}.jpg`,
    alt: alt(what),
    window_slot: i + 1,
    in_moments: false,
  })),
  { file: "sample-title.jpg", alt: alt("students at AIE"), is_title: true, in_moments: false },
  { file: "sample-class-1.jpg", alt: alt("a maths class"), caption: "Sample: maths class", category: "classes", taken_on: "2026-11-24" },
  { file: "sample-class-2.jpg", alt: alt("a doubt clearing session"), caption: "Sample: doubt clearing", category: "classes", taken_on: "2026-11-18" },
  { file: "sample-class-3.jpg", alt: alt("a weekly test"), caption: "Sample: weekly test", category: "classes", taken_on: "2026-11-09" },
  { file: "sample-lab-1.jpg", alt: alt("the programming lab"), caption: "Sample: programming lab", category: "labs", taken_on: "2026-11-21" },
  { file: "sample-lab-2.jpg", alt: alt("AutoCAD practice"), caption: "Sample: AutoCAD practice", category: "labs", taken_on: "2026-11-12" },
  { file: "sample-lab-3.jpg", alt: alt("the mechanical lab"), caption: "Sample: mechanical lab", category: "labs", taken_on: "2026-10-30" },
  { file: "sample-video-lab.mp4", kind: "video", poster: "sample-video-lab.jpg", duration_s: 6, alt: "Sample video: a lab session (to be replaced with a real video)", caption: "Sample video: lab session", category: "labs", taken_on: "2026-11-15" },
  { file: "sample-event-1.jpg", alt: alt("a prize day"), caption: "Sample: prize day", category: "events", taken_on: "2026-10-15" },
  { file: "sample-event-2.jpg", alt: alt("a celebration"), caption: "Sample: celebration", category: "events", taken_on: "2026-08-15" },
];

async function add(dir) {
  // campus: files, then rows
  const campusDir = path.join(dir, "campus");
  for (const f of fs.readdirSync(campusDir)) await upload("campus-media", f, path.join(campusDir, f));
  await remove(true);
  const rows = CAMPUS.map((r, i) => ({
    kind: "photo",
    poster: null,
    duration_s: null,
    caption: null,
    taken_on: null,
    category: null,
    window_slot: null,
    in_moments: true,
    is_title: false,
    ...r,
    consent_ok: true, // no real people: drawings only
    published: true,
    sort_order: 900 + i, // after real media
  }));
  await api("POST", "/rest/v1/campus_media", rows, { Prefer: "return=minimal" });

  // events: files in a folder per slug, then the rows
  for (const e of EVENTS) {
    const folder = path.join(dir, "events", e.slug);
    for (const f of fs.readdirSync(folder)) await upload("event-photos", `${e.slug}/${f}`, path.join(folder, f));
  }
  await api(
    "POST",
    "/rest/v1/events?on_conflict=slug",
    EVENTS.map((e) => ({ ...e, photos_cleared: true, published: true })),
    { Prefer: "resolution=merge-duplicates,return=minimal" },
  );
  console.log(`added ${rows.length} campus items and ${EVENTS.length} sample events`);
}

/** Deletes sample rows (and, unless keepFiles, their files). Real content is never matched. */
async function remove(keepFiles = false) {
  await api("DELETE", "/rest/v1/campus_media?file=like.sample-*", null, { Prefer: "return=minimal" });
  if (keepFiles) return;
  await api("DELETE", "/rest/v1/events?slug=like.sample-*", null, { Prefer: "return=minimal" });
  const campusFiles = (await api("POST", "/storage/v1/object/list/campus-media", { prefix: "", limit: 1000 })) ?? [];
  const names = campusFiles.map((f) => f.name).filter((n) => n.startsWith("sample-"));
  for (const e of EVENTS) {
    const files = (await api("POST", "/storage/v1/object/list/event-photos", { prefix: `${e.slug}/`, limit: 1000 })) ?? [];
    if (files.length) await api("DELETE", "/storage/v1/object/event-photos", { prefixes: files.map((f) => `${e.slug}/${f.name}`) });
  }
  if (names.length) await api("DELETE", "/storage/v1/object/campus-media", { prefixes: names });
  console.log("removed every sample row and file");
}

const [cmd, dir] = process.argv.slice(2);
if (cmd === "add" && dir) await add(dir);
else if (cmd === "remove") await remove();
else console.log("usage: node scripts/sample-media.mjs add <folder> | remove");
