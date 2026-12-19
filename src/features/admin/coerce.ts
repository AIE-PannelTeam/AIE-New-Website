/**
 * Admin forms <-> database values, one rule per field type. Pure functions
 * (used by the server action, the form and the unit tests).
 * Times are typed and shown in India time (IST, +05:30).
 */
import type { Field } from "./resources";

const IST_MS = 5.5 * 60 * 60 * 1000;

/** "2026-12-19T05:00:00+00:00" -> "2026-12-19T10:30" (India time, for <input type="datetime-local">). */
export function isoToIstInput(iso: string): string {
  const t = new Date(iso).getTime();
  return Number.isNaN(t) ? "" : new Date(t + IST_MS).toISOString().slice(0, 16);
}

/** "2026-12-19T10:30" (India time) -> "2026-12-19T10:30:00+05:30". */
export const istInputToIso = (v: string) => `${v.length === 16 ? `${v}:00` : v}+05:30`;

/** What the form shows for a stored value. */
export function toFormValue(field: Field, value: unknown): string | string[] | boolean {
  switch (field.type) {
    case "boolean":
      return value === true;
    case "multi":
      return Array.isArray(value) ? value.map(String) : [];
    case "lines":
      return Array.isArray(value) ? value.join("\n") : "";
    case "paras":
      return Array.isArray(value) ? value.join("\n\n") : "";
    case "datetime":
      return typeof value === "string" && value ? isoToIstInput(value) : "";
    case "weeks":
      return Array.isArray(value)
        ? value
            .map((w: { title?: unknown; topics?: unknown }) => {
              const topics = Array.isArray(w?.topics) ? w.topics.join("; ") : "";
              return topics ? `${String(w?.title ?? "")} | ${topics}` : String(w?.title ?? "");
            })
            .join("\n")
        : "";
    case "semesters":
      return Array.isArray(value) ? value.map((s: { value?: unknown; label?: unknown }) => `${s?.value} | ${s?.label}`).join("\n") : "";
    case "json":
      return value === null || value === undefined ? "" : JSON.stringify(value, null, 2);
    case "keyvalue":
      return ""; // read per key with keyValueOf
    default:
      return value === null || value === undefined ? "" : String(value);
  }
}

export const keyValueOf = (value: unknown, key: string): string =>
  value && typeof value === "object" && !Array.isArray(value) ? String((value as Record<string, unknown>)[key] ?? "") : "";

export type Coerced = { ok: true; value: unknown } | { ok: false; error: string };

const fail = (error: string): Coerced => ({ ok: false, error });
const linesOf = (v: string) => v.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

