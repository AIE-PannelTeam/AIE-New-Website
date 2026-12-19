/**
 * CSV for the admin imports (results, students, syllabus): files saved from
 * Excel or Google Sheets. Pure functions, unit-tested.
 */

/** Rows of cells; handles quotes ("a, b"), doubled quotes and Windows line ends. Empty lines are dropped. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const s = text.replace(/^\uFEFF/, ""); // Excel's byte-order mark
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) {
      if (c === '"' && s[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && s[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  row.push(cell);
  rows.push(row);
  return rows.map((r) => r.map((x) => x.trim())).filter((r) => r.some(Boolean));
}

export interface Table {
  header: string[];
  /** one object per data line, keyed by the lower-case header */
  records: Array<Record<string, string>>;
}

/** First line = column names (any order, any case, spaces become _). Checks the required ones exist. */
export function readTable(text: string, required: string[]): { ok: true; table: Table } | { ok: false; error: string } {
  const rows = parseCsv(text);
  if (rows.length < 2) return { ok: false, error: "The file needs a first line with the column names and at least one line of data." };
  const header = rows[0]!.map((h) => h.toLowerCase().replace(/\s+/g, "_"));
  const missing = required.filter((r) => !header.includes(r));
  if (missing.length) return { ok: false, error: `Missing column${missing.length > 1 ? "s" : ""}: ${missing.join(", ")}. The first line must be: ${required.join(",")}` };
  const records = rows.slice(1).map((r) => Object.fromEntries(header.map((h, i) => [h, r[i] ?? ""])));
  return { ok: true, table: { header, records } };
}

/** 2008-01-31, 31/01/2008, 31-01-2008 or 31.01.2008 -> 2008-01-31; null when it is not a real date. */
export function normalizeDate(v: string): string | null {
  const t = v.trim();
  let y: number, m: number, d: number;
  let match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(t);
  if (match) [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
  else if ((match = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(t))) [d, m, y] = [Number(match[1]), Number(match[2]), Number(match[3])];
  else return null;
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return null;
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

/** "9876543210", "+91 98765 43210" or "3210" -> "3210". Only the last 4 digits are ever stored. */
export function lastFour(v: string): string | null {
  const digits = v.replace(/\D/g, "");
  return digits.length >= 4 ? digits.slice(-4) : null;
}
