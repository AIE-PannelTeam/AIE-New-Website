"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { createSessionClient } from "@/lib/supabase/server";
import { getAdmin } from "./auth";
import { friendlyDbError, fromForm } from "./coerce";
import { lastFour, normalizeDate, readTable } from "./csv";
import { pkOf, resourceByKey, SITE_TAGS } from "./resources";

export interface FormState {
  error?: string;
  /** field name -> message */
  fields?: Record<string, string>;
  ok?: string;
}

/** Every public page refreshes on its next visit (the data is tiny, so this is cheap and never stale). */
function refreshPages() {
  for (const tag of SITE_TAGS) updateTag(tag);
}

async function adminOrFail() {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}

/* ---------------------------------------------------------------- sign in / out */

export async function signIn(_prev: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  const next = String(form.get("next") ?? "");
  if (!email || !password) return { error: "Enter your email and password." };

  const db = await createSessionClient();
  if (!db) return { error: "The website is not connected to the database yet (.env.local)." };
  const { error } = await db.auth.signInWithPassword({ email, password });
  if (error) {
    if (error.status === 429 || /rate limit/i.test(error.message)) return { error: "Too many tries. Please wait a few minutes and try again." };
    return { error: "Wrong email or password." };
  }

  const { data: isAdmin } = await db.rpc("has_role", { r: "admin" });
  if (isAdmin !== true) {
    await db.auth.signOut();
    return { error: "This account is not an admin." };
  }
  redirect(/^\/admin(\/[a-z0-9/-]*)?$/.test(next) ? next : "/admin");
}

export async function signOut() {
  const db = await createSessionClient();
  await db?.auth.signOut();
  redirect("/admin/login");
}

export async function changePassword(_prev: FormState, form: FormData): Promise<FormState> {
  const { db } = await adminOrFail();
  const password = String(form.get("password") ?? "");
  const again = String(form.get("again") ?? "");
  if (password.length < 10) return { error: "Use at least 10 characters." };
  if (password !== again) return { error: "The two passwords are not the same." };
  const { error } = await db.auth.updateUser({ password });
  if (error) return { error: `It could not be changed: ${error.message}` };
  return { ok: "Password changed. Use the new one next time you sign in." };
}

/* ---------------------------------------------------------------- rows */

/** Add (id null) or change one row of a table in resources.ts. */
export async function saveRow(resourceKey: string, id: string | null, _prev: FormState, form: FormData): Promise<FormState> {
  const { db } = await adminOrFail();
  const res = resourceByKey(resourceKey);
  if (!res) return { error: "Unknown section." };
  const creating = id === null && !res.single;
  if (creating && res.canCreate === false) return { error: "New entries cannot be added here." };

  const row: Record<string, unknown> = {};
  const fields: Record<string, string> = {};
  for (const f of res.fields) {
    if (f.readOnly || (f.lockOnEdit && !creating)) continue;
    const c = fromForm(f, form);
    if (c.ok) row[f.name] = c.value;
    else fields[f.name] = c.error;
  }
  if (Object.keys(fields).length) return { error: "Please check the boxes marked in red.", fields };

  const pk = pkOf(res);
  const table = db.from(res.table);
  const { data, error } = res.single
    ? await table.update(row).eq("id", 1).select(pk).maybeSingle()
    : creating
      ? await table.insert(row).select(pk).single()
      : await table.update(row).eq(pk, id!).select(pk).maybeSingle();
  if (error) return { error: friendlyDbError(error) };
  if (!data) return { error: "Nothing was saved: this entry no longer exists, or you are not allowed to change it." };

  refreshPages();
  if (res.single) return { ok: "Saved. The website shows it now." };
  const newId = String((data as unknown as Record<string, unknown>)[pk]);
  // events: stay on the event so photos can be added next
  if (res.extra === "event-media") redirect(`/admin/${res.key}/${encodeURIComponent(newId)}?saved=1`);
  redirect(`/admin/${res.key}?saved=1`);
}

export async function deleteRow(resourceKey: string, id: string): Promise<FormState> {
  const { db } = await adminOrFail();
  const res = resourceByKey(resourceKey);
  if (!res || res.single || res.canDelete === false) return { error: "This cannot be deleted." };
  const { data, error } = await db.from(res.table).delete().eq(pkOf(res), id).select(pkOf(res));
  if (error) return { error: friendlyDbError(error) };
  if (!data?.length) return { error: "Nothing was deleted (already gone, or not allowed)." };
  refreshPages();
  redirect(`/admin/${res.key}?deleted=1`);
}

