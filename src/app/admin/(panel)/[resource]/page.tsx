import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { requireAdmin } from "@/features/admin/auth";
import { isoToIstInput } from "@/features/admin/coerce";
import { getRow, listRows, optionsFor, PAGE_SIZE } from "@/features/admin/data";
import { Icon } from "@/features/admin/icons";
import { ResourceForm } from "@/features/admin/ResourceForm";
import { fieldOf, GROUPS, pkOf, resourceByKey, type Field, type Option, type Resource } from "@/features/admin/resources";
import { isVideoName, publicUrl } from "@/features/admin/storage";
import { groupStyle, PageHead, Pill, STATUS_TONE, VISIBILITY_FIELDS } from "@/features/admin/ui";
import styles from "@/features/admin/Admin.module.css";

type Search = Record<string, string | string[] | undefined>;
type Row = Record<string, unknown>;

export async function generateMetadata({ params }: { params: Promise<{ resource: string }> }): Promise<Metadata> {
  const res = resourceByKey((await params).resource);
  return { title: res?.title ?? "Not found" };
}

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

/** A list cell in plain words: pills for status and visibility, money in rupees. */
function cell(f: Field | null, value: unknown, options: Record<string, Option[]>): ReactNode {
  if (f?.type === "boolean") {
    if (VISIBILITY_FIELDS.has(f.name)) return value ? <Pill tone="green">Live</Pill> : <Pill tone="grey">Hidden</Pill>;
    return value ? <Pill tone="green">Yes</Pill> : <span className={styles.muted}>No</span>;
  }
  if (value === null || value === undefined || value === "" || (Array.isArray(value) && value.length === 0)) return <span className={styles.muted}>–</span>;
  if (!f) return String(value);
  switch (f.type) {
    case "select": {
      const label = f.options.find(([o]) => o === String(value))?.[1] ?? String(value);
      const tone = STATUS_TONE[String(value)];
      return tone && (f.name === "status" || f.name === "type") ? <Pill tone={tone}>{label.replace(/ \(.*\)$/, "")}</Pill> : <Pill tone="grey" plain>{label}</Pill>;
    }
    case "relation":
      return (options[f.name] ?? []).find(([o]) => o === String(value))?.[1] ?? String(value);
    case "multi":
      return (
        <span className={styles.pillRow}>
          {(value as string[]).map((v) => (
            <Pill key={v} tone="blue" plain>
              {f.options.find(([o]) => o === v)?.[1] ?? v}
            </Pill>
          ))}
        </span>
      );
    case "lines":
    case "paras":
      return <span className={styles.cellText}>{(value as string[]).join(" · ")}</span>;
    case "datetime":
      return isoToIstInput(String(value)).replace("T", " ");
    case "date":
      return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${String(value).slice(0, 10)}T00:00:00Z`));
    case "upload":
      return <span className={styles.fileName}>{String(value).split("/").pop()}</span>;
    case "number":
      return f.name === "fee" ? `₹${Number(value).toLocaleString("en-IN")}` : String(value);
    default:
      return <span className={styles.cellText}>{String(value)}</span>;
  }
}

/** Small picture at the start of a row (photo, video still or initials). */
function Thumb({ res, row }: { res: Resource; row: Row }) {
  const f = res.thumb ? fieldOf(res, res.thumb) : null;
  const value = f ? row[f.name] : null;
  const name = String(row.name ?? row.alt ?? row.title ?? "?");
  if (!f || f.type !== "upload" || typeof value !== "string" || !value) {
    const letters = name.replace(/^(Mr|Mrs|Ms|Dr|Er)\.\s+/, "").split(/\s+/).map((w) => w[0] ?? "").join("").slice(0, 2).toUpperCase();
    return <span className={styles.thumb}>{letters || <Icon name="image" size={18} />}</span>;
  }
  const url = f.store === "url" ? value : publicUrl(f.bucket, value);
  return (
    <span className={styles.thumb}>
      {isVideoName(value) ? (
        <video src={`${url}#t=0.5`} muted preload="metadata" />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element -- admin thumbnail of a Storage file
        <img src={url} alt="" loading="lazy" />
      )}
    </span>
  );
}

/** The filter boxes above a list (select, relation, yes/no or a number). */
function FilterBox({ f, value, options }: { f: Field; value: string; options: Option[] }) {
  const name = `f_${f.name}`;
  if (f.type === "number" || f.type === "text")
    return (
      <label>
        {f.label}
        <input type={f.type === "number" ? "number" : "text"} name={name} defaultValue={value} />
      </label>
    );
  const list: Option[] =
    f.type === "boolean"
      ? [
          ["true", VISIBILITY_FIELDS.has(f.name) ? "Live" : "Yes"],
          ["false", VISIBILITY_FIELDS.has(f.name) ? "Hidden" : "No"],
        ]
      : f.type === "select"
        ? f.options
        : options;
  return (
    <label>
      {f.label}
      <select name={name} defaultValue={value}>
        <option value="">All</option>
        {list.map(([o, l]) => (
          <option key={o} value={o}>
            {l}
          </option>
        ))}
      </select>
    </label>
  );
}

