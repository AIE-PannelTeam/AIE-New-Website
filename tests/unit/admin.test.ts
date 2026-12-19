import { describe, expect, it } from "vitest";
import { friendlyDbError, fromForm, isoToIstInput, istInputToIso, keyValueOf, toFormValue } from "@/features/admin/coerce";
import { lastFour, normalizeDate, parseCsv, readTable } from "@/features/admin/csv";
import { GROUPS, RESOURCES, fieldOf, resourceByKey, type Field } from "@/features/admin/resources";
import { fileProblem, safeFileName } from "@/features/admin/storage";

const form = (entries: Array<[string, string]>) => {
  const fd = new FormData();
  for (const [k, v] of entries) fd.append(k, v);
  return fd;
};
const ok = (f: Field, entries: Array<[string, string]>) => {
  const c = fromForm(f, form(entries));
  if (!c.ok) throw new Error(c.error);
  return c.value;
};

describe("admin: form values <-> database", () => {
  it("times are typed and shown in India time", () => {
    expect(isoToIstInput("2026-12-19T05:00:00+00:00")).toBe("2026-12-19T10:30");
    expect(istInputToIso("2026-12-19T10:30")).toBe("2026-12-19T10:30:00+05:30");
    expect(new Date(istInputToIso(isoToIstInput("2026-01-31T20:15:00Z"))).toISOString()).toBe("2026-01-31T20:15:00.000Z");
  });

  it("required, empty and length rules", () => {
    const title: Field = { name: "title", label: "Title", type: "text", required: true, max: 5 };
    expect(fromForm(title, form([["title", "  "]]))).toEqual({ ok: false, error: "Title: please fill this in." });
    expect(fromForm(title, form([["title", "123456"]]))).toMatchObject({ ok: false });
    expect(ok({ name: "x", label: "X", type: "text" }, [["x", " "]])).toBeNull();
    expect(ok({ name: "n", label: "N", type: "number", min: 1 }, [["n", ""]])).toBeNull();
    expect(fromForm({ name: "n", label: "N", type: "number", min: 1 }, form([["n", "0"]]))).toMatchObject({ ok: false });
    expect(ok({ name: "b", label: "B", type: "boolean" }, [])).toBe(false);
    expect(ok({ name: "b", label: "B", type: "boolean" }, [["b", "on"]])).toBe(true);
  });

  it("selects only take listed values; star ratings are numbers", () => {
    const stars: Field = { name: "rating", label: "Stars", type: "select", numeric: true, options: [["5", "5"], ["4", "4"]] };
    expect(ok(stars, [["rating", "4"]])).toBe(4);
    expect(fromForm(stars, form([["rating", "9"]]))).toMatchObject({ ok: false });
    const timings: Field = { name: "timings", label: "T", type: "multi", nullable: true, options: [["night", "Tuition"], ["day", "Day"]] };
    expect(ok(timings, [["timings", "day"], ["timings", "bogus"]])).toEqual(["day"]);
    expect(ok(timings, [])).toBeNull();
  });

  it("lists, paragraphs, weeks and semesters survive a save unchanged", () => {
    const cases: Array<[Field, unknown]> = [
      [{ name: "phones", label: "P", type: "lines" }, ["+918142625611", "+918142625311"]],
      [{ name: "bio", label: "B", type: "paras" }, ["First paragraph, one line.", "Second paragraph."]],
      [{ name: "w", label: "W", type: "weeks" }, [{ title: "Basics", topics: ["HTML", "CSS"] }, { title: "Final project", topics: [] }]],
      [{ name: "s", label: "S", type: "semesters" }, [{ value: 1, label: "1st Year" }, { value: 3, label: "Semester 3" }]],
    ];
    for (const [f, v] of cases) expect(ok(f, [[f.name, String(toFormValue(f, v))]])).toEqual(v);
  });

  it("social links must be https; empty ones are left out", () => {
    const social = fieldOf(resourceByKey("settings")!, "social")!;
    expect(ok(social, [["social.instagram", "https://instagram.com/aie"], ["social.youtube", ""]])).toEqual({ instagram: "https://instagram.com/aie" });
    expect(fromForm(social, form([["social.instagram", "instagram.com/aie"]]))).toMatchObject({ ok: false });
    expect(keyValueOf({ instagram: "https://x" }, "instagram")).toBe("https://x");
  });

  it("database refusals are explained in plain words", () => {
    expect(friendlyDbError({ code: "23514", message: 'violates check constraint "toppers_publish_needs_consent"' })).toMatch(/Marks checked/);
    expect(friendlyDbError({ code: "23505", message: "duplicate key" })).toMatch(/already used/);
    expect(friendlyDbError({ code: "23503", message: "fk" })).toMatch(/still used/);
  });
});