/* ---------------------------------------------------------------- uploads (files go straight from the browser to Storage) */

/** After photos / videos were uploaded or removed in the browser. */
export async function afterUpload(): Promise<void> {
  await adminOrFail();
  refreshPages();
}

export async function setEventCover(eventId: string, file: string | null): Promise<FormState> {
  const { db } = await adminOrFail();
  const { error } = await db.from("events").update({ cover: file }).eq("id", eventId);
  if (error) return { error: friendlyDbError(error) };
  refreshPages();
  return { ok: "Cover changed." };
}

/* ---------------------------------------------------------------- imports */

const AIE_ID = /^[A-Za-z0-9/-]{3,30}$/;

/** Results: students (who may look up marks) or marks (one line per student and subject). */
export async function importResults(_prev: FormState, form: FormData): Promise<FormState> {
  const { db } = await adminOrFail();
  const kind = form.get("kind");
  const text = String(form.get("csv") ?? "");
  if (!text.trim()) return { error: "Choose a CSV file first." };

  if (kind === "students") {
    const t = readTable(text, ["aie_id", "name", "dob", "mobile_last4"]);
    if (!t.ok) return { error: t.error };
    const rows = [];
    for (const [i, r] of t.table.records.entries()) {
      const line = i + 2;
      const dob = normalizeDate(r.dob ?? "");
      const last4 = lastFour(r.mobile_last4 ?? "");
      if (!AIE_ID.test(r.aie_id ?? "")) return { error: `Line ${line}: the AIE ID "${r.aie_id}" is not valid (letters, numbers, / and -).` };
      if (!r.name || r.name.length < 2) return { error: `Line ${line}: the name is missing.` };
      if (!dob) return { error: `Line ${line}: the date of birth "${r.dob}" is not a date (use 2008-01-31 or 31/01/2008).` };
      if (!last4) return { error: `Line ${line}: the mobile needs at least 4 digits.` };
      rows.push({
        aie_id: r.aie_id,
        name: r.name,
        batch: r.batch || null,
        dob,
        mobile_last4: last4,
        ...(r.hall_ticket ? { hall_ticket: r.hall_ticket } : {}),
      });
    }
    const { error } = await db.from("students").upsert(rows, { onConflict: "aie_id" });
    if (error) return { error: friendlyDbError(error) };
    refreshPages();
    return { ok: `${rows.length} student${rows.length === 1 ? "" : "s"} saved (new ones added, existing IDs updated).` };
  }

  if (kind === "scores") {
    const t = readTable(text, ["aie_id", "exam_code", "subject", "marks", "max_marks"]);
    if (!t.ok) return { error: t.error };
    const rows = [];
    for (const [i, r] of t.table.records.entries()) {
      const line = i + 2;
      const marks = Number(r.marks);
      const max = Number(r.max_marks);
      const rank = r.batch_rank ? Number(r.batch_rank) : null;
      if (!r.aie_id || !r.exam_code || !r.subject) return { error: `Line ${line}: AIE ID, exam code and subject are needed.` };
      if (!Number.isFinite(marks) || !Number.isFinite(max) || max <= 0) return { error: `Line ${line}: marks and max_marks must be numbers.` };
      if (marks > max) return { error: `Line ${line}: marks (${marks}) are more than max_marks (${max}).` };
      if (rank !== null && !(Number.isInteger(rank) && rank > 0)) return { error: `Line ${line}: batch_rank must be a whole number or empty.` };
      rows.push({ aie_id: r.aie_id, exam_code: r.exam_code, subject: r.subject, marks, max_marks: max, batch_rank: rank });
    }
    // the database checks every line and files it under the student and exam; one bad line stops the whole file
    const { error } = await db.from("score_uploads").insert(rows);
    if (error) return { error: `Nothing was saved. ${error.message.startsWith("No ") ? error.message : friendlyDbError(error)}` };
    refreshPages();
    return { ok: `${rows.length} mark${rows.length === 1 ? "" : "s"} saved. Students see them once the exam's status is "Result out".` };
  }
  return { error: "Choose what you are uploading." };
}

