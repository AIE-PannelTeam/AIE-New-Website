import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { ABOUT_TITLE } from "@/features/about/about";
import { resolvePeople } from "@/features/about/leaders";
import styles from "@/features/about/Institute.module.css";
import { Button } from "@/components/ui/Button";
import { getAboutData } from "@/lib/data/about";
import { directionsUrl } from "@/features/admission/admission";
import { getBranches } from "@/lib/data/admission";
import { formatPhone, telHref } from "@/lib/format";
import { getHomeLines } from "@/lib/data/home-lines";
import { getSettings } from "@/lib/data/settings";
import { SITE } from "@/lib/site";
import { STORAGE_IMAGE } from "@/lib/images";

/** Static; refreshes every 5 minutes or when the admin saves (tags "about", "settings"). */
export const revalidate = 300;

const DESCRIPTION =
  "Ahmed's Institute of Excellence, Hyderabad, since 2015: coaching from School to Engineering and practical job-skill courses. Our mission, vision and how we teach.";

export const metadata: Metadata = {
  title: { absolute: ABOUT_TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/about" },
  openGraph: { title: ABOUT_TITLE, description: DESCRIPTION, url: "/about" },
};

/** The stops a student can take here (the same lines as Home and Programs). */
const ROUTE = [
  { label: "School", short: "School", colour: "var(--c-line-school)" },
  { label: "Intermediate", short: "Inter", colour: "var(--c-line-inter)" },
  { label: "Diploma", short: "Diploma", colour: "var(--c-line-diploma)" },
  { label: "B.E / Degree", short: "B.E / Degree", colour: "var(--c-line-diploma)" },
  { label: "Job skills", short: "Skills", colour: "var(--c-line-skill)" },
];

/** Line colours for the four highlights, in order. */
const HL_COLOURS = ["var(--c-line-school)", "var(--c-line-inter)", "var(--c-line-diploma)", "var(--c-line-skill)"];
const LINE_COLOUR: Record<string, string> = {
  school: "var(--c-line-school)",
  inter: "var(--c-line-inter)",
  diploma: "var(--c-line-diploma)",
  skill: "var(--c-line-skill)",
};

/**
 * About the institute: the institute's own words (ahmedsinstitute.in), all
 * office-editable in settings. The people are on /instructors.
 */
export default async function AboutPage() {
  const [settings, data, branches, lines] = await Promise.all([getSettings(), getAboutData(), getBranches(), getHomeLines()]);
  const { teachers } = resolvePeople(data);
  const since = settings.sinceYear ?? 2015;
  const base = SITE.url.replace(/\/$/, "");
  const phone = settings.phones[0] ?? null;

  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "EducationalOrganization",
        "@id": `${base}/#organization`,
        name: SITE.name,
        url: `${base}/`,
        description: data.aboutIntro[0],
        foundingDate: String(since),
        ...(phone ? { telephone: phone } : {}),
        ...(settings.email ? { email: settings.email } : {}),
        ...(settings.address
          ? { address: { "@type": "PostalAddress", streetAddress: settings.address, addressLocality: "Hyderabad", addressRegion: "Telangana", addressCountry: "IN" } }
          : {}),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${base}/` },
          { "@type": "ListItem", position: 2, name: "About", item: `${base}/about` },
        ],
      },
    ],
  };

  const facts = [
    { big: String(since), small: "the year we started" },
    ...(teachers.length ? [{ big: String(teachers.length), small: "teachers", href: "/instructors" }] : []),
    ...(branches.length ? [{ big: String(branches.length), small: branches.length === 1 ? "branch in Hyderabad" : "branches in Hyderabad" }] : []),
  ];

  return (
    <main id="main" className={styles.page}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph).replace(/</g, "<") }} />

      {/* ---------- hero: the promise and the institute in numbers ---------- */}
      <section className={styles.hero} aria-labelledby="about-title">
        <div className={`container ${styles.heroGrid}`}>
          <div>
            <p className={`label ${styles.kicker}`}>About {SITE.shortName}</p>
            <h1 id="about-title" className={styles.h1}>
              Since {since}, one promise: <span className={styles.h1Line}>move up.</span>
            </h1>
            <p className={styles.tagline}>{data.aboutTagline}</p>
          </div>
          <div className={styles.glance}>
          {/* the institute's route, one stop per line we teach */}
          <ol className={styles.route} aria-label="What a student can study here, in order">
            {ROUTE.map((r, i) => (
              <li key={r.label} className={styles.stop} style={{ "--line": r.colour, "--i": i } as CSSProperties}>
                <span className={styles.stopDot} aria-hidden="true" />
                <span className={styles.stopLabel}>
                  <span className={styles.long}>{r.label}</span>
                  <span className={styles.short} aria-hidden="true">
                    {r.short}
                  </span>
                </span>
              </li>
            ))}
          </ol>
          <ul role="list" className={styles.facts} aria-label="AIE at a glance">
            {facts.map((f) => (
              <li key={f.small} className={styles.fact}>
                {f.href ? (
                  <Link href={f.href} className={styles.factLink}>
                    <span className={styles.factBig}>{f.big}</span>
                    <span className={styles.factSmall}>
                      {f.small} <span aria-hidden="true">→</span>
                    </span>
                  </Link>
                ) : (
                  <>
                    <span className={styles.factBig}>{f.big}</span>
                    <span className={styles.factSmall}>{f.small}</span>
                  </>
                )}
              </li>
            ))}
          </ul>
          </div>
        </div>
      </section>

      {/* ---------- who we are ---------- */}
      <section className={styles.who} aria-labelledby="who-title">
        <div className={`container ${styles.whoGrid}`}>
          <div className={styles.whoHead}>
            <h2 id="who-title" className={styles.h2}>
              Who we are
            </h2>
            <figure className={styles.motto}>
              <blockquote>Join Us &amp; Move Towards Excellence.</blockquote>
              <figcaption>Our motto since {since}</figcaption>
            </figure>
          </div>
          <div className={styles.whoText}>
            {data.aboutIntro.map((p) => (
              <p key={p.slice(0, 24)}>{p}</p>
            ))}
          </div>
        </div>
        {data.photoUrl && (
          <div className={`container ${styles.photo}`}>
            <div className={styles.photoFrame}>
              <Image {...STORAGE_IMAGE} src={data.photoUrl} alt="Students at AIE" fill sizes="92vw" className={styles.photoImg} />
            </div>
          </div>
        )}
      </section>

      {/* ---------- mission and vision ---------- */}
      <section className={styles.mv} aria-label="Mission and vision">
        <div className={`container ${styles.mvGrid}`}>
          <article className={styles.mvCard} data-kind="mission">
            <h2 className={`label ${styles.mvLabel}`}>Our mission</h2>
            <p className={styles.mvText}>{data.mission}</p>
          </article>
          <article className={styles.mvCard} data-kind="vision">
            <h2 className={`label ${styles.mvLabel}`}>Our vision</h2>
            <p className={styles.mvText}>{data.vision}</p>
          </article>
        </div>
      </section>

      {/* ---------- how we teach ---------- */}
      <section className={styles.how} aria-labelledby="how-title">
        <div className="container">
          <h2 id="how-title" className={styles.h2}>
            How we teach
          </h2>
          <ol className={styles.hlList}>
            {data.highlights.map((h, i) => (
              <li key={h} className={styles.hl} style={{ "--hl": HL_COLOURS[i % HL_COLOURS.length] } as CSSProperties}>
                <span className={styles.hlNo} aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className={styles.hlTitle}>{h}</h3>
                {data.highlightNotes[i] && <p className={styles.hlNote}>{data.highlightNotes[i]}</p>}
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------- what we teach (the Home line cards) ---------- */}
      <section className={styles.what} aria-labelledby="what-title">
        <div className="container">
          <h2 id="what-title" className={styles.h2}>
            What we teach
          </h2>
          <ul role="list" className={styles.lines}>
            {lines.map((l) => (
              <li key={l.key}>
                <Link href={l.href} className={styles.line} style={{ "--line": LINE_COLOUR[l.key] } as CSSProperties}>
                  <span className={styles.lineTitle}>{l.title}</span>
                  <span className={styles.lineText}>{l.text}</span>
                  <span className={styles.lineGo} aria-hidden="true">
                    →
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {branches.length > 0 && (
            <>
              <h3 className={styles.whereTitle}>Where to find us</h3>
              <ul role="list" className={styles.branches}>
                {branches.map((b) => {
                  const map = directionsUrl(b);
                  return (
                    <li key={b.slug} className={styles.branch}>
                      <span className={styles.branchName}>{b.name}</span>
                      <span className={styles.branchAddr}>{b.address ?? "Hyderabad"}</span>
                      {b.phone && (
                        <a href={telHref(b.phone)} className={styles.branchPhone} aria-label={`Call the ${b.name} branch`}>
                          {formatPhone(b.phone)}
                        </a>
                      )}
                      {map && (
                        <a href={map} target="_blank" rel="noopener noreferrer" className={styles.branchGo} aria-label={`Directions to the ${b.name} branch`}>
                          Directions <span aria-hidden="true">→</span>
                        </a>
                      )}
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>
      </section>

      {/* ---------- a career building institute ---------- */}
      <section className={styles.career} aria-labelledby="career-title">
        <div className={`container ${styles.careerRow}`}>
          <div>
            <h2 id="career-title" className={styles.careerTitle}>
              A career building training institute.
            </h2>
            <p className={styles.careerText}>{data.careerText}</p>
          </div>
          <div className={styles.careerBtns}>
            <Button href="/instructors" variant="brand" size="lg">
              Meet our instructors
            </Button>
            <Button href="/admission#visit" variant="outline" size="lg">
              Visit a branch
            </Button>
          </div>
        </div>
      </section>
    </main>
  );
}
