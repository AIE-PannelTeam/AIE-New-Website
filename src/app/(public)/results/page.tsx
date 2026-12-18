import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RESULTS_TITLE } from "@/features/results/results";
import { ExamBoard } from "@/features/results/ExamBoard";
import { ResultSearch } from "@/features/results/ResultSearch";
import { Reviews } from "@/features/results/Reviews";
import { Toppers } from "@/features/results/Toppers";
import styles from "@/features/results/Results.module.css";
import { getResultsData } from "@/lib/data/results";
import { ENABLED, SITE } from "@/lib/site";

/**
 * Static and CDN-cacheable for result-day traffic; refreshes every minute or
 * when the admin saves (tag "results"). Exam statuses are also re-read in
 * the browser every minute. The personal lookup is a separate POST, never cached.
 */
export const revalidate = 60;

const DESCRIPTION =
  "Results of the exams held at Ahmed's Institute of Excellence, Hyderabad: check your own marks, see which results are out, and meet our toppers.";

export const metadata: Metadata = {
  title: { absolute: RESULTS_TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/results" },
  openGraph: { title: RESULTS_TITLE, description: DESCRIPTION, url: "/results" },
};

export default async function ResultsPage() {
  if (!ENABLED.results) notFound(); // on/off switch: ENABLED in site.ts
  const data = await getResultsData();
  const base = SITE.url.replace(/\/$/, "");
  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${base}/` },
          { "@type": "ListItem", position: 2, name: "Results", item: `${base}/results` },
        ],
      },
    ],
  };

  return (
    <main id="main" className={styles.page}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph).replace(/</g, "\u003c") }} />
      <section className={styles.hero} aria-labelledby="results-title">
        <div className="container">
          <h1 id="results-title" className={styles.h1}>
            Results, without the hunting.
          </h1>
          <p className={styles.sub}>Every exam held at AIE, and your own marks, in one place.</p>
          <ResultSearch />
          <ExamBoard initial={data.exams} updatedAt={data.examsUpdatedAt} />
        </div>
      </section>
      <Toppers toppers={data.toppers} />
      {data.reviews.length > 0 && <Reviews reviews={data.reviews} />}
    </main>
  );
}
