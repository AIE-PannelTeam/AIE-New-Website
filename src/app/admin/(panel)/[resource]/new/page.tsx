import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/features/admin/auth";
import { optionsFor } from "@/features/admin/data";
import { ResourceForm } from "@/features/admin/ResourceForm";
import { GROUPS, resourceByKey } from "@/features/admin/resources";
import { groupStyle, PageHead } from "@/features/admin/ui";

export async function generateMetadata({ params }: { params: Promise<{ resource: string }> }): Promise<Metadata> {
  const res = resourceByKey((await params).resource);
  return { title: res ? `Add ${res.singular}` : "Not found" };
}

export default async function NewRowPage({ params }: { params: Promise<{ resource: string }> }) {
  const res = resourceByKey((await params).resource);
  if (!res || res.single || res.canCreate === false) notFound();
  const { db } = await requireAdmin();
  const options = await optionsFor(db, res);
  return (
    <div style={groupStyle(res.group)}>
      <PageHead
        group={res.group}
        icon="plus"
        title={`Add ${res.singular}`}
        intro={res.intro}
        crumbs={[
          [null, GROUPS[res.group].title],
          [`/admin/${res.key}`, res.title],
        ]}
      />
      <ResourceForm resourceKey={res.key} id={null} creating fields={res.fields} values={res.defaults ?? {}} options={options} canDelete={false} singular={res.singular} />
    </div>
  );
}
