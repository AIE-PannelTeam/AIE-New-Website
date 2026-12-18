import "katex/dist/katex.min.css";
import type { Metadata } from "next";
import { getEntranceData } from "@/lib/data/entrance";
import { getSettings } from "@/lib/data/settings";
import { SITE } from "@/lib/site";
import { EntranceView } from "./EntranceView";
import { EXAM_META, examPath, examTitle, HUB_TITLE, type EntranceExam, type ExamSlug } from "./exams";

const DESCRIPTION =
  "Coaching for TG EAPCET, TG ECET and POLYCET at Ahmed's Institute of Excellence, Hyderabad: live countdown, a free daily practice question and a chapter heat map.";

const examDescription = (slug: ExamSlug) =>
  `${EXAM_META[slug].name} coaching in Hyderabad at Ahmed's Institute of Excellence: exam countdown, a free daily practice question, chapter priorities and a demo class.`;

/** slug null = the /entrance hub (shows TG EAPCET). */
export function entranceMetadata(slug: ExamSlug | null): Metadata {
  const title = slug ? examTitle(slug) : HUB_TITLE;
  const description = slug ? examDescription(slug) : DESCRIPTION;
  const url = slug ? examPath(slug) : "/entrance";
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url },
  };
}

function courseLd(e: EntranceExam, base: string) {
  return {
    "@type": "Course",
    name: `${e.name} coaching`,
    description: examDescription(e.slug),
    url: `${base}${examPath(e.slug)}`,
    provider: { "@type": "EducationalOrganization", name: SITE.name, url: `${base}/` },
    ...(e.fee !== null
      ? { offers: { "@type": "Offer", category: "Full course", price: e.fee, priceCurrency: "INR" } }
      : {}),
  };
}

const ld = (obj: unknown) => JSON.stringify(obj).replace(/</g, "\\u003c");

/** Static page; refreshes every 5 minutes (new day's question, dates, fees) or when the admin saves (tag "entrance"). */
export async function EntrancePage({ slug }: { slug: ExamSlug | null }) {
  const [settings, data] = await Promise.all([getSettings(), getEntranceData()]);
  const base = SITE.url.replace(/\/$/, "");
  const shown = slug ?? "eapcet";

  const courses = slug ? data.exams.filter((e) => e.slug === slug) : data.exams;
  const crumbs = [
    { name: "Home", item: `${base}/` },
    { name: "Entrance Exams", item: `${base}/entrance` },
    ...(slug ? [{ name: EXAM_META[slug].name, item: `${base}${examPath(slug)}` }] : []),
  ];
  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      ...courses.map((c) => courseLd(c, base)),
      {
        "@type": "BreadcrumbList",
        itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, ...c })),
      },
    ],
  };

  return (
    <main id="main">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ld(graph) }} />
      <EntranceView
        data={data}
        initial={shown}
        whatsapp={settings.whatsapp}
        phone={settings.phones[0] ?? null}
        portalUrl={SITE.dppPortalUrl}
      />
    </main>
  );
}