/** Reads one field from a submitted admin form. Errors are short, plain sentences. */
export function fromForm(field: Field, form: FormData): Coerced {
  const raw = form.get(field.name);
  const text = typeof raw === "string" ? raw.trim() : "";
  const need = () => fail(`${field.label}: please fill this in.`);

  switch (field.type) {
    case "boolean":
      return { ok: true, value: raw === "on" || raw === "true" };

    case "number": {
      if (!text) return field.required ? need() : { ok: true, value: null };
      const n = Number(text);
      if (!Number.isFinite(n)) return fail(`${field.label}: enter a number.`);
      if (field.min !== undefined && n < field.min) return fail(`${field.label}: at least ${field.min}.`);
      if (field.max !== undefined && n > field.max) return fail(`${field.label}: at most ${field.max}.`);
      return { ok: true, value: n };
    }

    case "date":
      if (!text) return field.required ? need() : { ok: true, value: null };
      return /^\d{4}-\d{2}-\d{2}$/.test(text) ? { ok: true, value: text } : fail(`${field.label}: pick a date.`);

    case "datetime":
      if (!text) return field.required ? need() : { ok: true, value: null };
      return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(text) ? { ok: true, value: istInputToIso(text) } : fail(`${field.label}: pick a date and time.`);

    case "select":
      if (!text) return field.required ? need() : { ok: true, value: null };
      if (!field.options.some(([v]) => v === text)) return fail(`${field.label}: choose from the list.`);
      return { ok: true, value: field.numeric ? Number(text) : text };

    case "multi": {
      const picked = form.getAll(field.name).map(String).filter((v) => field.options.some(([o]) => o === v));
      if (!picked.length) return field.required ? need() : { ok: true, value: field.nullable ? null : [] };
      return { ok: true, value: picked };
    }

    case "relation":
      return text ? { ok: true, value: text } : field.required ? need() : { ok: true, value: null };

    case "lines": {
      const list = linesOf(text);
      if (!list.length) return field.required ? need() : { ok: true, value: field.nullable ? null : [] };
      return { ok: true, value: list };
    }

    case "paras": {
      const list = text.split(/\r?\n\s*\r?\n/).map((p) => p.replace(/\s*\r?\n\s*/g, " ").trim()).filter(Boolean);
      if (!list.length) return field.required ? need() : { ok: true, value: field.nullable ? null : [] };
      return { ok: true, value: list };
    }

    case "keyvalue": {
      const obj: Record<string, string> = {};
      for (const [k, label] of field.keys) {
        const v = form.get(`${field.name}.${k}`);
        const s = typeof v === "string" ? v.trim() : "";
        if (!s) continue;
        if (field.name === "social" && !/^https:\/\//.test(s)) return fail(`${label}: the link must start with https://`);
        obj[k] = s;
      }
      return { ok: true, value: obj };
    }

    case "weeks": {
      const weeks = linesOf(text).map((line) => {
        const [title, rest = ""] = line.split("|").map((s) => s.trim());
        return { title: title ?? "", topics: rest.split(";").map((s) => s.trim()).filter(Boolean) };
      });
      if (weeks.some((w) => !w.title)) return fail(`${field.label}: every line needs a title before the |.`);
      return { ok: true, value: weeks };
    }

    case "semesters": {
      const out: Array<{ value: number; label: string }> = [];
      for (const line of linesOf(text)) {
        const [n, label] = line.split("|").map((s) => s.trim());
        const value = Number(n);
        if (!Number.isInteger(value) || value < 1 || !label) return fail(`${field.label}: write each line as number | name, e.g. 3 | Semester 3.`);
        out.push({ value, label });
      }
      if (!out.length) return field.required ? need() : { ok: true, value: [] };
      return { ok: true, value: out };
    }

    case "json":
      if (!text) return { ok: true, value: null };
      try {
        return { ok: true, value: JSON.parse(text) };
      } catch {
        return fail(`${field.label}: this is not valid JSON.`);
      }

    case "upload":
      return text ? { ok: true, value: text } : field.required ? need() : { ok: true, value: null };

    case "text":
    case "textarea":
    default: {
      if (!text) return field.required ? need() : { ok: true, value: null };
      const max = "max" in field ? field.max : undefined;
      if (max && text.length > max) return fail(`${field.label}: at most ${max} letters (now ${text.length}).`);
      return { ok: true, value: text };
    }
  }
}

/** A database error in words the office understands. */
export function friendlyDbError(error: { code?: string; message: string; details?: string | null }): string {
  const m = `${error.message} ${error.details ?? ""}`;
  const known: Array<[RegExp, string]> = [
    [/toppers_publish_needs_consent/, "To publish a topper: tick \"Marks checked\", fill \"Student agreed on\", and for under-18s \"Guardian agreed on\"."],
    [/toppers_publish_needs_course/, "To publish a topper, choose the course."],
    [/toppers_unique_rank/, "This rank is already taken for the same exam, year, course and branch."],
    [/faculty_photo_needs_consent/, "A photo needs \"Photo consent\" ticked."],
    [/events_publish_needs_clearance/, "To publish an event, tick \"Everyone in the photos agreed\"."],
    [/google_reviews_publish_needs_permission/, "To publish a review, fill \"Permission given on\"."],
    [/campus_media_publish_needs_consent/, "To publish, tick \"Everyone in it agreed\"."],
    [/campus_media_video_needs_poster/, "A video needs a still picture and its length in seconds."],
    [/campus_media_window_is_photo/, "Only photos can go in a train window."],
    [/campus_media_moment_needs_category/, "For the Moments grid, choose a category (or untick \"Also in the Moments grid\")."],
    [/test_scores_marks_le_max/, "Marks cannot be more than \"Out of\"."],
    [/test_scores_one_per_subject/, "This student already has marks for this subject in this exam."],
    [/skill_courses_weeks_is_array/, "The syllabus could not be read."],
  ];
  for (const [re, text] of known) if (re.test(m)) return text;
  switch (error.code) {
    case "23505":
      return "This is already used by another entry (it must be unique). Change the name, short key or code.";
    case "23514":
      return "One of the values is not allowed (wrong format or out of range). Check the short key, links and numbers.";
    case "23502":
      return "A required box is empty.";
    case "23503":
      return "It is still used somewhere else (for example by a batch or a subject). Remove or change that first, or untick \"Show on the website\" instead.";
    case "42501":
      return "You are not allowed to do this. Sign in again as an admin.";
    case "22P02":
    case "22007":
    case "22008":
      return "A value has the wrong format (number, date or option).";
    default:
      return `It could not be saved: ${error.message}`;
  }
}
