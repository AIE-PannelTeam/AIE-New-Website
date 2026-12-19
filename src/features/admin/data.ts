import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { fieldOf, pkOf, type Field, type Option, type Resource } from "./resources";

export const PAGE_SIZE = 50;

type Row = Record<string, unknown>;

/** Value at a dotted path: get(row, "levels.name"). */
export function get(obj: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((o, k) => (o && typeof o === "object" ? (o as Row)[k] : undefined), obj);
}

/** Choices for a relation field (e.g. every branch), in the website's order. */
export async function relationOptions(db: SupabaseClient, f: Extract<Field, { type: "relation" }>): Promise<Option[]> {
  let q = db.from(f.table).select(f.select);
  if (f.only) q = q.in(f.only[0], f.only[1]);
  const { data, error } = await q.limit(2000).returns<Row[]>();
  if (error) throw new Error(`[admin] options for ${f.name}: ${error.message}`);
  const valueKey = f.value ?? "id";
  const sortKey = (r: Row) => [
    ...f.show.map((p) => {
      const parent = p.includes(".") ? get(r, p.slice(0, p.lastIndexOf("."))) : null;
      return Number(get(parent, "sort_order") ?? 0);
    }),
    Number(r.sort_order ?? 0),
  ];
  const seen = new Set<string>();
  return (data ?? [])
    .map((r) => ({ r, key: sortKey(r), value: String(r[valueKey]), text: f.show.map((p) => String(get(r, p) ?? "")).filter(Boolean).join(" · ") }))
    .sort((a, b) => {
      for (let i = 0; i < a.key.length; i++) if (a.key[i] !== b.key[i]) return a.key[i]! - b.key[i]!;
      return a.text.localeCompare(b.text, "en", { numeric: true });
    })
    .filter((o) => (seen.has(o.value) ? false : (seen.add(o.value), true)))
    .map((o): Option => [o.value, o.text]);
}

/** Choices for every relation field of a resource (only the names asked, or all). */
export async function optionsFor(db: SupabaseClient, res: Resource, names?: string[]): Promise<Record<string, Option[]>> {
  const rel = res.fields.filter((f): f is Extract<Field, { type: "relation" }> => f.type === "relation" && (!names || names.includes(f.name)));
  const lists = await Promise.all(rel.map((f) => relationOptions(db, f)));
  return Object.fromEntries(rel.map((f, i) => [f.name, lists[i]!]));
}

export interface ListQuery {
  q: string;
  page: number;
  filters: Record<string, string>;
}

/** One page of a table, with search and filters from the address bar. */
export async function listRows(db: SupabaseClient, res: Resource, query: ListQuery): Promise<{ rows: Row[]; total: number }> {
  const cols = [...new Set([pkOf(res), ...res.list, ...(res.thumb ? [res.thumb] : [])])].join(", ");
  let q = db.from(res.table).select(cols, { count: "exact" });
  for (const [name, value] of Object.entries(query.filters)) {
    const f = fieldOf(res, name);
    if (!f || value === "") continue;
    if (value === "__none") q = q.is(name, null);
    else if (f.type === "boolean") q = q.eq(name, value === "true");
    else q = q.eq(name, value);
  }
  const term = query.q.replace(/[,()*%\\]/g, " ").trim();
  if (term && res.search?.length) q = q.or(res.search.map((c) => `${c}.ilike.*${term}*`).join(","));
  for (const [col, asc] of res.order) q = q.order(col, { ascending: asc, nullsFirst: false });
  const from = (query.page - 1) * PAGE_SIZE;
  const { data, error, count } = await q.range(from, from + PAGE_SIZE - 1).returns<Row[]>();
  if (error) throw new Error(`[admin] ${res.table} list: ${error.message}`);
  return { rows: data ?? [], total: count ?? 0 };
}

export async function getRow(db: SupabaseClient, res: Resource, id: string): Promise<Row | null> {
  const cols = [...new Set([pkOf(res), ...res.fields.map((f) => f.name)])].join(", ");
  const { data, error } = await db.from(res.table).select(cols).eq(res.single ? "id" : pkOf(res), res.single ? 1 : id).maybeSingle<Row>();
  if (error) throw new Error(`[admin] ${res.table} read: ${error.message}`);
  return data;
}

/** Number of rows per table, for the dashboard (null when the table cannot be read). */
export async function countRows(db: SupabaseClient, table: string): Promise<number | null> {
  const { count, error } = await db.from(table).select("*", { count: "exact", head: true });
  return error ? null : (count ?? 0);
}
