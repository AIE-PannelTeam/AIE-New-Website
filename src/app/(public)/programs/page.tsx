import type { Metadata } from "next";
import { AdmissionTicket } from "@/features/programs/AdmissionTicket";
import { BuilderProvider } from "@/features/programs/BuilderContext";
import { BuilderSteps } from "@/features/programs/BuilderSteps";
import { CurtainDrop } from "@/features/programs/CurtainDrop";
import type { LevelSlug } from "@/features/programs/catalog";
import { LevelTabs } from "@/features/programs/LevelTabs";
import { MobileTicketBar } from "@/features/programs/MobileTicketBar";
import { NotSure } from "@/features/programs/NotSure";
import styles from "@/features/programs/Programs.module.css";
import { getProgramsCatalog } from "@/lib/data/programs";
import { getSettings } from "@/lib/data/settings";
import type { Stage } from "@/lib/data/types";
import { SITE } from "@/lib/site";

/** Static page; fees refresh every 5 minutes or as soon as the admin saves (tag "programs"). */
export const revalidate = 300;

const TITLE = "Coaching Programs: School, Inter, Diploma, B.Tech | AIE";
const DESCRIPTION = "Choose your subjects and timing, and send your admission request in one tap.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/programs" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/programs" },
};

const STAGE_TO_LEVEL: Record<Stage, LevelSlug> = {
  class10: "school",
  intermediate: "intermediate",
  diploma: "diploma",
  be: "engineering",
  skill: "skill",
};

export default async function ProgramsPage() {
  const [settings, catalog] = await Promise.all([getSettings(), getProgramsCatalog()]);
  const phone = settings.phones[0] ?? null;

  const base = SITE.url.replace(/\/$/, "");
  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${base}/` },
      { "@type": "ListItem", position: 2, name: "Programs", item: `${base}/programs` },
    ],
  };

  return (
    <main id="main">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb).replace(/</g, "\\u003c") }}
      />
      <BuilderProvider
        catalog={catalog}
        defaultLevel={STAGE_TO_LEVEL[settings.defaultStage]}
        whatsapp={settings.whatsapp}
        phone={phone}
      >
        <div className={styles.page}>
          <div className={`container ${styles.layout}`}>
            <section className={styles.band} aria-labelledby="programs-title">
              <h1 id="programs-title" className={styles.h1}>
                Build your own <span className={styles.h1Line}>batch.</span>
              </h1>
              <p className={styles.sub}>Pick your level, tap your subjects. Your admission ticket writes itself.</p>
              <LevelTabs />
            </section>

            <section className={styles.builder} aria-label="Batch builder">
              <BuilderSteps />
            </section>

            <aside className={styles.aside} aria-label="Your admission ticket">
              <span className={styles.slot} aria-hidden="true" />
              <CurtainDrop>
                <AdmissionTicket variant="aside" />
              </CurtainDrop>
            </aside>
          </div>
        </div>
        <NotSure />

        <MobileTicketBar />
      </BuilderProvider>
    </main>
  );
}
