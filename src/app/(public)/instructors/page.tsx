import type { Metadata } from "next";
import { INSTRUCTORS_TITLE } from "@/features/about/about";
import { FacultyWall } from "@/features/about/FacultyWall";
import { LeaderProfile } from "@/features/about/LeaderProfile";
import { resolvePeople } from "@/features/about/leaders";
import styles from "@/features/about/About.module.css";
import { Button } from "@/components/ui/Button";
import { getAboutData } from "@/lib/data/about";
import { getSettings } from "@/lib/data/settings";
import { SITE } from "@/lib/site";

/** Static; refreshes every 5 minutes or when the admin saves (tag "about"). */
export const revalidate = 300;

const DESCRIPTION =
  "Meet the Chairman, the Managing Director and the faculty of Ahmed's Institute of Excellence, Hyderabad: who teaches School, Intermediate, Diploma, Engineering, EAPCET and BCA.";

export const metadata: Metadata = {
  title: { absolute: INSTRUCTORS_TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/instructors" },
  openGraph: { title: INSTRUCTORS_TITLE, description: DESCRIPTION, url: "/instructors" },
};

export default async function InstructorsPage() {
  const [settings, data] = await Promise.all([getSettings(), getAboutData()]);
  const { leaders, stillFor, teachers, office } = resolvePeople(data);
  const base = SITE.url.replace(/\/$/, "");
  const org = { "@id": `${base}/#organization` };
  const phone = settings.phones[0] ?? null;

  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      // only faculty who agreed to be listed
      ...data.teachers
        .filter((t) => t.profileConsent)
        .map((t) => ({
          "@type": "Person",
          name: t.name.replace(/^(Mr|Mrs|Ms|Dr|Er)\.\s+/, ""),
          jobTitle: t.role,
          ...(t.qualification ? { hasCredential: t.qualification } : {}),
          worksFor: org,
        })),
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${base}/` },
          { "@type": "ListItem", position: 2, name: "Instructors", item: `${base}/instructors` },
        ],
      },
    ],
  };

  return (
    <main id="main" className={styles.page}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph).replace(/</g, "\u003c") }} />
      <div className={styles.hero}>
        <header className={`container ${styles.peopleHead}`}>
          <p className={`label ${styles.peopleKicker}`}>Our instructors</p>
          <h1 className={styles.peopleH1}>
            The people who <span>teach at AIE.</span>
          </h1>
          <p className={styles.peopleSub}>
            Led by our Chairman and Managing Director, {teachers.length} teachers take students from school to engineering.
          </p>
        </header>
        {leaders.map((l, i) => (
          <LeaderProfile
            key={l.name}
            name={l.name}
            role={l.role}
            qualification={l.qualification}
            bio={l.bio}
            photo={l.photoUrl ?? stillFor(l.name)}
            alt={l.photoAlt}
            flip={i % 2 === 1}
            first={i === 0}
          />
        ))}
      </div>

      <FacultyWall teachers={teachers} phone={phone} />

      {office.length > 0 && (
        <section className={styles.office} aria-labelledby="office-title">
          <div className="container">
            <h2 id="office-title" className={styles.officeTitle}>
              Office team
            </h2>
            <ul role="list" className={styles.officeList}>
              {office.map((p) => (
                <li key={p.id} className={styles.officeItem}>
                  <span className={styles.officeName}>{p.name}</span>
                  <span className={styles.officeRole}>{p.role}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section className={styles.highlights} aria-label="Learn with us">
        <div className={`container ${styles.peopleCta}`}>
          <p className={styles.peopleCtaText}>Learn with them.</p>
          <div className={styles.peopleCtaBtns}>
            <Button href="/programs" variant="accent" size="lg">
              Build your batch
            </Button>
            <Button href="/admission#visit" variant="outline-dark" size="lg">
              Visit a branch
            </Button>
          </div>
        </div>
      </section>
    </main>
  );
}
