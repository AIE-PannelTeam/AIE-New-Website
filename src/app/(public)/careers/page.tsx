import type { Metadata } from "next";
import { CAREERS_TITLE, hasContent } from "@/features/careers/careers";
import { CareersView } from "@/features/careers/CareersView";
import { getCareersData } from "@/lib/data/careers";
import { getSettings } from "@/lib/data/settings";
import { SITE } from "@/lib/site";

/** Static; refreshes every 5 minutes or when the admin saves (tag "careers"). ?branch= is read in the browser. */
export const revalidate = 300;

const DESCRIPTION =
  "Explore engineering branches (what you study, what you can become, what comes after) and get ready for EAPCET counselling with a step-by-step checklist and documents list.";

export const metadata: Metadata = {
  title: { absolute: CAREERS_TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/careers" },
  openGraph: { title: CAREERS_TITLE, description: DESCRIPTION, url: "/careers" },
};

export default async function CareersPage() {
  const [settings, data] = await Promise.all([getSettings(), getCareersData()]);
  const base = SITE.url.replace(/\/$/, "");
  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ItemList",
        name: "Engineering branches",
        itemListElement: data.branches.map((b, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: b.fullName,
          url: `${base}/careers?branch=${b.slug}`,
          ...(hasContent(b) ? { description: `You study: ${b.study.join(", ")}. You can become: ${b.roles.join(", ")}.` } : {}),
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${base}/` },
          { "@type": "ListItem", position: 2, name: "Career Guidance", item: `${base}/careers` },
        ],
      },
    ],
  };

  return (
    <main id="main">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph).replace(/</g, "\u003c") }} />
      <CareersView data={data} whatsapp={settings.whatsapp} phone={settings.phones[0] ?? null} />
    </main>
  );
}