export default async function ResourcePage({ params, searchParams }: { params: Promise<{ resource: string }>; searchParams: Promise<Search> }) {
  const res = resourceByKey((await params).resource);
  if (!res) notFound();
  const { db } = await requireAdmin();
  const sp = await searchParams;

  if (res.single) return <SingleRow res={res} db={db} saved={one(sp.saved) === "1"} />;

  const page = Math.max(1, Number(one(sp.page)) || 1);
  const q = one(sp.q);
  const filters = Object.fromEntries((res.filters ?? []).map((n) => [n, one(sp[`f_${n}`])]));
  const filtering = Boolean(q || Object.values(filters).some(Boolean));
  const relNames = [...new Set([...res.list, ...(res.filters ?? [])])];
  const [{ rows, total }, options] = await Promise.all([listRows(db, res, { q, page, filters }), optionsFor(db, res, relNames)]);
  const pk = pkOf(res);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const link = (p: number) => {
    const u = new URLSearchParams();
    if (q) u.set("q", q);
    for (const [k, v] of Object.entries(filters)) if (v) u.set(`f_${k}`, v);
    if (p > 1) u.set("page", String(p));
    const s = u.toString();
    return `/admin/${res.key}${s ? `?${s}` : ""}`;
  };
  const addButton =
    res.canCreate !== false ? (
      <Link href={`/admin/${res.key}/new`} className={styles.primary}>
        <Icon name="plus" size={18} /> Add {res.singular}
      </Link>
    ) : null;

  return (
    <div style={groupStyle(res.group)}>
      <PageHead group={res.group} title={res.title} intro={res.intro} crumbs={[[null, GROUPS[res.group].title]]} action={addButton} />
      {one(sp.saved) === "1" && (
        <p className={`${styles.alertOk} ${styles.flash}`} role="status">
          <Icon name="check" size={18} /> Saved. The website shows it now.
        </p>
      )}
      {one(sp.deleted) === "1" && (
        <p className={`${styles.alertOk} ${styles.flash}`} role="status">
          <Icon name="trash" size={18} /> Deleted.
        </p>
      )}

      {(res.search?.length || res.filters?.length) && (
        <form className={styles.toolbar} method="get" role="search" aria-label={`Find ${res.title.toLowerCase()}`}>
          {res.search?.length ? (
            <label className={styles.searchBox}>
              Search
              <input type="search" name="q" defaultValue={q} placeholder={`Search ${res.search.map((s) => fieldOf(res, s)?.label.toLowerCase() ?? s).join(", ")}`} />
              <Icon name="search" size={18} />
            </label>
          ) : null}
          {(res.filters ?? []).map((n) => {
            const f = fieldOf(res, n);
            return f ? <FilterBox key={n} f={f} value={filters[n] ?? ""} options={options[n] ?? []} /> : null;
          })}
          <button type="submit" className={styles.secondary}>
            <Icon name="search" size={16} /> Show
          </button>
          {filtering && (
            <Link href={`/admin/${res.key}`} className={styles.ghost}>
              Clear
            </Link>
          )}
        </form>
      )}

      <div className={styles.tableWrap}>
        {rows.length === 0 ? (
          <div className={styles.empty}>
            <span className={`${styles.emptyIcon} ${styles.tint}`}>
              <Icon name={filtering ? "search" : GROUPS[res.group].icon} size={28} />
            </span>
            <strong>{filtering ? "Nothing matches." : `No ${res.singular} yet.`}</strong>
            <span>{filtering ? "Try another word or clear the filters." : "When you add one, it shows here."}</span>
            {!filtering && addButton}
          </div>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                {res.thumb && (
                  <th scope="col" className={styles.thumbCell}>
                    <span className="visually-hidden">Picture</span>
                  </th>
                )}
                {res.list.map((n) => (
                  <th key={n} scope="col">
                    {fieldOf(res, n)?.label ?? n}
                  </th>
                ))}
                <th scope="col" className={styles.openCell}>
                  <span className="visually-hidden">Open</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const href = `/admin/${res.key}/${encodeURIComponent(String(r[pk]))}`;
                return (
                  <tr key={String(r[pk])}>
                    {res.thumb && (
                      <td className={styles.thumbCell}>
                        <Thumb res={res} row={r} />
                      </td>
                    )}
                    {res.list.map((n, i) => (
                      <td key={n}>
                        {i === 0 ? (
                          <Link href={href} className={styles.rowLink}>
                            {cell(fieldOf(res, n), r[n], options)}
                          </Link>
                        ) : (
                          cell(fieldOf(res, n), r[n], options)
                        )}
                      </td>
                    ))}
                    <td className={styles.openCell}>
                      <Link href={href} aria-label="Open" tabIndex={-1}>
                        <Icon name="arrow" size={18} />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
      {rows.length > 0 && (
        <div className={styles.pager}>
          <span>
            {total} {total === 1 ? res.singular : res.title.toLowerCase()}
            {pages > 1 && ` · page ${page} of ${pages}`}
          </span>
          {pages > 1 && (
            <div className={styles.pagerBtns}>
              {page > 1 && (
                <Link href={link(page - 1)} className={styles.secondary}>
                  <Icon name="back" size={16} /> Previous
                </Link>
              )}
              {page < pages && (
                <Link href={link(page + 1)} className={styles.secondary}>
                  Next <Icon name="arrow" size={16} />
                </Link>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** Settings: one row, the form straight away. */
async function SingleRow({ res, db, saved }: { res: Resource; db: Awaited<ReturnType<typeof requireAdmin>>["db"]; saved: boolean }) {
  const [row, options] = await Promise.all([getRow(db, res, "1"), optionsFor(db, res)]);
  return (
    <div style={groupStyle(res.group)}>
      <PageHead group={res.group} icon="phone" title={res.title} intro={res.intro} crumbs={[[null, GROUPS[res.group].title]]} />
      {saved && <p className={`${styles.alertOk} ${styles.flash}`}>Saved.</p>}
      <ResourceForm resourceKey={res.key} id="1" creating={false} fields={res.fields} values={row ?? {}} options={options} canDelete={false} singular={res.singular} />
    </div>
  );
}