describe("admin: CSV imports", () => {
  it("reads Excel CSV: quotes, commas inside quotes, BOM, Windows line ends", () => {
    expect(parseCsv('\uFEFFa,b\r\n"x, y","say ""hi"""\r\n\r\n')).toEqual([
      ["a", "b"],
      ["x, y", 'say "hi"'],
    ]);
  });

  it("checks the column names", () => {
    const t = readTable("AIE ID,Name\nA1,B", ["aie_id", "name", "dob"]);
    expect(t).toMatchObject({ ok: false });
    if (!t.ok) expect(t.error).toMatch(/Missing column: dob/);
    const good = readTable("aie_id,name\nA-1,Asha", ["aie_id", "name"]);
    expect(good.ok && good.table.records).toEqual([{ aie_id: "A-1", name: "Asha" }]);
  });

  it("dates in the usual Indian forms; impossible dates refused", () => {
    expect(normalizeDate("2008-01-31")).toBe("2008-01-31");
    expect(normalizeDate("31/01/2008")).toBe("2008-01-31");
    expect(normalizeDate("5-3-2009")).toBe("2009-03-05");
    expect(normalizeDate("31/02/2008")).toBeNull();
    expect(normalizeDate("2008/01/31x")).toBeNull();
  });

  it("only the last 4 digits of a mobile are kept", () => {
    expect(lastFour("+91 98765 43210")).toBe("3210");
    expect(lastFour("1234")).toBe("1234");
    expect(lastFour("12")).toBeNull();
  });
});

describe("admin: uploads", () => {
  it("safe, unique file names that keep upload order", () => {
    expect(safeFileName("Annual Day (1).JPG", 0)).toBe("0-annual-day-1.jpg");
    expect(safeFileName("..png", 36)).toBe("10-file.png");
  });

  it("checks type and size before uploading", () => {
    const f = (type: string, mb: number) => ({ name: "x", type, size: mb * 1024 * 1024 }) as File;
    expect(fileProblem(f("image/jpeg", 2), "site-media", "image")).toBeNull();
    expect(fileProblem(f("video/mp4", 2), "site-media", "media")).toMatch(/not a photo/);
    expect(fileProblem(f("image/jpeg", 11), "site-media", "image")).toMatch(/most is 10 MB/);
    expect(fileProblem(f("video/mp4", 40), "event-photos", "media")).toBeNull();
    expect(fileProblem(f("video/quicktime", 1), "campus-media", "media")).toMatch(/MP4 or WebM/);
  });
});

describe("admin: the list of sections", () => {
  it("every section is consistent", () => {
    const keys = RESOURCES.map((r) => r.key);
    expect(new Set(keys).size).toBe(keys.length);
    // static admin pages must not be hidden behind a section of the same name
    for (const reserved of ["login", "account", "upload-results", "import-syllabus", "new"]) expect(keys).not.toContain(reserved);
    for (const r of RESOURCES) {
      expect(GROUPS[r.group]).toBeDefined();
      const names = r.fields.map((f) => f.name);
      expect(new Set(names).size, r.key).toBe(names.length);
      for (const n of [...r.list, ...(r.filters ?? []), ...(r.search ?? [])]) expect(names, `${r.key}.${n}`).toContain(n);
      if (!r.single) expect(r.list.length, r.key).toBeGreaterThan(0);
    }
  });

  it("covers the content the office asked for: toppers, photos, videos, syllabus, results", () => {
    for (const k of ["toppers", "events", "campus", "subjects", "aie-exams", "students", "test-scores", "faculty", "leaders", "settings", "enquiries"]) expect(resourceByKey(k), k).not.toBeNull();
    const uploads = RESOURCES.flatMap((r) => r.fields.filter((f) => f.type === "upload").map((f) => `${r.key}.${f.name}`));
    expect(uploads).toEqual(expect.arrayContaining(["toppers.photo_url", "faculty.photo_url", "leaders.photo", "campus.file", "settings.about_photo_url"]));
  });
});
