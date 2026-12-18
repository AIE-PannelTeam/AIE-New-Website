import type { Metadata } from "next";
import { CAMPUS_TITLE } from "@/features/campus/campus";
import { CampusView } from "@/features/campus/CampusView";
import styles from "@/features/campus/Campus.module.css";
import { getCampusData } from "@/lib/data/campus";
import { SITE } from "@/lib/site";

/** Static; refreshes every 5 minutes or when the admin saves (tag "campus"). */
export const revalidate = 300;

const DESCRIPTION =
  "A day at Ahmed's Institute of Excellence, Hyderabad: morning classes, practical courses and labs, weekly tests and night tuition.";

export const metadata: Metadata = {
  title: { absolute: CAMPUS_TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/campus" },
  openGraph: { title: CAMPUS_TITLE, description: DESCRIPTION, url: "/campus" },
};

export default async function CampusPage() {
  const data = await getCampusData();
  const base = SITE.url.replace(/\/$/, "");
  const graph = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${base}/` },
      { "@type": "ListItem", position: 2, name: "Campus Life", item: `${base}/campus` },
    ],
  };
  return (
    <main id="main" className={styles.page}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph).replace(/</g, "\\u003c") }} />
      <CampusView data={data} />
    </main>
  );
}