/** Syllabus: subjects for any level and branch, matched by code (or name) so a file can be uploaded again after changes. */
export async function importSyllabus(_prev: FormState, form: FormData): Promise<FormState> {
  const { db } = await adminOrFail();
  const text = String(form.get("csv") ?? "");
  if (!text.trim()) return { error: "Choose a CSV file first." };
  const t = readTable(text, ["level", "stream", "name"]);
  if (!t.ok) return { error: t.error };

  const { data: streams, error: sErr } = await db.from("streams").select("id, slug, levels!inner(slug)").returns<Array<{ id: string; slug: string; levels: { slug: string } }>>();
  if (sErr) return { error: friendlyDbError(sErr) };
  const streamId = new Map(streams.map((s) => [`${s.levels.slug}/${s.slug}`, s.id]));

  const KINDS = ["theory", "elective", "lab", "project"];
  const UNITS = ["per_subject", "per_month", "full_course"];
  const rows: Array<Record<string, unknown> & { stream_id: string; name: string }> = [];
  for (const [i, r] of t.table.records.entries()) {
    const line = i + 2;
    const sid = streamId.get(`${(r.level ?? "").toLowerCase()}/${(r.stream ?? "").toLowerCase()}`);
    if (!sid) return { error: `Line ${line}: no branch "${r.stream}" in level "${r.level}". Use the short keys from Programs → Levels and Branches (e.g. diploma, cse).` };
    const semester = r.semester ? Number(r.semester) : null;
    if (semester !== null && !(Number.isInteger(semester) && semester >= 1 && semester <= 8)) return { error: `Line ${line}: semester must be 1 to 8.` };
    const kind = (r.kind || "theory").toLowerCase();
    if (!KINDS.includes(kind)) return { error: `Line ${line}: kind must be theory, elective, lab or project.` };
    const unit = (r.fee_unit || "per_subject").toLowerCase();
    if (!UNITS.includes(unit)) return { error: `Line ${line}: fee_unit must be per_subject, per_month or full_course.` };
    const fee = r.fee ? Number(r.fee) : null;
    if (fee !== null && !(Number.isFinite(fee) && fee >= 0)) return { error: `Line ${line}: fee must be a number or empty.` };
    const days = r.batch_days ? Number(r.batch_days) : null;
    if (!r.name || r.name.length < 2 || r.name.length > 80) return { error: `Line ${line}: the subject name must be 2 to 80 letters.` };
    rows.push({
      stream_id: sid,
      name: r.name,
      scheme: r.scheme ? r.scheme.toLowerCase() : null,
      semester,
      code: r.code || null,
      kind,
      fee,
      fee_unit: unit,
      batch_days: days,
      ...(r.sort_order ? { sort_order: Number(r.sort_order) } : { sort_order: i + 1 }),
      active: true,
    });
  }

  // existing subjects of these branches: same branch + scheme + semester + code (or name when there is no code) = the same subject
  const ids = [...new Set(rows.map((r) => r.stream_id))];
  const { data: existing, error: eErr } = await db
    .from("subjects")
    .select("id, stream_id, scheme, semester, code, name")
    .in("stream_id", ids)
    .returns<Array<{ id: number; stream_id: string; scheme: string | null; semester: number | null; code: string | null; name: string }>>();
  if (eErr) return { error: friendlyDbError(eErr) };
  const keyOf = (r: Record<string, unknown>) =>
    [r.stream_id, r.scheme ?? "", r.semester ?? "", r.code ? `c:${String(r.code).toLowerCase()}` : `n:${String(r.name).toLowerCase()}`].join("|");
  const byKey = new Map(existing.map((e) => [keyOf(e), e.id]));

  const fresh = rows.filter((r) => !byKey.has(keyOf(r)));
  const changed = rows.filter((r) => byKey.has(keyOf(r)));
  if (fresh.length) {
    const { error } = await db.from("subjects").insert(fresh);
    if (error) return { error: friendlyDbError(error) };
  }
  for (let i = 0; i < changed.length; i += 10) {
    const part = changed.slice(i, i + 10);
    const results = await Promise.all(part.map((r) => db.from("subjects").update(r).eq("id", byKey.get(keyOf(r))!)));
    const bad = results.find((x) => x.error);
    if (bad?.error) return { error: friendlyDbError(bad.error) };
  }
  refreshPages();
  return { ok: `${fresh.length} subject${fresh.length === 1 ? "" : "s"} added, ${changed.length} updated.` };
}
