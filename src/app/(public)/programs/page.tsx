import type { Metadata } from "next";
import { AdmissionTicket } from "@/features/programs/AdmissionTicket";
import { BuilderProvider } from "@/features/programs/BuilderContext";
import { BuilderSteps } from "@/features/programs/BuilderSteps";
import type { LevelSlug } from "@/features/programs/catalog";
import { LevelTabs } from "@/features/programs/LevelTabs";
import { MobileTicketBar } from "@/features/programs/MobileTicketBar";
import styles from "@/features/programs/Programs.module.css";
import { getProgramsCatalog } from "@/lib/data/programs";
import { getSettings } from "@/lib/data/settings";
import type { Stage } from "@/lib/data/types";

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
  skill: "diploma",
};

export default async function ProgramsPage() {
  const [settings, catalog] = await Promise.all([getSettings(), getProgramsCatalog()]);
  const phone = settings.phones[0] ?? null;

  return (
    <main id="main">
      <BuilderProvider
        catalog={catalog}
        defaultLevel={STAGE_TO_LEVEL[settings.defaultStage]}
        whatsapp={settings.whatsapp}
        phone={phone}
      >
        <section className={styles.band} aria-labelledby="programs-title">
          <div className="container">
            <h1 id="programs-title" className={styles.h1}>
              Build your own batch.
            </h1>
            <p className={styles.sub}>Pick your level, tap your subjects. Your admission ticket writes itself.</p>
            <LevelTabs />
          </div>
        </section>

        <section className={styles.builder} aria-label="Batch builder">
          <div className={`container ${styles.grid}`}>
            <BuilderSteps />
            <aside className={styles.aside} aria-label="Your admission ticket">
              <AdmissionTicket variant="aside" />
            </aside>
          </div>
        </section>

        <MobileTicketBar />
      </BuilderProvider>
    </main>
  );
}
