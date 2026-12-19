import type { Metadata } from "next";
import { requireAdmin } from "@/features/admin/auth";
import { CsvImport } from "@/features/admin/SmallForms";
import { groupStyle, PageHead } from "@/features/admin/ui";
import styles from "@/features/admin/Admin.module.css";

export const metadata: Metadata = { title: "Import syllabus" };

export default async function ImportSyllabusPage() {
  const { db } = await requireAdmin();
  const { data: streams } = await db
    .from("streams")
    .select("slug, name, sort_order, levels!inner(slug, name, sort_order)")
    .order("sort_order")
    .returns<Array<{ slug: string; name: string; levels: { slug: string; name: string; sort_order: number } }>>();
  const byLevel = new Map<string, { name: string; order: number; items: string[] }>();
  for (const s of streams ?? []) {
    const l = byLevel.get(s.levels.slug) ?? { name: s.levels.name, order: s.levels.sort_order, items: [] };
    l.items.push(`${s.slug} (${s.name})`);
    byLevel.set(s.levels.slug, l);
  }

  return (
    <div style={groupStyle("programs")}>
      <PageHead
        group="programs"
        icon="upload"
        title="Import syllabus"
        intro="Add or update many subjects at once from a CSV file (Excel or Google Sheets → save as CSV). The same branch, scheme, semester and code (or name, when there is no code) updates that subject; new ones are added. Nothing is deleted."
        crumbs={[
          [null, "Programs, syllabus and fees"],
          ["/admin/subjects", "Subjects and fees"],
        ]}
      />

      <section className={styles.panel} aria-labelledby="syl-title">
        <h2 id="syl-title" className={styles.h2}>
          Syllabus file
        </h2>
        <p className={styles.help}>
          Needed: level, stream, name. Optional: scheme (c24 / c26, Diploma only), semester, code, kind (theory, elective, lab, project), fee (empty = &quot;Fee on
          request&quot;), fee_unit (per_subject, per_month, full_course), batch_days, sort_order.
        </p>
        <CsvImport
          kind="syllabus"
          label="Drop the syllabus file here, or click to choose (CSV)"
          example={"level,stream,scheme,semester,code,name,kind,fee,fee_unit\ndiploma,cse,c24,3,CS-301,Example Subject,theory,4000,per_subject\nengineering,cse,,1,,Mathematics - I,theory,,per_subject"}
        />
      </section>

      <section className={styles.panel} aria-labelledby="keys-title">
        <h2 id="keys-title" className={styles.h2}>
          Short keys to use
        </h2>
        <p className={styles.help}>level / stream, as on the website now:</p>
        <ul role="list" className={styles.keyList}>
          {[...byLevel.entries()]
            .sort((a, b) => a[1].order - b[1].order)
            .map(([slug, l]) => (
              <li key={slug}>
                <code>{slug}</code> {l.name}: {l.items.join(", ")}
              </li>
            ))}
        </ul>
      </section>
    </div>
  );
}
