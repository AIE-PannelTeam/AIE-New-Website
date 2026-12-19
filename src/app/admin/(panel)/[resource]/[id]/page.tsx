import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/features/admin/auth";
import { getRow, optionsFor } from "@/features/admin/data";
import { EventMedia } from "@/features/admin/EventMedia";
import { Icon } from "@/features/admin/icons";
import { ResourceForm } from "@/features/admin/ResourceForm";
import { GROUPS, resourceByKey } from "@/features/admin/resources";
import { groupStyle, PageHead } from "@/features/admin/ui";
import styles from "@/features/admin/Admin.module.css";

export async function generateMetadata({ params }: { params: Promise<{ resource: string }> }): Promise<Metadata> {
  const res = resourceByKey((await params).resource);
  return { title: res ? `Change ${res.singular}` : "Not found" };
}

export default async function EditRowPage({ params, searchParams }: { params: Promise<{ resource: string; id: string }>; searchParams: Promise<{ saved?: string }> }) {
  const { resource, id: rawId } = await params;
  const res = resourceByKey(resource);
  if (!res || res.single) notFound();
  const id = decodeURIComponent(rawId);
  const { db } = await requireAdmin();
  const [row, options] = await Promise.all([getRow(db, res, id), optionsFor(db, res)]);
  if (!row) notFound();
  const saved = (await searchParams).saved === "1";
  const name = String(row.name ?? row.title ?? row.question ?? row.label ?? row.author ?? "");

  return (
    <div style={groupStyle(res.group)}>
      <PageHead
        group={res.group}
        title={name ? name : `Change ${res.singular}`}
        intro={name ? `Change this ${res.singular}.` : undefined}
        crumbs={[
          [null, GROUPS[res.group].title],
          [`/admin/${res.key}`, res.title],
        ]}
      />
      {saved && (
        <p className={`${styles.alertOk} ${styles.flash}`} role="status">
          <Icon name="check" size={18} /> Saved. {res.extra === "event-media" ? "Now add the photos and videos below." : "The website shows it now."}
        </p>
      )}
      <ResourceForm resourceKey={res.key} id={id} creating={false} fields={res.fields} values={row} options={options} canDelete={res.canDelete !== false} singular={res.singular} />
      {res.extra === "event-media" && <EventMedia eventId={String(row.id)} slug={String(row.slug)} cover={(row.cover as string | null) ?? null} />}
    </div>
  );
}
