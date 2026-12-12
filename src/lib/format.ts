/** "+918142625611" -> "+91 814 2625 611" (Indian 10-digit mobile layout). */
export function formatPhone(e164: string): string {
  const d = e164.replace(/\D/g, "");
  const local = d.length > 10 ? d.slice(-10) : d;
  const cc = d.length > 10 ? `+${d.slice(0, d.length - 10)} ` : "";
  if (local.length !== 10) return e164;
  return `${cc}${local.slice(0, 3)} ${local.slice(3, 7)} ${local.slice(7)}`;
}

export function telHref(e164: string): string {
  return `tel:${e164.replace(/[^\d+]/g, "")}`;
}

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

/** "2027-01-12" -> "12 JAN 2027" (board style, no locale/timezone drift). */
export function formatBoardDate(iso: string | null): string {
  if (!iso) return "DATE TBA";
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return "DATE TBA";
  const [, y, mo, d] = m;
  return `${d} ${MONTHS[Number(mo) - 1] ?? ""} ${y}`;
}
